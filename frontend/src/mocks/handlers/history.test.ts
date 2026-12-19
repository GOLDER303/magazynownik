import { beforeEach, describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { db } from "../db";
import { pinTodayToMidday, restoreClock } from "../../test/dates";
import { createFakeJwt } from "../jwt";

type OperationResponse = {
  type: "issue" | "return";
  at: string;
  loanId: number;
  itemId: number;
  kind: string;
  modelName: string;
  serialNumber: string | null;
  unitSymbol: string;
  qty: number;
  condition?: string;
  performedBy: { id: number };
  borrower: { id: number };
};

// Signs the next requests in as the given seed login.
function signInAs(login: string) {
  setToken(createFakeJwt(login, Math.floor(Date.now() / 1000) + 3600), false);
}

beforeEach(() => signInAs("warehouseman"));

describe("mock operations", () => {
  it("unions loan lines as issues and returns, newest first", async () => {
    const operations = await apiFetch<OperationResponse[]>("/operations");

    const timestamps = operations.map((operation) => operation.at);
    expect(timestamps).toEqual([...timestamps].sort().reverse());
    expect(operations.filter((operation) => operation.type === "issue")).toHaveLength(db.loanLines.length);
    expect(operations.filter((operation) => operation.type === "return")).toHaveLength(db.loanReturns.length);
    const returnOperation = operations.find((operation) => operation.type === "return");
    expect(returnOperation).toMatchObject({ condition: expect.any(String), performedBy: { id: db.loanReturns[0].receivedById } });
  });

  it("filters by type", async () => {
    const returns = await apiFetch<OperationResponse[]>("/operations?type=return");

    expect(returns.length).toBeGreaterThan(0);
    expect(returns.every((operation) => operation.type === "return")).toBe(true);
  });

  it("filters by inclusive date range", async () => {
    const operations = await apiFetch<OperationResponse[]>("/operations?from=2026-01-14&to=2026-01-14");

    expect(operations.length).toBeGreaterThan(0);
    expect(operations.every((operation) => operation.at.startsWith("2026-01-14"))).toBe(true);
  });

  it("filters by the local date of a UTC timestamp near midnight", async () => {
    pinTodayToMidday();
    try {
      const justAfterLocalMidnight = new Date(2026, 11, 18, 0, 30).toISOString();
      db.loans[0].issuedAt = justAfterLocalMidnight;

      const operations = await apiFetch<OperationResponse[]>("/operations?type=issue&from=2026-12-18&to=2026-12-18");

      expect(operations.map((operation) => operation.loanId)).toContain(db.loans[0].id);
    } finally {
      restoreClock();
    }
  });

  it("filters by borrower and performer", async () => {
    const borrowerOperations = await apiFetch<OperationResponse[]>("/operations?borrowerId=2");
    expect(borrowerOperations.length).toBeGreaterThan(0);
    expect(borrowerOperations.every((operation) => operation.borrower.id === 2)).toBe(true);

    const performerOperations = await apiFetch<OperationResponse[]>("/operations?performedById=1");
    expect(performerOperations.every((operation) => operation.performedBy.id === 1)).toBe(true);
  });

  it("leaves out the issues of cancelled loans", async () => {
    db.loans[1].status = "cancelled";

    const operations = await apiFetch<OperationResponse[]>("/operations");

    expect(operations.some((operation) => operation.loanId === 2)).toBe(false);
  });

  it("forbids a worker", async () => {
    signInAs("worker");

    await expect(apiFetch("/operations")).rejects.toMatchObject({ status: 403 });
  });
});
