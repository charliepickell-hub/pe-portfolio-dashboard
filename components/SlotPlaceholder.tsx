export function SlotPlaceholder({ title, ticket }: { title: string; ticket: string }) {
  return (
    <div className="flex min-h-28 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/60 px-6 py-8 text-sm text-slate-500">
      <span>
        <span className="font-medium text-slate-700">{title}</span> · coming in {ticket}
      </span>
    </div>
  );
}
