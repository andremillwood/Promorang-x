import { currentUiLocale } from "@/i18n/geo-locale";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { AdminFunnelSummary } from "@/components/funnels/AdminFunnelSummary";
import { useQuery } from "@tanstack/react-query";
import { useAdminCopy } from "@/i18n/admin-operations-copy";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { format, subDays } from "date-fns";

const COLORS = ["hsl(24, 100%, 50%)", "hsl(45, 100%, 55%)", "hsl(142, 76%, 36%)", "hsl(217, 91%, 60%)", "hsl(280, 65%, 60%)"];

export function AdminAnalyticsTab() {
  const { t: webT } = useWebI18n();
  const copy = useAdminCopy();
  const { user } = useAuth();
  // Fetch user signup trend (last 14 days)
  const signupQuery = useQuery({
    queryKey: ["admin-signup-trend", user?.id],
    queryFn: async () => {
      const { data: profiles, error, count } = await supabase
        .from("profiles")
        .select("created_at", { count: "exact" })
        .gte("created_at", subDays(new Date(), 14).toISOString());
      if (error || !Array.isArray(profiles) || count == null || count !== profiles.length) throw new Error();

      const days = Array.from({ length: 14 }, (_, i) => {
        const date = subDays(new Date(), 13 - i);
        const dayProfiles = profiles?.filter((p) => {
          const pDate = new Date(p.created_at);
          return (
            pDate.getFullYear() === date.getFullYear() &&
            pDate.getMonth() === date.getMonth() &&
            pDate.getDate() === date.getDate()
          );
        });
        return {
          date: format(date, "MMM d"),
          signups: dayProfiles?.length || 0,
        };
      });

      return days;
    },
  });

  // Fetch participation trend (last 14 days)
  const participationQuery = useQuery({
    queryKey: ["admin-participation-trend", user?.id],
    queryFn: async () => {
      const { data: participations, error, count } = await supabase
        .from("moment_participants")
        .select("joined_at", { count: "exact" })
        .gte("joined_at", subDays(new Date(), 14).toISOString());
      if (error || !Array.isArray(participations) || count == null || count !== participations.length) throw new Error();

      const days = Array.from({ length: 14 }, (_, i) => {
        const date = subDays(new Date(), 13 - i);
        const dayParts = participations?.filter((p) => {
          const pDate = new Date(p.joined_at);
          return (
            pDate.getFullYear() === date.getFullYear() &&
            pDate.getMonth() === date.getMonth() &&
            pDate.getDate() === date.getDate()
          );
        });
        return {
          date: format(date, "MMM d"),
          participations: dayParts?.length || 0,
        };
      });

      return days;
    },
  });

  // Fetch moments by category
  const categoryQuery = useQuery({
    queryKey: ["admin-moments-by-category", user?.id],
    queryFn: async () => {
      const { data: moments, error, count } = await supabase
        .from("moments")
        .select("category", { count: "exact" });
      if (error || !Array.isArray(moments) || count == null || count !== moments.length) throw new Error();

      const categoryCount: Record<string, number> = {};
      moments?.forEach((m) => {
        categoryCount[m.category] = (categoryCount[m.category] || 0) + 1;
      });

      return Object.entries(categoryCount).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }));
    },
  });

  // Fetch users by role
  const roleQuery = useQuery({
    queryKey: ["admin-users-by-role", user?.id],
    queryFn: async () => {
      const { data: roles, error, count } = await supabase
        .from("user_roles")
        .select("role", { count: "exact" });
      if (error || !Array.isArray(roles) || count == null || count !== roles.length) throw new Error();

      const roleCount: Record<string, number> = {};
      roles?.forEach((r) => {
        roleCount[r.role] = (roleCount[r.role] || 0) + 1;
      });

      return Object.entries(roleCount).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }));
    },
  });

  // Fetch check-in rate
  const checkInQuery = useQuery({
    queryKey: ["admin-checkin-rate", user?.id],
    queryFn: async () => {
      const { count: totalParts, error: totalError } = await supabase
        .from("moment_participants")
        .select("*", { count: "exact", head: true });

      const { count: checkedIn, error: checkinError } = await supabase
        .from("moment_participants")
        .select("*", { count: "exact", head: true })
        .eq("status", "checked_in");

      if (totalError || checkinError || totalParts == null || checkedIn == null || checkedIn > totalParts) throw new Error();
      return {
        total: totalParts,
        checkedIn,
        rate: totalParts > 0 ? Math.round(checkedIn / totalParts * 100) : null,
      };
    },
  });

  const unavailable = (retry: () => unknown) => <div role="alert" className="flex min-h-24 flex-col items-start justify-center gap-3 text-sm font-medium text-foreground">
    <p>{copy("Analytics source unavailable")}</p><Button variant="outline" className="min-h-11" onClick={() => retry()}>{copy("Refresh")}</Button>
  </div>;
  return (
    <div className="space-y-8">
      <AdminFunnelSummary />
      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* User Signups Trend */}
        <div className="bg-card rounded-xl p-6 border border-border">
          <h3 className="font-semibold text-foreground mb-4">User Signups (14 Days)</h3>
          {signupQuery.isLoading ? (
            <Skeleton className="h-64" />
          ) : signupQuery.isError ? unavailable(signupQuery.refetch) : (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={signupQuery.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="signups"
                  stroke="hsl(24, 100%, 50%)"
                  strokeWidth={3}
                  dot={{ fill: "hsl(24, 100%, 50%)", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Participation Trend */}
        <div className="bg-card rounded-xl p-6 border border-border">
          <h3 className="font-semibold text-foreground mb-4">Participations (14 Days)</h3>
          {participationQuery.isLoading ? (
            <Skeleton className="h-64" />
          ) : participationQuery.isError ? unavailable(participationQuery.refetch) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={participationQuery.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="participations" fill="hsl(142, 76%, 36%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Moments by Category */}
        <div className="bg-card rounded-xl p-6 border border-border">
          <h3 className="font-semibold text-foreground mb-4">Moments by Category</h3>
          {categoryQuery.isLoading ? (
            <Skeleton className="h-64" />
          ) : categoryQuery.isError ? unavailable(categoryQuery.refetch) : categoryQuery.data && categoryQuery.data.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={categoryQuery.data}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryQuery.data.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-muted-foreground">
              {webT("web.noData")}
            </div>
          )}
        </div>

        {/* Users by Role */}
        <div className="bg-card rounded-xl p-6 border border-border">
          <h3 className="font-semibold text-foreground mb-4">Users by Role</h3>
          {roleQuery.isLoading ? (
            <Skeleton className="h-64" />
          ) : roleQuery.isError ? unavailable(roleQuery.refetch) : roleQuery.data && roleQuery.data.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={roleQuery.data} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} width={80} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="value" fill="hsl(217, 91%, 60%)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-muted-foreground">
              {webT("web.noData")}
            </div>
          )}
        </div>
      </div>

      {/* Check-in Rate Card */}
      <div className="bg-card rounded-xl p-6 border border-border">
        <h3 className="font-semibold text-foreground mb-4">Platform Check-in Rate</h3>
        {checkInQuery.isLoading ? (
          <Skeleton className="h-20" />
        ) : checkInQuery.isError ? unavailable(checkInQuery.refetch) : (
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Participations</p>
              <p className="text-3xl font-bold text-foreground">{checkInQuery.data?.total.toLocaleString(currentUiLocale())}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{webT("web.verifiedCheckins")}</p>
              <p className="text-3xl font-bold text-emerald-500">{checkInQuery.data?.checkedIn.toLocaleString(currentUiLocale())}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{webT("web.checkinRate")}</p>
              <p className="text-3xl font-bold text-primary">{checkInQuery.data?.rate == null ? copy("No denominator; rate unavailable.") : checkInQuery.data.rate + "%"}</p>
              {checkInQuery.data?.rate != null && <div className="mt-2 h-2 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${checkInQuery.data?.rate || 0}%` }}
                />
              </div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
