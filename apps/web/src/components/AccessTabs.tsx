import type { LucideIcon } from "lucide-react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

type Choice = { id: string; label: string; icon: LucideIcon; count?: number; disabled?: boolean };

export function AccessTabs({ label, choices }: { label: string; choices: Choice[] }) {
  return (
    <TabsList aria-label={label} className="grid h-auto w-full sm:grid sm:w-full auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-muted p-1">
      {choices.map(({ id, icon: Icon, label, count, disabled }) => (
        <TabsTrigger key={id} value={id} disabled={disabled}
          className="min-h-12 min-w-0 flex-col gap-1 whitespace-normal rounded-xl px-1 py-2 text-xs text-foreground [overflow-wrap:anywhere] focus-visible:ring-2 data-[state=active]:bg-[#ff7900] data-[state=active]:text-black sm:flex-row sm:gap-2 sm:text-sm">
          <Icon aria-hidden size={17} />
          <span>{label}{count != null && <span className="ml-1 hidden tabular-nums sm:inline">{count}</span>}</span>
        </TabsTrigger>
      ))}
    </TabsList>
  );
}
