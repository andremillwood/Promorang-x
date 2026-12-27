import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

export type RoleWorkspaceItem = { id: string; label: string; icon: LucideIcon; hint?: string };

/** Visible Radix triggers keep labels, focus, selection and panels in one place. */
export function RoleWorkspaceTabs({ label, items, adaptive = false }: { label: string; items: RoleWorkspaceItem[]; adaptive?: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!adaptive || !ref.current) return;
    const row = ref.current;
    const selected = row.querySelector<HTMLElement>('[data-state="active"]');
    if (selected) row.scrollLeft = selected.offsetLeft - row.offsetLeft - Math.max(0, (row.clientWidth-selected.offsetWidth)/2);
  }, [adaptive]);
  return (
    <TabsList ref={ref} aria-label={label} className={cn("flex w-full justify-start gap-1 rounded-none bg-transparent p-0 sm:w-full sm:justify-start", adaptive ? "h-auto flex-nowrap overflow-x-auto" : "flex-wrap overflow-visible")}>
      {items.map(({ id, label: text, icon: Icon, hint }) => (
        <TabsTrigger key={id} value={id} title={hint} className={cn("min-h-11 max-w-full gap-2 rounded-none border-b-[3px] border-transparent px-3 py-2 text-left text-sm font-medium data-[state=active]:bg-transparent data-[state=active]:shadow-none", adaptive ? "shrink-0 whitespace-nowrap text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-primary" : "whitespace-normal text-white/70 data-[state=active]:border-orange-400 data-[state=active]:text-orange-300")}>
          <Icon aria-hidden="true" className="h-4 w-4 shrink-0" /><span className="min-w-0 break-words">{text}</span>
        </TabsTrigger>
      ))}
    </TabsList>
  );
}
