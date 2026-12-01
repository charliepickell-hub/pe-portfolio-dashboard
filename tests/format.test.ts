import { describe, expect, it } from "vitest";
import { formatAttainment, formatCurrencyM, formatMoic, formatPct, formatSignedPct } from "@/lib/format";

describe("format", () => {
  it("formats USD millions and billions", () => {
    expect(formatCurrencyM(42.34)).toBe("$42.3M");
    expect(formatCurrencyM(1250)).toBe("$1.25B");
    expect(formatCurrencyM(-3.2)).toBe("-$3.2M");
  });
  it("formats percentages and signed variances", () => {
    expect(formatPct(0.034)).toBe("3.4%");
    expect(formatSignedPct(0.052)).toBe("+5.2%");
    expect(formatSignedPct(-0.052)).toBe("−5.2%");
    expect(formatSignedPct(0.0001)).toBe("0.0%");
    expect(formatAttainment(97.31)).toBe("97.3%");
  });
  it("formats MOIC", () => {
    expect(formatMoic(2.134)).toBe("2.13x");
  });
  it("renders an em dash for missing values", () => {
    for (const f of [formatCurrencyM, formatPct, formatSignedPct, formatAttainment, formatMoic]) {
      expect(f(null)).toBe("—");
      expect(f(undefined)).toBe("—");
      expect(f(Number.NaN)).toBe("—");
    }
  });
});
