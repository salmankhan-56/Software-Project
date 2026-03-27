import { useGetDashboard } from "@workspace/api-client-react";
import { KPICard } from "@/components/KPICard";
import { DollarSign, ShoppingCart, TrendingUp, AlertTriangle, ShieldAlert, Sparkles, Activity } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend
} from 'recharts';

export default function Dashboard() {
  const { data, isLoading, error } = useGetDashboard();

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 glass-panel rounded-3xl p-8 text-center">
        <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-xl font-bold mb-2">Failed to load dashboard</h2>
        <p className="text-muted-foreground">Ensure the API is running and seeded.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      <div>
        <h1 className="text-3xl font-bold font-display text-foreground">Enterprise Overview</h1>
        <p className="text-muted-foreground mt-1">AI-driven real-time insights and decision intelligence.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard 
          title="Total Revenue" 
          value={data ? formatCurrency(data.kpi.totalRevenue) : "$0"} 
          change={data?.kpi.revenueChange}
          icon={<DollarSign className="h-24 w-24 text-primary" />}
          loading={isLoading}
        />
        <KPICard 
          title="Total Sales" 
          value={data ? formatNumber(data.kpi.totalSales) : "0"} 
          change={data?.kpi.salesChange}
          icon={<ShoppingCart className="h-24 w-24 text-accent" />}
          loading={isLoading}
        />
        <KPICard 
          title="Total Profit" 
          value={data ? formatCurrency(data.kpi.totalProfit) : "$0"} 
          change={data?.kpi.profitChange}
          icon={<TrendingUp className="h-24 w-24 text-emerald-500" />}
          loading={isLoading}
        />
        <KPICard 
          title="Forecast Accuracy" 
          value={data ? `${data.kpi.forecastAccuracy}%` : "0%"} 
          change={2.1}
          icon={<Activity className="h-24 w-24 text-purple-500" />}
          loading={isLoading}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="xl:col-span-2 glass-panel rounded-3xl p-6 shadow-lg">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" /> Revenue & Profit Trends
          </h3>
          <div className="h-[350px] w-full">
            {isLoading ? (
              <div className="h-full w-full bg-white/5 animate-pulse rounded-xl"></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.chartData || []} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '12px', color: 'hsl(var(--foreground))' }}
                    itemStyle={{ fontWeight: 600 }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                  <Area type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorProfit)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* AI Insights & Risk Alerts */}
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 shadow-lg h-[200px] overflow-hidden flex flex-col">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-accent">
              <Sparkles className="h-5 w-5" /> AI Insights
            </h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3">
              {isLoading ? (
                [1,2,3].map(i => <div key={i} className="h-10 bg-white/5 animate-pulse rounded-lg"></div>)
              ) : (
                data?.aiInsights.map((insight, idx) => (
                  <div key={idx} className="p-3 bg-primary/10 border border-primary/20 rounded-xl text-sm">
                    {insight}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6 shadow-lg h-[200px] overflow-hidden flex flex-col">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5" /> Active Risk Alerts
            </h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3">
              {isLoading ? (
                 [1,2].map(i => <div key={i} className="h-12 bg-white/5 animate-pulse rounded-lg"></div>)
              ) : (
                data?.riskAlerts.map((alert) => (
                  <div key={alert.id} className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl flex gap-3 items-start">
                    <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
                    <div>
                      <p className="text-sm font-semibold">{alert.location}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{alert.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
