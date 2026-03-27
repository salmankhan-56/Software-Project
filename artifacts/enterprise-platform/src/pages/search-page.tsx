import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter, FileText, Database, GitBranch } from "lucide-react";

const API_BASE = "/api";

async function fetchWithAuth(url: string) {
  const token = localStorage.getItem("token");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ type: "all", startDate: "", endDate: "", category: "", riskLevel: "" });
  const [search, setSearch] = useState({ q: "", ...filters });

  const { data, isLoading } = useQuery({
    queryKey: ["search", search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search.q) params.set("q", search.q);
      if (search.type && search.type !== "all") params.set("type", search.type);
      if (search.startDate) params.set("startDate", search.startDate);
      if (search.endDate) params.set("endDate", search.endDate);
      if (search.category) params.set("category", search.category);
      if (search.riskLevel) params.set("riskLevel", search.riskLevel);
      return fetchWithAuth(`${API_BASE}/search?${params}`);
    },
    enabled: true,
  });

  const handleSearch = () => setSearch({ q: query, ...filters });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Search & Filter</h1>
        <p className="text-slate-400 mt-1">Search across all business data, reports, and simulations</p>
      </div>

      {/* Search Bar */}
      <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
        <div className="flex gap-3 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="Search records, reports, simulations..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <button onClick={handleSearch} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors">
            Search
          </button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <select value={filters.type} onChange={e => setFilters({ ...filters, type: e.target.value })}
            className="px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="all">All Types</option>
            <option value="records">Records</option>
            <option value="reports">Reports</option>
            <option value="simulations">Simulations</option>
          </select>
          <input type="date" value={filters.startDate} onChange={e => setFilters({ ...filters, startDate: e.target.value })}
            className="px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Start Date"
          />
          <input type="date" value={filters.endDate} onChange={e => setFilters({ ...filters, endDate: e.target.value })}
            className="px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input value={filters.category} onChange={e => setFilters({ ...filters, category: e.target.value })}
            placeholder="Category" className="px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select value={filters.riskLevel} onChange={e => setFilters({ ...filters, riskLevel: e.target.value })}
            className="px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Risk Levels</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>

      {/* Results Summary */}
      {data && (
        <div className="flex gap-4 text-sm text-slate-400">
          <span className="flex items-center gap-1"><Database className="w-4 h-4" /> {data.records?.length || 0} records</span>
          <span className="flex items-center gap-1"><FileText className="w-4 h-4" /> {data.reports?.length || 0} reports</span>
          <span className="flex items-center gap-1"><GitBranch className="w-4 h-4" /> {data.simulations?.length || 0} simulations</span>
          <span className="font-medium text-white">{data.total} total results</span>
        </div>
      )}

      {isLoading && (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" />
        </div>
      )}

      {/* Business Records */}
      {data?.records && data.records.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-700 flex items-center gap-2">
            <Database className="w-4 h-4 text-blue-400" />
            <h3 className="text-base font-semibold text-white">Business Records ({data.records.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/50">
                <tr>
                  {["Date", "Location", "Shop", "Category", "Sales", "Revenue", "Profit"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {data.records.slice(0, 20).map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-700/50">
                    <td className="px-4 py-2.5 text-slate-300">{r.date}</td>
                    <td className="px-4 py-2.5 text-slate-400">{r.locationName || "—"}</td>
                    <td className="px-4 py-2.5 text-slate-400">{r.shopName || "—"}</td>
                    <td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-slate-700 rounded text-xs capitalize">{r.category}</span></td>
                    <td className="px-4 py-2.5 text-blue-400">₹{Number(r.sales).toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-green-400">₹{Number(r.revenue).toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-yellow-400">₹{Number(r.profit).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reports */}
      {data?.reports && data.reports.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-700 flex items-center gap-2">
            <FileText className="w-4 h-4 text-green-400" />
            <h3 className="text-base font-semibold text-white">Reports ({data.reports.length})</h3>
          </div>
          <div className="divide-y divide-slate-700">
            {data.reports.map((r: any) => (
              <div key={r.id} className="px-4 py-3 hover:bg-slate-700/50 flex items-center justify-between">
                <div>
                  <p className="text-white font-medium text-sm">{r.title}</p>
                  <p className="text-slate-400 text-xs mt-0.5">Type: {r.type} • By: {r.generatedByName} • {new Date(r.createdAt).toLocaleDateString()}</p>
                </div>
                <span className="text-xs px-2 py-1 bg-slate-700 rounded capitalize text-slate-300">{r.type}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Simulations */}
      {data?.simulations && data.simulations.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-700 flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-purple-400" />
            <h3 className="text-base font-semibold text-white">Simulations ({data.simulations.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/50">
                <tr>
                  {["Date", "Proj. Sales", "Proj. Revenue", "Proj. Profit", "Risk", "Recommendation"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {data.simulations.slice(0, 10).map((s: any) => (
                  <tr key={s.id} className="hover:bg-slate-700/50">
                    <td className="px-4 py-2.5 text-slate-300">{new Date(s.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-2.5 text-blue-400">₹{Number(s.projectedSales).toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-green-400">₹{Number(s.projectedRevenue).toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-yellow-400">₹{Number(s.projectedProfit).toLocaleString()}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs capitalize ${s.riskLevel === "high" ? "bg-red-500/20 text-red-400" : s.riskLevel === "medium" ? "bg-yellow-500/20 text-yellow-400" : "bg-green-500/20 text-green-400"}`}>
                        {s.riskLevel}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-400 text-xs max-w-xs truncate">{s.aiRecommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && data.total === 0 && (
        <div className="text-center py-12 text-slate-400">
          <Search className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>No results found. Try adjusting your search or filters.</p>
        </div>
      )}
    </div>
  );
}
