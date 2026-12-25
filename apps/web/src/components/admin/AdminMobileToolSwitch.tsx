import { Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAdminCopy } from "@/i18n/admin-operations-copy";
import { Input } from "@/components/ui/input";

export type AdminToolItem = {
  value: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
};

export type AdminToolGroup = {
  label: string;
  items: AdminToolItem[];
};

type AdminMobileToolSwitchProps = {
  groups: AdminToolGroup[];
  activeTab: string;
  onChange: (value: string) => void;
  search: string;
  onSearch: (value: string) => void;
};

export function AdminMobileToolSwitch({
  groups,
  activeTab,
  onChange,
  search,
  onSearch,
}: AdminMobileToolSwitchProps) {
  const copy = useAdminCopy();
  const currentWorkspace = groups.find(group => group.items.some(item => item.value === activeTab))?.label;

  return (
    <div className="space-y-2 border-b border-border px-4 py-3 lg:hidden">
      <label className="block text-sm font-semibold text-foreground">
        {copy("Admin tool")} {currentWorkspace && <span aria-hidden="true" className="ml-1 font-normal text-muted-foreground">· {currentWorkspace}</span>}
        <select
          aria-label={copy("Admin tool")}
          value={activeTab}
          onChange={(event) => onChange(event.target.value)}
          className="mt-1 h-12 w-full rounded-md border border-border bg-background px-3 text-base text-foreground"
        >
          {groups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.items.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          aria-label={copy("Find an admin tool")} placeholder={copy("Find an admin tool")}
          className="min-h-11 rounded-md border-border bg-background pl-9 text-foreground placeholder:text-muted-foreground"
        />
      </div>

    </div>
  );
}
