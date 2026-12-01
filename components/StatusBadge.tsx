import { STATUS_STYLE } from "@/lib/status-style";
import type { Status } from "@/lib/types";

export function StatusBadge({ status }: { status: Status }) {
  const style = STATUS_STYLE[status];
  return (
    <span
      data-status={status}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badgeClass}`}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: style.color }} aria-hidden />
      {style.label}
    </span>
  );
}
