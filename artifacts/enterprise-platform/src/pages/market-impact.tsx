import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Globe, TrendingDown, TrendingUp, AlertCircle, BarChart2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

const API_BASE = "/api";

async function fetchWithAuth(url: string, options?: RequestInit) {
  const token = localStorage.getItem("token");
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options?.headers || {}) },
  });
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

export default function MarketImpact() {
  const qc = useQueryClient();
  const [form, setForm] = useState({ competitorPriceChange: "-5", marketDemandChange: "10", ourPriceResponse: "0" });
  const [result, setResult] = useState<any>(null);

  const historyQuery = useQuery({
    queryKey: ["market-history"],
    queryFn: () => fetchWithAuth(`${API_BASE}/market/history`),
  });

  const analyzeMutation = useMutation({
    mutationFn: (data: any) => fetchWithAuth(`${API_BASE}/market/impact`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (data) => {
      setResult(data);
      qc.invalidateQueries({ queryKey: ["market-history"] });
    },
  });

  const impactData = result ? [
    { metric: "Sales Impact", value: result.estimatedSalesImpact },
    { metric: "Revenue Impact", value: result.estimatedRevenueImpact },
    { metric: "Profit Impact", value: result.estimatedProfitImpact },
    { metric: "Market Share", value: result.estimatedMarketShareChange },
  ] : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Market & Competitor Impact</h1>
        <p className="text-slate-400 mt-1">Simulate competitor pricing and market demand changes on your business</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Form */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <h3 className="text-base font-semibold text-white mb-5 flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-400" /> Market Scenario Parameters
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Competitor Price Change (%)</label>
              <input type="number" step="1" value={form.competitorPriceChange}
                onChange={e => setForm({ ...form, competitorPriceChange: e.target.value })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <p className="text-xs text-slate-500 mt-1">Negative = competitor cut prices (bad for us)</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Overall Market Demand Change (%)</label>
              <input type="number" step="1" value={form.marketDemandChange}
                onChange={e => setForm({ ...form, marketDemandChange: e.target.value })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <p className="text-xs text-slate-500 mt-1">Positive = market growing</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Our Price Response (%)</label>
              <input type="number" step="1" value={form.ourPriceResponse}
                onChange={e => setForm({ ...form, ourPriceResponse: e.target.value })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <p className="text-xs text-slate-500 mt-1">Our price adjustment in response (0 = no change)</p>
            </div>
          </div>
          <button
            onClick={() => analyzeMutation.mutate({ competitorPriceChange: Number(form.competitorPriceChange), marketDemandChange: Number(form.marketDemandChange), ourPriceResponse: Number(form.ourPriceResponse) })}
            disabled={analyzeMutation.isPending}
            className="w-full mt-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
          >
            {analyzeMutation.isPending ? "Analyzing..." : "Analyze Market Impact"}
          </button>
        </div>

        {/* Results */}
        {result ? (
          <div className="space-y-4">
            <div className={`rounded-xl p-5 border ${result.riskLevel === "high" ? "bg-red-500/10 border-red-500/30" : result.riskLevel === "medium" ? "bg-yellow-500/10 border-yellow-500/30" : "bg-green-500/10 border-green-500/30"}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${result.riskLevel === "high" ? "bg-red-500/20 text-red-400" : result.riskLevel === "medium" ? "bg-yellow-500/20 text-yellow-400" : "bg-green-500/20 text-green-400"}`}>
                  {result.riskLevel} risk
                </span>
              </div>
              <p className="text-sm text-slate-300">{result.analysis}</p>
            </div>

            {/* Impact Chart */}
            <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
              <h4 className="text-sm font-semibold text-white mb-3">Estimated Impact (%)</h4>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={impactData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v.toFixed(1)}%`} />
                  <YAxis dataKey="metric" type="category" stroke="#64748b" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`, "Impact"]} contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                  <ReferenceLine x={0} stroke="#64748b" />
                  <Bar dataKey="value" radius={4} fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Recommendations */}
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h4 className="text-sm font-semibold text-white mb-3">AI Recommendations</h4>
              <div className="space-y-2">
                {result.recommendations.map((rec: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="text-blue-400 mt-0.5 flex-shrink-0">→</span> {rec}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-800 rounded-xl p-12 border border-slate-700 flex flex-col items-center justify-center text-center">
            <Globe className="w-12 h-12 text-slate-600 mb-4" />
            <p className="text-slate-400">Configure market scenario parameters and run analysis</p>
          </div>
        )}
      </div>

      {/* History */}
      {historyQuery.data && historyQuery.data.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-700"><h3 className="text-base font-semibold text-white">Analysis History</h3></div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/50">
                <tr>
                  {["Date", "Competitor Price Δ", "Market Demand Δ", "Sales Impact", "Risk"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {historyQuery.data.map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-700/50">
                    <td className="px-4 py-3 text-slate-300">{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-white">{Number(r.competitorPriceChange) > 0 ? "+" : ""}{Number(r.competitorPriceChange).toFixed(1)}%</td>
                    <td className="px-4 py-3 text-white">{Number(r.marketDemandChange) > 0 ? "+" : ""}{Number(r.marketDemandChange).toFixed(1)}%</td>
                    <td className={`px-4 py-3 font-medium ${Number(r.estimatedSalesImpact) >= 0 ? "text-green-400" : "text-red-400"}`}>
                      {Number(r.estimatedSalesImpact) > 0 ? "+" : ""}{Number(r.estimatedSalesImpact).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${r.riskLevel === "high" ? "bg-red-500/20 text-red-400" : r.riskLevel === "medium" ? "bg-yellow-500/20 text-yellow-400" : "bg-green-500/20 text-green-400"}`}>
                        {r.riskLevel}
                      </span>
                    </td>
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
