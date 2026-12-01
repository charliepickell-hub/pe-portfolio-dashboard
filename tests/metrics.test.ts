import { describe, expect, it } from "vitest";
import { attainmentPct, companyStatus, moic, status, STATUS_BAND, varianceToPlan } from "@/lib/metrics";

describe("moic", () => {
  it("divides current value by invested capital", () => {
    expect(moic(90, 45)).toBe(2);
    expect(moic(30, 60)).toBe(0.5);
  });
  it("returns null when invested capital is zero or negative", () => {
    expect(moic(10, 0)).toBeNull();
    expect(moic(10, -5)).toBeNull();
  });
});

describe("varianceToPlan", () => {
  it("is positive when actual beats plan and negative when it misses", () => {
    expect(varianceToPlan(110, 100)).toBeCloseTo(0.1);
    expect(varianceToPlan(90, 100)).toBeCloseTo(-0.1);
    expect(varianceToPlan(100, 100)).toBe(0);
  });
  it("uses |plan| so beating a negative plan is positive", () => {
    expect(varianceToPlan(-5, -10)).toBeCloseTo(0.5);
    expect(varianceToPlan(-15, -10)).toBeCloseTo(-0.5);
  });
  it("returns null when plan is zero", () => {
    expect(varianceToPlan(5, 0)).toBeNull();
  });
});

describe("attainmentPct", () => {
  it("returns actual as a percentage of plan", () => {
    expect(attainmentPct(97, 100)).toBeCloseTo(97);
    expect(attainmentPct(12, 10)).toBeCloseTo(120);
  });
  it("returns null when plan is zero or negative", () => {
    expect(attainmentPct(5, 0)).toBeNull();
    expect(attainmentPct(-5, -10)).toBeNull();
  });
});

describe("status (±5% EBITDA band, boundaries inclusive as on-track)", () => {
  it("uses a 5% band", () => {
    expect(STATUS_BAND).toBe(0.05);
  });
  it("is on-track exactly at 95% and 105% attainment", () => {
    expect(status(95, 100)).toBe("on-track");
    expect(status(105, 100)).toBe("on-track");
    expect(status(9.5, 10)).toBe("on-track");
    expect(status(10.5, 10)).toBe("on-track");
  });
  it("is behind just below 95% and ahead just above 105%", () => {
    expect(status(94.99, 100)).toBe("behind");
    expect(status(105.01, 100)).toBe("ahead");
  });
  it("is on-track at plan", () => {
    expect(status(100, 100)).toBe("on-track");
  });
  it("handles negative plans via variance", () => {
    expect(status(-5, -10)).toBe("ahead");
    expect(status(-10, -10)).toBe("on-track");
    expect(status(-15, -10)).toBe("behind");
  });
  it("falls back to the sign of actual when plan is zero", () => {
    expect(status(1, 0)).toBe("ahead");
    expect(status(-1, 0)).toBe("behind");
    expect(status(0, 0)).toBe("on-track");
  });
  it("companyStatus reads LTM EBITDA fields", () => {
    expect(companyStatus({ ebitdaLTM: 8, ebitdaPlanLTM: 10 })).toBe("behind");
  });
});
