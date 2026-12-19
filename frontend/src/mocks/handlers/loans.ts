import { http, HttpResponse, type RequestHandler } from "msw";
import { getLocalIsoDate } from "../../features/shared/dateFormat";
import { formatQuantity } from "../../features/shared/numberFormat";
import { db, getNextId, type MockLoan, type MockLoanLine, type MockLoanReturn } from "../db";
import { getOverdueLoans, getStatusAfterReturn, hasReturnableLines, toLoanDetail, toLoanLineResponse, toLoanSummary } from "../loanRules";
import { getAvailableQty } from "../stockRules";
import { authorizeRoles } from "./auth";
import { createBadRequest, readOptionalString, type RequestFields } from "./crud";
import { createErrorResponse, getApiUrl } from "./http";

type LoanLineRequest = {
  itemId: number;
  qty: number;
};

type ReturnLineRequest = {
  loanLineId: number;
  qty: number;
  condition: MockLoanReturn["condition"];
  comment: string | null;
};

const RETURN_CONDITIONS = new Set<string>(["ok", "damaged", "lost"]);

const loansUrl = getApiUrl("/loans");
const loanUrl = getApiUrl("/loans/:id");

// Local date-time without zone, as the seed stores it.
function getLocalDateTime(now: Date): string {
  const timeText = [now.getHours(), now.getMinutes(), now.getSeconds()].map((part) => String(part).padStart(2, "0")).join(":");
  return `${getLocalIsoDate(now)}T${timeText}`;
}

// 409 naming the item that lacks availability.
function createAvailabilityConflict(itemId: number, modelName: string, availableQty: number): Response {
  const message = `Niewystarczająca dostępność: ${modelName} (dostępne: ${formatQuantity(availableQty)})`;
  return HttpResponse.json(
    { timestamp: new Date().toISOString(), status: 409, error: "Conflict", message, path: "", itemId },
    { status: 409 },
  );
}

// Reads the line list, or returns a 400 response.
function readLoanLines(fields: RequestFields): LoanLineRequest[] | Response {
  if (!Array.isArray(fields.lines) || fields.lines.length === 0) return createBadRequest("lines must not be empty");
  const loanLines = fields.lines as Partial<LoanLineRequest>[];
  if (loanLines.some((loanLine) => typeof loanLine.itemId !== "number" || typeof loanLine.qty !== "number")) {
    return createBadRequest("itemId and qty must not be null");
  }
  const itemIds = loanLines.map((loanLine) => loanLine.itemId);
  if (new Set(itemIds).size !== itemIds.length) return createBadRequest("Each item may appear only once");
  return loanLines as LoanLineRequest[];
}

// Mirrors the loan line checks: active item, positive quantity, unit fractions, one serialized piece and availability.
function validateLoanLine(loanLine: LoanLineRequest): Response | undefined {
  const item = db.items.find((storedItem) => storedItem.id === loanLine.itemId);
  if (!item) return createErrorResponse(404, "Not Found", "Item not found");
  const itemModel = db.itemModels.find((storedModel) => storedModel.id === item.itemModelId);
  const unit = db.units.find((storedUnit) => storedUnit.id === itemModel?.unitId);
  if (!item.isActive) return createBadRequest("Item is withdrawn");
  const { qty } = loanLine;
  if (!Number.isFinite(qty) || qty <= 0) return createBadRequest("qty must be greater than 0");
  if (Math.round(qty * 1000) / 1000 !== qty) return createBadRequest("qty numeric value out of bounds");
  if (unit && !unit.allowsFraction && !Number.isInteger(qty)) return createBadRequest("qty must be a whole number for this unit");
  if (itemModel?.kind === "serializable" && qty !== 1) return createBadRequest("qty must be 1 for a serialized item");
  const availableQty = getAvailableQty(db, item.id);
  if (qty > availableQty) return createAvailabilityConflict(item.id, itemModel?.name ?? "", availableQty);
  return undefined;
}

// Whether a consumable item; its stock drops at issue and comes back on cancel.
function isConsumableItem(itemId: number): boolean {
  const item = db.items.find((storedItem) => storedItem.id === itemId);
  return db.itemModels.find((storedModel) => storedModel.id === item?.itemModelId)?.kind === "consumable";
}

// Adds the quantity to a consumable item's stock.
function shiftConsumableQuantity(loanLine: Pick<MockLoanLine, "itemId" | "qtyIssued">, direction: 1 | -1) {
  const item = db.items.find((storedItem) => storedItem.id === loanLine.itemId);
  if (!item || !isConsumableItem(item.id)) return;
  item.quantity = Math.round((item.quantity + direction * loanLine.qtyIssued) * 1000) / 1000;
  item.version += 1;
}

// Reads the return list, or returns a 400 response.
function readReturnLines(fields: RequestFields): ReturnLineRequest[] | Response {
  if (!Array.isArray(fields.returns) || fields.returns.length === 0) return createBadRequest("returns must not be empty");
  const returnLines = fields.returns as Partial<Record<keyof ReturnLineRequest, unknown>>[];
  if (returnLines.some((returnLine) => typeof returnLine.loanLineId !== "number" || typeof returnLine.qty !== "number")) {
    return createBadRequest("loanLineId and qty must not be null");
  }
  if (returnLines.some((returnLine) => !RETURN_CONDITIONS.has(String(returnLine.condition ?? "ok")))) {
    return createBadRequest("condition must be ok, damaged or lost");
  }
  if (returnLines.some((returnLine) => returnLine.comment != null && typeof returnLine.comment !== "string")) {
    return createBadRequest("comment must be a string");
  }
  const loanLineIds = returnLines.map((returnLine) => returnLine.loanLineId);
  if (new Set(loanLineIds).size !== loanLineIds.length) return createBadRequest("Each loan line may appear only once");
  return returnLines.map((returnLine) => ({
    loanLineId: returnLine.loanLineId as number,
    qty: returnLine.qty as number,
    condition: (returnLine.condition ?? "ok") as ReturnLineRequest["condition"],
    comment: typeof returnLine.comment === "string" && returnLine.comment.trim() ? returnLine.comment.trim() : null,
  }));
}

// Mirrors the return checks: line of this loan, not consumable, positive quantity, unit fractions and outstanding quantity.
function validateReturnLine(loanId: number, returnLine: ReturnLineRequest): Response | undefined {
  const loanLine = db.loanLines.find((storedLine) => storedLine.id === returnLine.loanLineId && storedLine.loanId === loanId);
  if (!loanLine) return createBadRequest("Loan line does not belong to this loan");
  const lineResponse = toLoanLineResponse(db, loanLine);
  if (lineResponse.kind === "consumable") return createBadRequest("Consumable lines are not returned");
  const { qty } = returnLine;
  if (!Number.isFinite(qty) || qty <= 0) return createBadRequest("qty must be greater than 0");
  if (Math.round(qty * 1000) / 1000 !== qty) return createBadRequest("qty numeric value out of bounds");
  const item = db.items.find((storedItem) => storedItem.id === loanLine.itemId);
  const itemModel = db.itemModels.find((storedModel) => storedModel.id === item?.itemModelId);
  const unit = db.units.find((storedUnit) => storedUnit.id === itemModel?.unitId);
  if (unit && !unit.allowsFraction && !Number.isInteger(qty)) return createBadRequest("qty must be a whole number for this unit");
  if (qty > lineResponse.qtyOutstanding) {
    return createBadRequest(`qty exceeds the outstanding quantity (${formatQuantity(lineResponse.qtyOutstanding)})`);
  }
  return undefined;
}

// Lost and damaged pieces leave the stock; a damaged or lost serialized item is withdrawn.
function applyReturnToStock(returnLine: ReturnLineRequest) {
  if (returnLine.condition === "ok") return;
  const loanLine = db.loanLines.find((storedLine) => storedLine.id === returnLine.loanLineId);
  const item = db.items.find((storedItem) => storedItem.id === loanLine?.itemId);
  if (!item) return;
  const itemModel = db.itemModels.find((storedModel) => storedModel.id === item.itemModelId);
  if (itemModel?.kind === "serializable") {
    item.isActive = false;
    if (returnLine.condition === "lost") item.quantity = 0;
  } else {
    item.quantity = Math.max(0, Math.round((item.quantity - returnLine.qty) * 1000) / 1000);
  }
  item.version += 1;
}

export const loanHandlers: RequestHandler[] = [
  http.get(loansUrl, ({ request }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const searchParams = new URL(request.url).searchParams;
    const statusFilter = searchParams.get("status")?.split(",").filter(Boolean) ?? [];
    const borrowerFilter = searchParams.get("borrowerId");
    const itemFilter = searchParams.get("itemId")?.split(",").filter(Boolean).map(Number) ?? [];
    const matchingLoans = db.loans
      .filter(
        (loan) =>
          (statusFilter.length === 0 || statusFilter.includes(loan.status)) &&
          (!borrowerFilter || loan.borrowerId === Number(borrowerFilter)) &&
          (itemFilter.length === 0 ||
            db.loanLines.some((loanLine) => loanLine.loanId === loan.id && itemFilter.includes(loanLine.itemId))),
      )
      .sort((leftLoan, rightLoan) => rightLoan.id - leftLoan.id);
    const now = new Date();
    return HttpResponse.json(matchingLoans.map((loan) => toLoanSummary(db, loan, now)));
  }),
  http.get(getApiUrl("/loans/overdue"), ({ request }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    return HttpResponse.json(getOverdueLoans(db, new Date()));
  }),
  http.get(loanUrl, ({ request, params }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const storedLoan = db.loans.find((loan) => loan.id === Number(params.id));
    if (!storedLoan) return createErrorResponse(404, "Not Found", "Loan not found");
    return HttpResponse.json(toLoanDetail(db, storedLoan, new Date()));
  }),
  http.post(loansUrl, async ({ request }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const fields = (await request.json()) as RequestFields;
    const now = new Date();
    if (typeof fields.borrowerId !== "number") return createBadRequest("borrowerId must not be null");
    const borrower = db.users.find((user) => user.id === fields.borrowerId);
    if (!borrower) return createErrorResponse(404, "Not Found", "Borrower not found");
    if (!borrower.isActive) return createBadRequest("Borrower account is inactive");
    const dueDate = readOptionalString(fields, "dueDate", 10);
    if (dueDate instanceof Response) return dueDate;
    if (dueDate !== null && dueDate < getLocalIsoDate(now)) return createBadRequest("Termin zwrotu nie może być wcześniejszy niż dziś");
    const remarks = readOptionalString(fields, "remarks", 10_000);
    if (remarks instanceof Response) return remarks;
    const requestedLines = readLoanLines(fields);
    if (requestedLines instanceof Response) return requestedLines;
    for (const requestedLine of requestedLines) {
      const lineResponse = validateLoanLine(requestedLine);
      if (lineResponse) return lineResponse;
    }

    const createdLoan: MockLoan = {
      id: getNextId(db.loans),
      issuedById: requestUser.id,
      borrowerId: borrower.id,
      issuedAt: getLocalDateTime(now),
      dueDate,
      settledAt: null,
      status: "open",
      remarks,
    };
    db.loans.push(createdLoan);
    for (const requestedLine of requestedLines) {
      const createdLine = { id: getNextId(db.loanLines), loanId: createdLoan.id, itemId: requestedLine.itemId, qtyIssued: requestedLine.qty };
      db.loanLines.push(createdLine);
      shiftConsumableQuantity(createdLine, -1);
    }
    if (!hasReturnableLines(db, createdLoan.id)) {
      createdLoan.status = "settled";
      createdLoan.settledAt = createdLoan.issuedAt;
    }
    return HttpResponse.json(toLoanDetail(db, createdLoan, now), { status: 201 });
  }),
  http.post(getApiUrl("/loans/:id/cancel"), ({ request, params }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const storedLoan = db.loans.find((loan) => loan.id === Number(params.id));
    if (!storedLoan) return createErrorResponse(404, "Not Found", "Loan not found");
    if (storedLoan.status !== "open" && storedLoan.status !== "settled") {
      return createErrorResponse(409, "Conflict", "Only an open loan can be cancelled");
    }
    const loanLines = db.loanLines.filter((loanLine) => loanLine.loanId === storedLoan.id);
    const loanLineIds = new Set(loanLines.map((loanLine) => loanLine.id));
    if (db.loanReturns.some((loanReturn) => loanLineIds.has(loanReturn.loanLineId))) {
      return createErrorResponse(409, "Conflict", "Loan has returns");
    }
    loanLines.forEach((loanLine) => shiftConsumableQuantity(loanLine, 1));
    storedLoan.status = "cancelled";
    return HttpResponse.json(toLoanDetail(db, storedLoan, new Date()));
  }),
  http.post(getApiUrl("/loans/:id/returns"), async ({ request, params }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const storedLoan = db.loans.find((loan) => loan.id === Number(params.id));
    if (!storedLoan) return createErrorResponse(404, "Not Found", "Loan not found");
    if (storedLoan.status !== "open" && storedLoan.status !== "partially_returned") {
      return createErrorResponse(409, "Conflict", "Loan is already settled or cancelled");
    }
    const returnLines = readReturnLines((await request.json()) as RequestFields);
    if (returnLines instanceof Response) return returnLines;
    for (const returnLine of returnLines) {
      const lineResponse = validateReturnLine(storedLoan.id, returnLine);
      if (lineResponse) return lineResponse;
    }

    const now = new Date();
    for (const returnLine of returnLines) {
      db.loanReturns.push({
        id: getNextId(db.loanReturns),
        loanLineId: returnLine.loanLineId,
        qty: returnLine.qty,
        condition: returnLine.condition,
        returnedAt: getLocalDateTime(now),
        receivedById: requestUser.id,
        comment: returnLine.comment,
      });
      applyReturnToStock(returnLine);
    }
    storedLoan.status = getStatusAfterReturn(db, storedLoan.id);
    storedLoan.settledAt = storedLoan.status === "settled" ? getLocalDateTime(now) : null;
    return HttpResponse.json(toLoanDetail(db, storedLoan, now), { status: 201 });
  }),
];
