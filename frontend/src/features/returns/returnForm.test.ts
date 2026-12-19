import { describe, expect, it } from "vitest";
import type { LoanLine } from "../loans/api";
import {
  EMPTY_RETURN_FORM_LINE,
  canSubmitReturn,
  getReturnCommentError,
  getReturnedLineCount,
  getPredictedLoanStatus,
  getReturnQtyError,
  getReturnRequest,
  getReturnResult,
  type ReturnFormLines,
} from "./returnForm";

const drillLine: LoanLine = {
  id: 1,
  itemId: 2,
  itemModelId: 2,
  modelName: "Cordless Drill",
  serialNumber: null,
  kind: "returnable",
  unitSymbol: "pcs",
  unitAllowsFraction: false,
  qtyIssued: 3,
  qtyReturned: 1,
  qtyOutstanding: 2,
};
const cableLine: LoanLine = { ...drillLine, id: 2, itemId: 5, modelName: "Kabel", unitSymbol: "m", unitAllowsFraction: true, qtyOutstanding: 2.5 };
const glovesLine: LoanLine = { ...drillLine, id: 3, itemId: 3, modelName: "Work Gloves", kind: "consumable", qtyOutstanding: 0 };

describe("getReturnQtyError", () => {
  it("accepts zero and quantities up to the outstanding", () => {
    expect(getReturnQtyError("0", drillLine)).toBeUndefined();
    expect(getReturnQtyError("", drillLine)).toBeUndefined();
    expect(getReturnQtyError("2", drillLine)).toBeUndefined();
    expect(getReturnQtyError("2,5", cableLine)).toBeUndefined();
  });

  it("rejects text, quantities above the outstanding and fractions of whole units", () => {
    expect(getReturnQtyError("abc", drillLine)).toBe("Podaj ilość od 0 do 2");
    expect(getReturnQtyError("3", drillLine)).toBe("Maksymalnie 2 (pozostało)");
    expect(getReturnQtyError("1,5", drillLine)).toBe("Jednostka pcs nie pozwala na ułamki");
    expect(getReturnQtyError("1,0005", cableLine)).toBe("Maksymalnie 3 miejsca po przecinku");
  });
});

describe("getReturnResult", () => {
  it("follows the condition and is empty for zero quantity", () => {
    expect(getReturnResult({ ...EMPTY_RETURN_FORM_LINE, qtyText: "1" })).toBe("accept");
    expect(getReturnResult({ ...EMPTY_RETURN_FORM_LINE, qtyText: "1", condition: "damaged" })).toBe("service");
    expect(getReturnResult({ ...EMPTY_RETURN_FORM_LINE, qtyText: "1", condition: "lost" })).toBe("loss");
    expect(getReturnResult({ ...EMPTY_RETURN_FORM_LINE, qtyText: "0", condition: "lost" })).toBeNull();
  });
});

describe("getReturnCommentError", () => {
  it("requires a description for a damaged or lost return", () => {
    expect(getReturnCommentError({ qtyText: "1", condition: "damaged", comment: " " })).toBe("Opisz usterkę");
    expect(getReturnCommentError({ qtyText: "1", condition: "lost", comment: "Zgubiona" })).toBeUndefined();
    expect(getReturnCommentError({ qtyText: "1", condition: "ok", comment: "" })).toBeUndefined();
    expect(getReturnCommentError({ qtyText: "0", condition: "lost", comment: "" })).toBeUndefined();
  });
});

describe("return summary", () => {
  const loanLines = [drillLine, cableLine, glovesLine];

  it("predicts settled only when every returnable line is returned in full", () => {
    const partialLines: ReturnFormLines = { 1: { ...EMPTY_RETURN_FORM_LINE, qtyText: "2" } };
    const fullLines: ReturnFormLines = { ...partialLines, 2: { ...EMPTY_RETURN_FORM_LINE, qtyText: "2,5", condition: "lost" } };

    expect(getPredictedLoanStatus(loanLines, partialLines)).toBe("partially_returned");
    expect(getPredictedLoanStatus(loanLines, fullLines)).toBe("settled");
  });

  it("sends only lines with a quantity, with the comment of damaged ones", () => {
    const formLines: ReturnFormLines = {
      1: { qtyText: "1", condition: "damaged", comment: " Pęknięta obudowa " },
      2: { ...EMPTY_RETURN_FORM_LINE, qtyText: "0" },
    };

    expect(getReturnRequest(loanLines, formLines)).toEqual({
      returns: [{ loanLineId: 1, qty: 1, condition: "damaged", comment: "Pęknięta obudowa" }],
    });
    expect(getReturnedLineCount(loanLines, formLines)).toBe(1);
  });

  it("allows submitting only with some quantity and no errors", () => {
    expect(canSubmitReturn(loanLines, {})).toBe(false);
    expect(canSubmitReturn(loanLines, { 1: { ...EMPTY_RETURN_FORM_LINE, qtyText: "3" } })).toBe(false);
    expect(canSubmitReturn(loanLines, { 1: { qtyText: "1", condition: "lost", comment: "" } })).toBe(false);
    expect(canSubmitReturn(loanLines, { 1: { qtyText: "1", condition: "ok", comment: "" } })).toBe(true);
  });
});
