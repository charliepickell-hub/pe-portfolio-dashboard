const EMPTY = "—";

/** Formats a USD-millions value, e.g. 42.3 → "$42.3M", 1250 → "$1.25B". */
export function formatCurrencyM(valueM: number | null | undefined): string {
  if (valueM === null || valueM === undefined || !Number.isFinite(valueM)) return EMPTY;
  const sign = valueM < 0 ? "-" : "";
  const abs = Math.abs(valueM);
  if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(2)}B`;
  return `${sign}$${abs.toFixed(1)}M`;
}

/** Formats a fraction as a percentage, e.g. 0.034 → "3.4%". */
export function formatPct(fraction: number | null | undefined, digits = 1): string {
  if (fraction === null || fraction === undefined || !Number.isFinite(fraction)) return EMPTY;
  return `${(fraction * 100).toFixed(digits)}%`;
}

/** Formats a fraction with an explicit sign, e.g. 0.052 → "+5.2%", -0.052 → "−5.2%". */
export function formatSignedPct(fraction: number | null | undefined, digits = 1): string {
  if (fraction === null || fraction === undefined || !Number.isFinite(fraction)) return EMPTY;
  const rounded = Number((fraction * 100).toFixed(digits));
  if (rounded === 0) return `${(0).toFixed(digits)}%`;
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded).toFixed(digits)}%`;
}

/** Formats an already-multiplied percentage, e.g. 97.31 → "97.3%". */
export function formatAttainment(pct: number | null | undefined, digits = 1): string {
  if (pct === null || pct === undefined || !Number.isFinite(pct)) return EMPTY;
  return `${pct.toFixed(digits)}%`;
}

export function formatMoic(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return EMPTY;
  return `${value.toFixed(2)}x`;
}
