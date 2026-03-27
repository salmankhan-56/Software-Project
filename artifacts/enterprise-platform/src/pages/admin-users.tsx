import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Users, Trash2, Shield, UserCheck, Crown, BarChart2 } from "lucide-react";
import { useAuth } from "@/lib/auth";

const API_BASE = "/api";

async function fetchWithAuth(url: string, options?: RequestInit) {
  const token = localStorage.getItem("token");
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options?.headers || {}) },
  });
  if (!res.ok) throw new Error("Unauthorized or failed");
  return res.json();
}

const ROLE_ICONS: Record<string, any> = { admin: Shield, owner: Crown, analyst: BarChart2 };
const ROLE_COLORS: Record<string, string> = {
  admin: "bg-red-500/20 text-red-400",
  owner: "bg-yellow-500/20 text-yellow-400",
  analyst: "bg-blue-500/20 text-blue-400",
};

export default function AdminUsers() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [seedLoading, setSeedLoading] = useState(false);
  const [seedMsg, setSeedMsg] = useState("");

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => fetchWithAuth(`${API_BASE}/users`),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => fetchWithAuth(`${API_BASE}/users/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const handleSeed = async () => {
    setSeedLoading(true);
    setSeedMsg("");
    try {
      const res = await fetchWithAuth(`${API_BASE}/admin/seed`, { method: "POST" });
      setSeedMsg(res.message);
    } catch {
      setSeedMsg("Failed to seed data.");
    } finally {
      setSeedLoading(false);
    }
  };

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center h-60 text-slate-400">
        <div className="text-center"><Shield className="w-12 h-12 mx-auto mb-3 opacity-30" /><p>Admin access required</p></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">User Administration</h1>
          <p className="text-slate-400 mt-1">Manage platform users and roles</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleSeed} disabled={seedLoading} className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold transition-colors">
            {seedLoading ? "Seeding..." : "Seed Demo Data"}
          </button>
        </div>
      </div>

      {seedMsg && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-green-400 text-sm">{seedMsg}</div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {["admin", "owner", "analyst"].map(role => {
          const count = users.filter((u: any) => u.role === role).length;
          const Icon = ROLE_ICONS[role];
          return (
            <div key={role} className="bg-slate-800 rounded-xl p-5 border border-slate-700 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${ROLE_COLORS[role].split(" ").map(c => c.replace("text-", "bg-").replace("400", "500/20")).join(" ")}`}>
                <Icon className={`w-5 h-5 ${ROLE_COLORS[role].split(" ").find(c => c.startsWith("text-"))}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{count}</p>
                <p className="text-xs text-slate-400 capitalize">{role}s</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Users Table */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        <div className="p-4 border-b border-slate-700">
          <h3 className="text-base font-semibold text-white">All Users ({users.length})</h3>
        </div>
        {isLoading ? (
          <div className="flex justify-center p-12"><div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/50">
                <tr>
                  {["ID", "Name", "Email", "Role", "Created", "Actions"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {users.map((u: any) => {
                  const Icon = ROLE_ICONS[u.role] || UserCheck;
                  return (
                    <tr key={u.id} className="hover:bg-slate-700/50">
                      <td className="px-4 py-3 text-slate-500">#{u.id}</td>
                      <td className="px-4 py-3 text-white font-medium">{u.name}</td>
                      <td className="px-4 py-3 text-slate-400">{u.email}</td>
                      <td className="px-4 py-3">
                        <span className={`flex items-center gap-1.5 w-fit px-2 py-1 rounded-full text-xs font-medium capitalize ${ROLE_COLORS[u.role]}`}>
                          <Icon className="w-3 h-3" /> {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        {u.id !== user?.id && (
                          <button
                            onClick={() => { if (confirm(`Delete user ${u.name}?`)) deleteMutation.mutate(u.id); }}
                            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
