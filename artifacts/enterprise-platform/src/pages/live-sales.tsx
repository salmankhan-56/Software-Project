import { useGetLiveSales } from "@workspace/api-client-react";
import { formatCurrency, formatNumber, formatPercent, cn } from "@/lib/utils";
import { Activity, MapPin, RefreshCw, AlertCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function LiveSales() {
  // Polling every 5 seconds for live feel
  const { data, isLoading, isFetching } = useGetLiveSales({}, { query: { refetchInterval: 5000 } });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
      case 'good': return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      case 'warning': return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
      case 'critical': return 'text-rose-400 bg-rose-400/10 border-rose-400/20';
      default: return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground flex items-center gap-3">
            Live Sales Monitor
            {isFetching && <RefreshCw className="h-5 w-5 text-primary animate-spin" />}
          </h1>
          <p className="text-muted-foreground mt-1">Real-time performance tracking across all active locations.</p>
        </div>
        {data?.timestamp && (
          <div className="px-4 py-2 bg-primary/10 border border-primary/20 rounded-full text-primary text-sm font-medium flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
            </span>
            Live • Last updated: {new Date(data.timestamp).toLocaleTimeString()}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel rounded-3xl p-6">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" /> Hourly Sales Velocity
          </h3>
          <div className="h-[300px] w-full">
            {isLoading ? (
              <div className="h-full w-full bg-white/5 animate-pulse rounded-xl"></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.hourlyData || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="hour" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(h) => `${h}:00`} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v/1000}k`} />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--border))', opacity: 0.4 }}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '12px' }}
                    formatter={(val: number) => [formatCurrency(val), "Sales"]}
                    labelFormatter={(h) => `${h}:00`}
                  />
                  <Bar dataKey="sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6">
            <h3 className="text-lg font-bold mb-2">Today's Global Summary</h3>
            <div className="space-y-4 mt-6">
              <div>
                <p className="text-sm text-muted-foreground">Total Sales Volume</p>
                <p className="text-3xl font-display font-bold">{data ? formatNumber(data.totalTodaySales) : "0"}</p>
              </div>
              <div className="h-px w-full bg-white/10"></div>
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="text-3xl font-display font-bold text-emerald-400">{data ? formatCurrency(data.totalTodayRevenue) : "$0"}</p>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6 h-[180px] overflow-y-auto custom-scrollbar">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-4">System Alerts</h3>
            <div className="space-y-3">
              {data?.alerts.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No active alerts</p>
              ) : (
                data?.alerts.map((alert, i) => (
                  <div key={i} className="flex gap-2 text-sm items-start">
                    <AlertCircle className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                    <span className="text-foreground/80">{alert}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-1 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-sm text-muted-foreground">
                <th className="py-4 px-6 font-medium">Shop / Location</th>
                <th className="py-4 px-6 font-medium text-right">Today Sales</th>
                <th className="py-4 px-6 font-medium text-right">Revenue</th>
                <th className="py-4 px-6 font-medium text-right">Change</th>
                <th className="py-4 px-6 font-medium text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [1,2,3].map(i => (
                  <tr key={i} className="border-b border-white/5">
                    <td className="py-4 px-6"><div className="h-4 w-32 bg-white/5 animate-pulse rounded"></div></td>
                    <td className="py-4 px-6"><div className="h-4 w-16 bg-white/5 animate-pulse rounded ml-auto"></div></td>
                    <td className="py-4 px-6"><div className="h-4 w-20 bg-white/5 animate-pulse rounded ml-auto"></div></td>
                    <td className="py-4 px-6"><div className="h-4 w-12 bg-white/5 animate-pulse rounded ml-auto"></div></td>
                    <td className="py-4 px-6"><div className="h-6 w-20 bg-white/5 animate-pulse rounded-full mx-auto"></div></td>
                  </tr>
                ))
              ) : (
                data?.shops.map((shop) => (
                  <tr key={shop.shopId} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-foreground">{shop.shopName}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <MapPin className="h-3 w-3" /> {shop.locationName} ({shop.shopCode})
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right font-medium">{formatNumber(shop.todaySales)}</td>
                    <td className="py-4 px-6 text-right font-medium">{formatCurrency(shop.todayRevenue)}</td>
                    <td className="py-4 px-6 text-right">
                      <span className={cn(
                        "text-sm font-semibold",
                        shop.changePercent > 0 ? "text-emerald-400" : "text-rose-400"
                      )}>
                        {formatPercent(shop.changePercent)}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex justify-center">
                        <span className={cn(
                          "px-3 py-1 rounded-full text-xs font-semibold capitalize border",
                          getStatusColor(shop.status)
                        )}>
                          {shop.status}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
