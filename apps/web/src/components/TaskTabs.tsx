import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { useLocation, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { AccessTabs } from "./AccessTabs";

type Task = {
  id: string;
  label: string;
  icon: LucideIcon;
  panel: ReactNode;
  disabled?: boolean;
};

export function TaskTabs({ label, tasks, legacyHash = false }: {
  label: string;
  tasks: Task[];
  legacyHash?: boolean;
}) {
  const [params, setParams] = useSearchParams();
  const { hash } = useLocation();
  const requested = params.get("view") ?? (legacyHash ? hash.slice(1) : "");
  const available = tasks.filter(task => !task.disabled);
  const active = available.find(task => task.id === requested) ?? available[0];
  if (!active) return null;
  if (tasks.length === 1) return <>{active.panel}</>;

  function select(id: string) {
    const next = new URLSearchParams(params);
    if (id === available[0].id) next.delete("view");
    else next.set("view", id);
    setParams(next, { preventScrollReset: true });
  }

  return (
    <Tabs value={active.id} activationMode="manual" onValueChange={select} className="min-w-0" data-task-tabs>
      <AccessTabs label={label} choices={tasks} />
      {available.map(task => (
        <TabsContent key={task.id} value={task.id} className="mt-5 min-w-0">
          {task.panel}
        </TabsContent>
      ))}
    </Tabs>
  );
}
