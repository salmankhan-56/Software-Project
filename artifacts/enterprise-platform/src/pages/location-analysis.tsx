import { useQuery } from "@tanstack/react-query";
import { MapPin, Trophy, TrendingUp, Star } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const API_BASE = "/api";

async function fetchWithAuth(url: string) {
  const token = localStorage.getItem("token");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

export default function LocationAnalysis() {
  const { data, isLoading } = useQuery({
    queryKey: ["location-ranking"],
    queryFn: () => fetchWithAuth(`${API_BASE}/locations/ranking`),
  });

  const rankBadgeColors = ["bg-yellow-500", "bg-gray-400", "bg-amber-600", "bg-slate-600"];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Location Ranking Analysis</h1>
        <p className="text-slate-400 mt-1">Rank locations by performance to identify best expansion opportunities</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" />
        </div>
      ) : (
        <>
          {/* Best Expansion Location */}
          {data?.bestExpansionLocation && (
            <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-xl p-6 border border-blue-500/30">
              <div className="flex items-center gap-3 mb-3">
                <Star className="w-6 h-6 text-yellow-400" />
                <h3 className="text-lg font-bold text-white">Recommended Expansion Location</h3>
              </div>
              <div className="flex flex-wrap gap-8">
                <div>
                  <p className="text-xs text-slate-400">Location</p>
                  <p className="text-xl font-bold text-blue-300">{data.bestExpansionLocation.name}</p>
                  <p className="text-sm text-slate-400">{data.bestExpansionLocation.city}, {data.bestExpansionLocation.region}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Total Revenue</p>
                  <p className="text-lg font-bold text-green-400">₹{Number(data.bestExpansionLocation.totalRevenue).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Total Profit</p>
                  <p className="text-lg font-bold text-yellow-400">₹{Number(data.bestExpansionLocation.totalProfit).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Growth Rate</p>
                  <p className="text-lg font-bold text-purple-400">+{Number(data.bestExpansionLocation.growthRate).toFixed(1)}%</p>
                </div>
              </div>
              <p className="text-sm text-slate-300 mt-3">{data.analysisNotes}</p>
            </div>
          )}

          {/* Sales by Location Chart */}
          {data?.rankings && (
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-base font-semibold text-white mb-4">Revenue by Location</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.rankings}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000000).toFixed(1)}M`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }}
                    formatter={(v: number) => [`₹${Number(v).toLocaleString()}`, ""]}
                  />
                  <Bar dataKey="totalRevenue" name="Revenue" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="totalProfit" name="Profit" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Rankings Table */}
          {data?.rankings && (
            <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
              <div className="p-4 border-b border-slate-700">
                <h3 className="text-base font-semibold text-white">Location Rankings</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-900/50">
                    <tr>
                      {["Rank", "Location", "City", "Total Sales", "Revenue", "Profit", "Avg Demand", "Growth", "Score", "Recommendation"].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-400 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {data.rankings.map((loc: any) => (
                      <tr key={loc.id} className="hover:bg-slate-700/50">
                        <td className="px-4 py-3">
                          <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white ${rankBadgeColors[loc.rank - 1] || "bg-slate-600"}`}>
                            {loc.rank}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-white">{loc.name}</td>
                        <td className="px-4 py-3 text-slate-400">{loc.city}</td>
                        <td className="px-4 py-3 text-blue-400">₹{Number(loc.totalSales).toLocaleString()}</td>
                        <td className="px-4 py-3 text-green-400">₹{Number(loc.totalRevenue).toLocaleString()}</td>
                        <td className="px-4 py-3 text-yellow-400">₹{Number(loc.totalProfit).toLocaleString()}</td>
                        <td className="px-4 py-3 text-slate-300">{Number(loc.avgDemand).toFixed(0)}</td>
                        <td className="px-4 py-3 text-purple-400">+{Number(loc.growthRate).toFixed(1)}%</td>
                        <td className="px-4 py-3 text-white font-medium">{Number(loc.score).toFixed(0)}</td>
                        <td className="px-4 py-3 text-slate-400 text-xs max-w-48">{loc.recommendation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
