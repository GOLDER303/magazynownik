import { http, HttpResponse } from "msw";
import { db } from "../db";
import { getOperations } from "../operationRules";
import { authorizeRoles } from "./auth";
import { getApiUrl } from "./http";

// Parses an optional numeric query parameter.
function readNumberParam(searchParams: URLSearchParams, paramName: string): number | null {
  const paramValue = searchParams.get(paramName);
  return paramValue ? Number(paramValue) : null;
}

export const historyHandlers = [
  http.get(getApiUrl("/operations"), ({ request }) => {
    const requestUser = authorizeRoles(request, ["warehouseman"]);
    if (requestUser instanceof Response) return requestUser;
    const searchParams = new URL(request.url).searchParams;
    return HttpResponse.json(
      getOperations(db, {
        from: searchParams.get("from"),
        to: searchParams.get("to"),
        borrowerId: readNumberParam(searchParams, "borrowerId"),
        performedById: readNumberParam(searchParams, "performedById"),
        type: searchParams.get("type"),
      }),
    );
  }),
];
