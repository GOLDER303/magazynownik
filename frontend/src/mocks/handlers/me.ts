import { http, HttpResponse } from "msw";
import { db } from "../db";
import { toLoanLineResponse, toLoanSummary } from "../loanRules";
import { authorizeRoles } from "./auth";
import { createBadRequest, type RequestFields } from "./crud";
import { toAddressResponse } from "./dictionaries";
import { getApiUrl } from "./http";

const ALL_ROLES: ("admin" | "warehouseman" | "worker")[] = ["admin", "warehouseman", "worker"];
const MIN_PASSWORD_LENGTH = 8;

export const meDataHandlers = [
  http.get(getApiUrl("/me"), ({ request }) => {
    const requestUser = authorizeRoles(request, ALL_ROLES);
    if (requestUser instanceof Response) return requestUser;
    const address = db.addresses.find((storedAddress) => storedAddress.id === requestUser.addressId);
    return HttpResponse.json({
      id: requestUser.id,
      login: requestUser.login,
      firstName: requestUser.firstName,
      secondName: requestUser.secondName,
      lastName: requestUser.lastName,
      contactNumber: requestUser.contactNumber,
      address: address ? toAddressResponse(address) : null,
      role: requestUser.role,
      isActive: requestUser.isActive,
      createdAt: requestUser.createdAt,
    });
  }),
  http.get(getApiUrl("/me/loans"), ({ request }) => {
    const requestUser = authorizeRoles(request, ["worker"]);
    if (requestUser instanceof Response) return requestUser;
    const now = new Date();
    const ownLoans = db.loans
      .filter((loan) => loan.borrowerId === requestUser.id)
      .sort((leftLoan, rightLoan) => rightLoan.id - leftLoan.id);
    return HttpResponse.json(
      ownLoans.map((loan) => ({
        ...toLoanSummary(db, loan, now),
        lines: db.loanLines.filter((loanLine) => loanLine.loanId === loan.id).map((loanLine) => toLoanLineResponse(db, loanLine)),
      })),
    );
  }),
  http.post(getApiUrl("/me/password"), async ({ request }) => {
    const requestUser = authorizeRoles(request, ALL_ROLES);
    if (requestUser instanceof Response) return requestUser;
    const requestFields = (await request.json()) as RequestFields;
    const { currentPassword, newPassword } = requestFields;
    if (typeof currentPassword !== "string" || typeof newPassword !== "string") return createBadRequest("passwords must be strings");
    if (requestUser.password !== currentPassword) return createBadRequest("Invalid current password");
    if (newPassword.length < MIN_PASSWORD_LENGTH) return createBadRequest("newPassword must have at least 8 characters");
    requestUser.password = newPassword;
    return new HttpResponse(null, { status: 204 });
  }),
];
