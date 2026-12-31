import { useState, type ReactNode } from "react";
import { Check, Compass, SlidersHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Option = { id: string; label: string };

export function DirectoryTools({ label, search, filter, children }: {
  label: string;
  search: ReactNode;
  filter?: { value: string; choices: Option[]; select: (id: string) => void; reset?: {label: string; run: () => void} };
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const active = filter && filter.value !== "all";
  const selected = filter?.choices.find(option => option.id === filter.value);
  const Icon = filter ? SlidersHorizontal : Compass;
  return (
    <div className="flex min-w-0 items-center gap-2" data-directory-tools>
      <div className="min-w-0 flex-1">{search}</div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" aria-label={active ? label + " · " + (selected?.label ?? filter.value) : label}
            className={"inline-flex min-h-12 min-w-12 max-w-[42%] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold " +
              (active ? "border-orange-500 bg-orange-500 text-black" : "border-[var(--participation-rule)] bg-[var(--participation-panel)] text-[var(--participation-ink)]")}>
            <Icon size={18} aria-hidden className="shrink-0" />
            <span className={active ? "truncate" : "hidden truncate sm:inline"}>{active ? selected?.label ?? filter.value : label}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" collisionPadding={12} aria-label={label}
          className="max-h-[min(65dvh,var(--radix-popover-content-available-height))] w-64 max-w-[90vw] overflow-y-auto rounded-2xl p-2">
          <p className="px-3 py-2 text-sm font-semibold text-muted-foreground">{label}</p>
          {filter ? filter.choices.map(option => (
            <button key={option.id} type="button" aria-pressed={option.id === filter.value}
              className="flex min-h-12 w-full items-center justify-between gap-2 rounded-xl px-3 text-left hover:bg-muted focus-visible:bg-muted aria-pressed:bg-orange-500 aria-pressed:text-black"
              onClick={() => { filter.select(option.id); setOpen(false); }}>
              <span className="[overflow-wrap:anywhere]">{option.label}</span>
              {option.id === filter.value && <Check aria-hidden className="shrink-0" size={18} />}
            </button>
          )) : children}
          {filter?.reset && <button type="button" className="min-h-12 w-full border-t px-3 text-left font-semibold"
            onClick={() => { filter.reset?.run(); setOpen(false); }}>{filter.reset.label}</button>}
        </PopoverContent>
      </Popover>
    </div>
  );
}
