import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Shield, AlertTriangle, CheckCircle, XCircle, TrendingDown } from "lucide-react";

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

export default function RiskAnalysis() {
  const qc = useQueryClient();
  const [form, setForm] = useState({ margin: "0.20", costVolatility: "0.10", demandChange: "0.0", revenueChange: "0.05" });
  const [result, setResult] = useState<any>(null);

  const historyQuery = useQuery({
    queryKey: ["risk-history"],
    queryFn: () => fetchWithAuth(`${API_BASE}/risk/history`),
  });

  const assessMutation = useMutation({
    mutationFn: (data: any) => fetchWithAuth(`${API_BASE}/risk/assess`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (data) => {
      setResult(data);
      qc.invalidateQueries({ queryKey: ["risk-history"] });
    },
  });

  const handleAssess = () => {
    assessMutation.mutate({
      margin: parseFloat(form.margin),
      costVolatility: parseFloat(form.costVolatility),
      demandChange: parseFloat(form.demandChange),
      revenueChange: parseFloat(form.revenueChange),
    });
  };

  const riskColors = { low: "text-green-400", medium: "text-yellow-400", high: "text-red-400" };
  const riskBg = { low: "bg-green-500/10 border-green-500/30", medium: "bg-yellow-500/10 border-yellow-500/30", high: "bg-red-500/10 border-red-500/30" };
  const RiskIcon = ({ level }: { level: string }) => level === "high" ? <XCircle className="w-5 h-5 text-red-400" /> : level === "medium" ? <AlertTriangle className="w-5 h-5 text-yellow-400" /> : <CheckCircle className="w-5 h-5 text-green-400" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Risk Analysis</h1>
        <p className="text-slate-400 mt-1">Evaluate business risk based on financial parameters</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Form */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <h3 className="text-base font-semibold text-white mb-5 flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-400" /> Risk Assessment Parameters
          </h3>
          <div className="space-y-4">
            {[
              { key: "margin", label: "Profit Margin", help: "e.g. 0.20 = 20%" },
              { key: "costVolatility", label: "Cost Volatility", help: "e.g. 0.10 = 10% volatility" },
              { key: "demandChange", label: "Demand Change", help: "e.g. -0.15 = 15% decline" },
              { key: "revenueChange", label: "Revenue Change", help: "e.g. 0.05 = 5% growth" },
            ].map(({ key, label, help }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-slate-300 mb-1">{label}</label>
                <input
                  type="number"
                  step="0.01"
                  value={form[key as keyof typeof form]}
                  onChange={e => setForm({ ...form, [key]: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                <p className="text-xs text-slate-500 mt-1">{help}</p>
              </div>
            ))}
          </div>
          <button
            onClick={handleAssess}
            disabled={assessMutation.isPending}
            className="w-full mt-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
          >
            {assessMutation.isPending ? "Assessing..." : "Run Risk Assessment"}
          </button>
        </div>

        {/* Result Panel */}
        <div className="space-y-4">
          {result ? (
            <>
              <div className={`rounded-xl p-6 border ${riskBg[result.level as keyof typeof riskBg]}`}>
                <div className="flex items-center gap-3 mb-4">
                  <RiskIcon level={result.level} />
                  <div>
                    <h3 className="text-white font-bold text-lg capitalize">{result.level} Risk</h3>
                    <p className="text-slate-400 text-sm">Score: {result.score.toFixed(1)} / 100</p>
                  </div>
                </div>
                {/* Score Bar */}
                <div className="mb-4">
                  <div className="w-full bg-slate-700 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all ${result.level === "high" ? "bg-red-500" : result.level === "medium" ? "bg-yellow-500" : "bg-green-500"}`}
                      style={{ width: `${Math.min(100, result.score)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>0 (Low)</span><span>50 (Medium)</span><span>100 (High)</span>
                  </div>
                </div>
                <p className="text-slate-300 text-sm">{result.explanation}</p>
              </div>

              {/* Factors breakdown */}
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <h4 className="text-white font-semibold mb-4">Risk Factor Breakdown</h4>
                <div className="space-y-3">
                  {result.factors.map((f: any) => (
                    <div key={f.factor} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-300">{f.factor}</span>
                        <span className={f.contribution > 0 ? "text-red-400" : "text-green-400"}>
                          {f.contribution > 0 ? "+" : ""}{f.contribution.toFixed(0)} pts
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{f.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-slate-800 rounded-xl p-12 border border-slate-700 flex flex-col items-center justify-center text-center">
              <Shield className="w-12 h-12 text-slate-600 mb-4" />
              <p className="text-slate-400">Fill in the parameters and run an assessment to see your risk profile</p>
            </div>
          )}
          {assessMutation.isError && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">
              Failed to run assessment. Please try again.
            </div>
          )}
        </div>
      </div>

      {/* History */}
      {historyQuery.data && historyQuery.data.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-700">
            <h3 className="text-base font-semibold text-white">Assessment History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/50">
                <tr>
                  {["Date", "Score", "Level", "Explanation"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {historyQuery.data.slice(0, 10).map((a: any) => (
                  <tr key={a.id} className="hover:bg-slate-700/50">
                    <td className="px-4 py-3 text-slate-300">{new Date(a.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-white font-medium">{Number(a.score).toFixed(1)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${a.level === "high" ? "bg-red-500/20 text-red-400" : a.level === "medium" ? "bg-yellow-500/20 text-yellow-400" : "bg-green-500/20 text-green-400"}`}>
                        {a.level}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 max-w-xs truncate">{a.explanation}</td>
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
