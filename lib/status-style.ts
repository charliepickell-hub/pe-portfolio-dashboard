import type { Status } from "./types";

export const STATUS_ORDER: Status[] = ["ahead", "on-track", "behind"];

/** Single source of truth for status labels and colors (badges, cards, charts). */
export const STATUS_STYLE: Record<
  Status,
  { label: string; badgeClass: string; color: string }
> = {
  ahead: {
    label: "Ahead",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    color: "#059669",
  },
  "on-track": {
    label: "On track",
    badgeClass: "bg-blue-50 text-blue-700 ring-blue-600/20",
    color: "#2563eb",
  },
  behind: {
    label: "Behind",
    badgeClass: "bg-rose-50 text-rose-700 ring-rose-600/20",
    color: "#e11d48",
  },
};
