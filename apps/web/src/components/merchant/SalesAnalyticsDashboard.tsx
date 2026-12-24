import { useLocalizedText } from "@/i18n/I18nContext";
import { currentUiLocale } from "@/i18n/geo-locale";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { DollarSign, TrendingUp, Users, Package, ShoppingCart } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface SalesSummary {
    totalSales: number;
    totalRevenue: number;
    totalPointsRedeemed: number;
    validatedRedemptions: number;
    pendingRedemptions: number;
}

interface TopProduct {
    name: string;
    category: string;
    salesCount: number;
}

interface CustomerInsights {
    uniqueCustomers: number;
    totalPurchases: number;
    avgPurchasesPerCustomer: number;
    repeatCustomerRate: number;
}

const SalesAnalyticsDashboard = () => {
  const localizedText = useLocalizedText();
  const { t: webT } = useWebI18n();
    const { session } = useAuth();
    const [timeRange, setTimeRange] = useState("30");
    const [summary, setSummary] = useState<SalesSummary | null>(null);
    const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
    const [customerInsights, setCustomerInsights] = useState<CustomerInsights | null>(null);
    const [salesOverTime, setSalesOverTime] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    const fetchAnalytics = useCallback(async () => {
        setIsLoading(true);
        setLoadError(null);
        try {
            const daysAgo = parseInt(timeRange);
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - daysAgo);

            const params = new URLSearchParams({
                startDate: startDate.toISOString(),
                endDate: new Date().toISOString(),
            });

            const [summaryRes, topProductsRes, customersRes, salesTimeRes] = await Promise.all([
                fetch(`${API_URL}/api/merchant/analytics/summary?${params}`, {
                    headers: { 'Authorization': `Bearer ${session?.access_token}` },
                }),
                fetch(`${API_URL}/api/merchant/analytics/top-products?${params}&limit=5`, {
                    headers: { 'Authorization': `Bearer ${session?.access_token}` },
                }),
                fetch(`${API_URL}/api/merchant/analytics/customers?${params}`, {
                    headers: { 'Authorization': `Bearer ${session?.access_token}` },
                }),
                fetch(`${API_URL}/api/merchant/analytics/sales-over-time?${params}&groupBy=day`, {
                    headers: { 'Authorization': `Bearer ${session?.access_token}` },
                }),
            ]);

            const responses = [summaryRes, topProductsRes, customersRes, salesTimeRes];
            const failed = responses.find((response) => !response.ok);
            if (failed) {
                throw new Error(`Merchant analytics source returned HTTP ${failed.status}`);
            }

            const [summaryData, topProductsData, customersData, salesTimeData] = await Promise.all([
                summaryRes.json(),
                topProductsRes.json(),
                customersRes.json(),
                salesTimeRes.json(),
            ]);

            setSummary(summaryData);
            setTopProducts(Array.isArray(topProductsData) ? topProductsData : []);
            setCustomerInsights(customersData);
            setSalesOverTime(Array.isArray(salesTimeData) ? salesTimeData : []);
        } catch (error) {
            console.error('Error fetching analytics:', error);
            setSummary(null);
            setTopProducts([]);
            setCustomerInsights(null);
            setSalesOverTime([]);
            setLoadError(error instanceof Error ? error.message : 'Merchant analytics could not be loaded.');
        } finally {
            setIsLoading(false);
        }
    }, [timeRange, session?.access_token]);

    useEffect(() => {
        if (session?.access_token) void fetchAnalytics();
    }, [session?.access_token, fetchAnalytics]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <p className="text-muted-foreground">Loading analytics...</p>
            </div>
        );
    }

    if (loadError) {
        return (
            <div role="alert" className="rounded-2xl border border-red-500/25 bg-red-500/[.06] p-6">
                <p className="text-sm font-black text-red-200">Sales analytics could not be loaded.</p>
                <Button variant="outline" className="mt-3" onClick={() => void fetchAnalytics()}>{localizedText("release.18")}</Button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h2 className="font-sans break-words text-2xl font-bold tabular-nums text-foreground">{localizedText("reliability.sales-analytics.56442d0")}</h2>
                    <p className="text-muted-foreground">{localizedText("reliability.sales-and-customer-activity-for.b37900c")}</p>
                </div>

                <Select value={timeRange} onValueChange={setTimeRange}>
                    <SelectTrigger aria-label={localizedText("reliability.sales-reporting-period.112b215")} className="min-h-11 w-full sm:w-[180px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="7">Last 7 days</SelectItem>
                        <SelectItem value="30">Last 30 days</SelectItem>
                        <SelectItem value="90">Last 90 days</SelectItem>
                        <SelectItem value="365">Last year</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="font-sans text-sm font-medium">{webT("web.totalRevenue")}</CardTitle>
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="break-words text-2xl font-bold tabular-nums">
                            ${summary?.totalRevenue?.toFixed(2) || '0.00'}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {summary?.totalSales || 0} {webT("web.salesLower")}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="font-sans text-sm font-medium">Total Sales</CardTitle>
                        <ShoppingCart className="w-4 h-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="break-words text-2xl font-bold tabular-nums">{summary?.totalSales || 0}</div>
                        <p className="text-xs text-muted-foreground">
                            {summary?.validatedRedemptions || 0} validated
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="font-sans text-sm font-medium">Unique Customers</CardTitle>
                        <Users className="w-4 h-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="break-words text-2xl font-bold tabular-nums">{customerInsights?.uniqueCustomers || 0}</div>
                        <p className="text-xs text-muted-foreground">
                            {customerInsights?.repeatCustomerRate?.toFixed(1) || 0}% repeat rate
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="font-sans text-sm font-medium">Points Redeemed</CardTitle>
                        <TrendingUp className="w-4 h-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="break-words text-2xl font-bold tabular-nums">
                            {summary?.totalPointsRedeemed?.toLocaleString(currentUiLocale()) || 0}
                        </div>
                        <p className="text-xs text-muted-foreground">Platform points</p>
                    </CardContent>
                </Card>
            </div>

            {/* Sales Chart */}
            <Card>
                <CardHeader>
                    <CardTitle className="font-sans">{localizedText("reliability.sales-over-time.9376505")}</CardTitle>
                    <CardDescription>Daily sales and revenue trends</CardDescription>
                </CardHeader>
                <CardContent>
                    {salesOverTime.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={salesOverTime}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="period" />
                                <YAxis yAxisId="left" />
                                <YAxis yAxisId="right" orientation="right" />
                                <Tooltip />
                                <Line
                                    isAnimationActive={false}
                                    yAxisId="left"
                                    type="monotone"
                                    dataKey="salesCount"
                                    stroke="hsl(var(--primary))"
                                    name="Sales"
                                />
                                <Line
                                    isAnimationActive={false}
                                    yAxisId="right"
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="hsl(var(--muted-foreground))"
                                    name="Revenue ($)"
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <p className="text-center text-muted-foreground py-8">No sales data available</p>
                    )}
                </CardContent>
            </Card>

            {/* Top Products */}
            <Card>
                <CardHeader>
                    <CardTitle className="font-sans">{localizedText("reliability.top-selling-products.a9bed8d")}</CardTitle>
                    <CardDescription>Your best performers</CardDescription>
                </CardHeader>
                <CardContent>
                    {topProducts.length > 0 ? (
                        <div className="space-y-3">
                            {topProducts.map((product, index) => (
                                <div key={index} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                                            {index + 1}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="break-words font-medium">{product.name}</p>
                                            <p className="text-sm text-muted-foreground">{product.category}</p>
                                        </div>
                                    </div>
                                    <Badge variant="secondary">
                                        <Package className="w-3 h-3 mr-1" />
                                        {product.salesCount} {webT("web.salesLower")}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-center text-muted-foreground py-8">No sales data yet</p>
                    )}
                </CardContent>
            </Card>

            {/* Customer Insights */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="font-sans">{localizedText("reliability.customer-activity.c237cd5")}</CardTitle>
                        <CardDescription>Understanding your customers</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-muted-foreground">Avg. Purchases per Customer</span>
                            <span className="font-bold">{customerInsights?.avgPurchasesPerCustomer?.toFixed(1) || 0}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-muted-foreground">Repeat Customer Rate</span>
                            <span className="font-bold">{customerInsights?.repeatCustomerRate?.toFixed(1) || 0}%</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-muted-foreground">Total Purchases</span>
                            <span className="font-bold">{customerInsights?.totalPurchases || 0}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="font-sans">{localizedText("reliability.redemption-status.b8b9a30")}</CardTitle>
                        <CardDescription>Track redemption activity</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-muted-foreground">Validated</span>
                            <Badge variant="default">{summary?.validatedRedemptions || 0}</Badge>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-muted-foreground">{webT("promoPushCreatorPage.thPending")}</span>
                            <Badge variant="secondary">{summary?.pendingRedemptions || 0}</Badge>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default SalesAnalyticsDashboard;
