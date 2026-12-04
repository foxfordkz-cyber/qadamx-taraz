import { describe, expect, it } from "vitest";
import { csvCell, minorToDecimal, toCsv } from "../features/ledger/csv";

describe("ledger CSV", () => {
  it("formats integer tiyn without floating point", () => {
    expect(minorToDecimal(420000)).toBe("4200.00");
    expect(minorToDecimal(5)).toBe("0.05");
    expect(minorToDecimal(-1050)).toBe("-10.50");
  });
  it("quotes separators and neutralises formulas", () => {
    expect(csvCell('Ұн, "1 сорт"')).toBe('"Ұн, ""1 сорт"""');
    expect(csvCell("=SUM(A1)")).toBe(`"'=SUM(A1)"`);
    expect(csvCell("@cmd")).toBe(`"'@cmd"`);
    expect(csvCell(-5)).toBe("-5");
    expect(csvCell(null)).toBe("");
  });
  it("starts with a BOM and uses CRLF", () => {
    const text = toCsv(["a", "b"], [["x", 1]]);
    expect(text).toBe("﻿a,b\r\nx,1\r\n");
  });
});
