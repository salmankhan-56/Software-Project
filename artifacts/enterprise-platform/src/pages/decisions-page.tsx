import { useQuery } from "@tanstack/react-query";
import { History, GitBranch, Shield, Globe, FileText } from "lucide-react";

const API_BASE = "/api";

async function fetchWithAuth(url: string) {
  const token = localStorage.getItem("token");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

const TYPE_CONFIG: Record<string, { icon: any; color: string; bg: string }> = {
  simulation: { icon: GitBranch, color: "text-blue-400", bg: "bg-blue-500/20" },
  risk: { icon: Shield, color: "text-yellow-400", bg: "bg-yellow-500/20" },
  market: { icon: Globe, color: "text-purple-400", bg: "bg-purple-500/20" },
  report: { icon: FileText, color: "text-green-400", bg: "bg-green-500/20" },
};

export default function DecisionsPage() {
  const { data: decisions = [], isLoading } = useQuery({
    queryKey: ["decisions"],
    queryFn: () => fetchWithAuth(`${API_BASE}/decisions`),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Decision History</h1>
        <p className="text-slate-400 mt-1">Review all past simulations, risk assessments, market analyses, and reports</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(TYPE_CONFIG).map(([type, config]) => {
          const count = decisions.filter((d: any) => d.type === type).length;
          const Icon = config.icon;
          return (
            <div key={type} className="bg-slate-800 rounded-xl p-4 border border-slate-700 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${config.bg}`}><Icon className={`w-4 h-4 ${config.color}`} /></div>
              <div>
                <p className="text-xl font-bold text-white">{count}</p>
                <p className="text-xs text-slate-400 capitalize">{type}s</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Timeline */}
      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" />
        </div>
      ) : decisions.length === 0 ? (
        <div className="text-center py-12 text-slate-400">
          <History className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>No decision history yet. Run simulations, risk assessments, or generate reports to see them here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {decisions.map((d: any) => {
            const config = TYPE_CONFIG[d.type] || TYPE_CONFIG.report;
            const Icon = config.icon;
            return (
              <div key={d.id} className="bg-slate-800 rounded-xl p-4 border border-slate-700 hover:border-slate-600 transition-colors">
                <div className="flex items-start gap-4">
                  <div className={`p-2 rounded-lg flex-shrink-0 mt-0.5 ${config.bg}`}>
                    <Icon className={`w-4 h-4 ${config.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="text-white font-medium text-sm">{d.title}</p>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {d.riskLevel && (
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${d.riskLevel === "high" ? "bg-red-500/20 text-red-400" : d.riskLevel === "medium" ? "bg-yellow-500/20 text-yellow-400" : "bg-green-500/20 text-green-400"}`}>
                            {d.riskLevel} risk
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${config.bg} ${config.color}`}>{d.type}</span>
                      </div>
                    </div>
                    <p className="text-sm text-slate-400 mt-0.5">{d.summary}</p>
                    <p className="text-sm text-slate-300 mt-1">{d.outcome}</p>
                    <p className="text-xs text-slate-500 mt-2">{new Date(d.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
