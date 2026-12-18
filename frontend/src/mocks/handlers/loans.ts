import { http, HttpResponse, type RequestHandler } from "msw";
import { getLocalIsoDate } from "../../features/shared/dateFormat";
import { formatQuantity } from "../../features/shared/numberFormat";
import { db, getNextId, type MockLoan, type MockLoanLine } from "../db";
import { toLoanDetail, toLoanSummary } from "../loanRules";
import { getAvailableQty } from "../stockRules";
import { authorizeRoles } from "./auth";
import { createBadRequest, readOptionalString, type RequestFields } from "./crud";
import { createErrorResponse, getApiUrl } from "./http";

type LoanLineRequest = {
  itemId: number;
  qty: number;
};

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

export const loanHandlers: RequestHandler[] = [
  http.get(loansUrl, ({ request }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const searchParams = new URL(request.url).searchParams;
    const statusFilter = searchParams.get("status")?.split(",").filter(Boolean) ?? [];
    const borrowerFilter = searchParams.get("borrowerId");
    const matchingLoans = db.loans
      .filter(
        (loan) =>
          (statusFilter.length === 0 || statusFilter.includes(loan.status)) &&
          (!borrowerFilter || loan.borrowerId === Number(borrowerFilter)),
      )
      .sort((leftLoan, rightLoan) => rightLoan.id - leftLoan.id);
    const now = new Date();
    return HttpResponse.json(matchingLoans.map((loan) => toLoanSummary(db, loan, now)));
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
    return HttpResponse.json(toLoanDetail(db, createdLoan, now), { status: 201 });
  }),
  http.post(getApiUrl("/loans/:id/cancel"), ({ request, params }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const storedLoan = db.loans.find((loan) => loan.id === Number(params.id));
    if (!storedLoan) return createErrorResponse(404, "Not Found", "Loan not found");
    if (storedLoan.status !== "open") return createErrorResponse(409, "Conflict", "Only an open loan can be cancelled");
    const loanLines = db.loanLines.filter((loanLine) => loanLine.loanId === storedLoan.id);
    const loanLineIds = new Set(loanLines.map((loanLine) => loanLine.id));
    if (db.loanReturns.some((loanReturn) => loanLineIds.has(loanReturn.loanLineId))) {
      return createErrorResponse(409, "Conflict", "Loan has returns");
    }
    loanLines.forEach((loanLine) => shiftConsumableQuantity(loanLine, 1));
    storedLoan.status = "cancelled";
    return HttpResponse.json(toLoanDetail(db, storedLoan, new Date()));
  }),
];
