import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line, ReferenceLine } from "recharts";
import { TrendingUp, Calendar, BarChart2, AlertCircle, RefreshCw } from "lucide-react";

const API_BASE = "/api";

async function fetchWithAuth(url: string) {
  const token = localStorage.getItem("token");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function PredictiveAnalytics() {
  const [period, setPeriod] = useState("6m");
  const [scenario, setScenario] = useState("normal");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["forecast", period, scenario],
    queryFn: () => fetchWithAuth(`${API_BASE}/forecast?period=${period}&scenario=${scenario}`),
  });

  const allData = [
    ...(data?.historical || []).map((d: any) => ({ ...d, type: "historical" })),
    ...(data?.forecast || []).map((d: any) => ({ date: d.date, predictedSales: d.predictedSales, predictedRevenue: d.predictedRevenue, predictedProfit: d.predictedProfit, lowerBound: d.lowerBound, upperBound: d.upperBound, type: "forecast" })),
  ];

  const scenarioColors = { best: "#10b981", normal: "#3b82f6", worst: "#f59e0b" };
  const color = scenarioColors[scenario as keyof typeof scenarioColors];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Predictive Analytics</h1>
          <p className="text-slate-400 mt-1">Sales and profit forecasting based on historical trends</p>
        </div>
        <button onClick={() => refetch()} className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <label className="block text-xs font-medium text-slate-400 mb-2">Forecast Period</label>
          <div className="flex gap-2">
            {[["3m", "3 Months"], ["6m", "6 Months"], ["12m", "12 Months"]].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setPeriod(val)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${period === val ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <label className="block text-xs font-medium text-slate-400 mb-2">Scenario</label>
          <div className="flex gap-2">
            {[["best", "Best Case"], ["normal", "Normal"], ["worst", "Worst Case"]].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setScenario(val)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${scenario === val ? "text-white" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}
                style={scenario === val ? { backgroundColor: scenarioColors[val as keyof typeof scenarioColors] } : {}}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      {data?.metrics && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg"><BarChart2 className="w-5 h-5 text-blue-400" /></div>
              <div>
                <p className="text-xs text-slate-400">Forecast Trend</p>
                <p className="text-lg font-bold text-white capitalize">{data.metrics.trend}</p>
              </div>
            </div>
          </div>
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/20 rounded-lg"><TrendingUp className="w-5 h-5 text-green-400" /></div>
              <div>
                <p className="text-xs text-slate-400">Model Accuracy (MAPE)</p>
                <p className="text-lg font-bold text-white">{(100 - data.metrics.mape).toFixed(1)}%</p>
              </div>
            </div>
          </div>
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg"><Calendar className="w-5 h-5 text-purple-400" /></div>
              <div>
                <p className="text-xs text-slate-400">MAE (Mean Abs. Error)</p>
                <p className="text-lg font-bold text-white">₹{Number(data.metrics.mae).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sales Forecast Chart */}
      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <h3 className="text-base font-semibold text-white mb-4">Sales Forecast — Historical vs Predicted</h3>
        {isLoading ? (
          <div className="h-64 flex items-center justify-center"><div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" /></div>
        ) : error ? (
          <div className="h-64 flex items-center justify-center text-slate-400"><AlertCircle className="w-5 h-5 mr-2" />Failed to load forecast data</div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={allData}>
              <defs>
                <linearGradient id="historicalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={color} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }}
                formatter={(val: number) => [`₹${Number(val).toLocaleString()}`, ""]}
              />
              <Legend />
              <Area type="monotone" dataKey="sales" name="Historical Sales" stroke="#3b82f6" fill="url(#historicalGrad)" dot={false} />
              <Area type="monotone" dataKey="predictedSales" name="Predicted Sales" stroke={color} fill="url(#forecastGrad)" strokeDasharray="5 5" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Revenue & Profit Forecast */}
      {data?.forecast && data.forecast.length > 0 && (
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <h3 className="text-base font-semibold text-white mb-4">Revenue & Profit Projections</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data.forecast}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }}
                formatter={(val: number) => [`₹${Number(val).toLocaleString()}`, ""]}
              />
              <Legend />
              <Line type="monotone" dataKey="predictedRevenue" name="Revenue" stroke="#10b981" dot={true} strokeWidth={2} />
              <Line type="monotone" dataKey="predictedProfit" name="Profit" stroke="#f59e0b" dot={true} strokeWidth={2} />
              <Line type="monotone" dataKey="lowerBound" name="Lower Bound" stroke="#64748b" dot={false} strokeDasharray="3 3" />
              <Line type="monotone" dataKey="upperBound" name="Upper Bound" stroke="#64748b" dot={false} strokeDasharray="3 3" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Forecast Table */}
      {data?.forecast && data.forecast.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-700">
            <h3 className="text-base font-semibold text-white">Forecast Details</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/50">
                <tr>
                  {["Month", "Predicted Sales", "Revenue", "Profit", "Lower Bound", "Upper Bound"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {data.forecast.map((row: any) => (
                  <tr key={row.date} className="hover:bg-slate-700/50">
                    <td className="px-4 py-3 text-white">{row.date}</td>
                    <td className="px-4 py-3 text-blue-400">₹{Number(row.predictedSales).toLocaleString()}</td>
                    <td className="px-4 py-3 text-green-400">₹{Number(row.predictedRevenue).toLocaleString()}</td>
                    <td className="px-4 py-3 text-yellow-400">₹{Number(row.predictedProfit).toLocaleString()}</td>
                    <td className="px-4 py-3 text-slate-400">₹{Number(row.lowerBound).toLocaleString()}</td>
                    <td className="px-4 py-3 text-slate-400">₹{Number(row.upperBound).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
