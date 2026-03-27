import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Settings, Building2, Save, User } from "lucide-react";
import { useAuth } from "@/lib/auth";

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

export default function SettingsPage() {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: user?.name || "", email: user?.email || "" });

  const enterpriseQuery = useQuery({
    queryKey: ["enterprise"],
    queryFn: () => fetchWithAuth(`${API_BASE}/enterprise`),
  });

  const [enterpriseForm, setEnterpriseForm] = useState<any>(null);

  if (enterpriseQuery.data && !enterpriseForm) {
    setEnterpriseForm({
      name: enterpriseQuery.data.name,
      industryType: enterpriseQuery.data.industryType,
      businessSize: enterpriseQuery.data.businessSize,
    });
  }

  const updateEnterpriseMutation = useMutation({
    mutationFn: (data: any) => fetchWithAuth(`${API_BASE}/enterprise`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 3000); },
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: any) => fetchWithAuth(`${API_BASE}/users/${user?.id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 3000); },
  });

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 mt-1">Manage your profile and enterprise configuration</p>
      </div>

      {saved && <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-green-400 text-sm">✓ Changes saved successfully</div>}

      {/* Profile */}
      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <h3 className="text-base font-semibold text-white mb-5 flex items-center gap-2">
          <User className="w-5 h-5 text-blue-400" /> Profile Settings
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Full Name</label>
            <input value={profileForm.name} onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Email</label>
            <input value={profileForm.email} onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Role</label>
            <input value={user?.role || ""} disabled
              className="w-full px-3 py-2 bg-slate-900/50 border border-slate-700 rounded-lg text-slate-500 text-sm capitalize"
            />
          </div>
        </div>
        <button
          onClick={() => updateProfileMutation.mutate(profileForm)}
          disabled={updateProfileMutation.isPending}
          className="mt-4 flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold transition-colors"
        >
          <Save className="w-4 h-4" /> {updateProfileMutation.isPending ? "Saving..." : "Save Profile"}
        </button>
      </div>

      {/* Enterprise Settings */}
      {enterpriseForm && (
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <h3 className="text-base font-semibold text-white mb-5 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-purple-400" /> Enterprise Settings
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Enterprise Name</label>
              <input value={enterpriseForm.name} onChange={e => setEnterpriseForm({ ...enterpriseForm, name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Industry Type</label>
              <input value={enterpriseForm.industryType} onChange={e => setEnterpriseForm({ ...enterpriseForm, industryType: e.target.value })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Business Size</label>
              <select value={enterpriseForm.businessSize} onChange={e => setEnterpriseForm({ ...enterpriseForm, businessSize: e.target.value })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {["Startup", "Small", "Medium", "Large", "Enterprise"].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <button
            onClick={() => updateEnterpriseMutation.mutate(enterpriseForm)}
            disabled={updateEnterpriseMutation.isPending}
            className="mt-4 flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold transition-colors"
          >
            <Save className="w-4 h-4" /> {updateEnterpriseMutation.isPending ? "Saving..." : "Save Enterprise"}
          </button>
        </div>
      )}
    </div>
  );
}
