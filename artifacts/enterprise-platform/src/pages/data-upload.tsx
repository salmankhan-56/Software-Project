import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Upload, FileText, CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";

const API_BASE = "/api";

async function fetchWithAuth(url: string, options?: RequestInit) {
  const token = localStorage.getItem("token");
  const res = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options?.headers || {}) },
  });
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

export default function DataUpload() {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [uploadType, setUploadType] = useState("combined");
  const fileRef = useRef<HTMLInputElement>(null);

  const historyQuery = useQuery({
    queryKey: ["upload-history"],
    queryFn: () => fetchWithAuth(`${API_BASE}/upload/history`),
  });

  const handleUpload = async (file: File) => {
    setUploading(true);
    setResult(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("type", uploadType);

    try {
      const res = await fetchWithAuth(`${API_BASE}/upload`, { method: "POST", body: fd });
      setResult({ success: true, ...res });
      historyQuery.refetch();
    } catch {
      setResult({ success: false, error: "Upload failed. Please check your file format." });
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  const csvTemplate = "date,sales,cost,revenue,profit,demand,marketingBudget,productionCapacity,resourceAllocation,category\n2025-01-01,50000,30000,60000,20000,400,5000,600,2000,electronics\n2025-01-02,55000,33000,66000,22000,440,5500,660,2200,apparel";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Data Upload</h1>
        <p className="text-slate-400 mt-1">Import business data via CSV or Excel files</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Upload Type */}
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <label className="block text-sm font-medium text-slate-300 mb-3">Data Type</label>
            <div className="flex gap-3">
              {[["combined", "Combined (Sales + Cost)"], ["sales", "Sales Only"], ["costs", "Costs Only"]].map(([val, label]) => (
                <button key={val}
                  onClick={() => setUploadType(val)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${uploadType === val ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Drop Zone */}
          <div
            className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${dragOver ? "border-blue-500 bg-blue-500/10" : "border-slate-600 hover:border-slate-500 hover:bg-slate-800/50"}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
          >
            <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = ""; }}
            />
            {uploading ? (
              <div className="flex flex-col items-center gap-3">
                <div className="animate-spin h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full" />
                <p className="text-slate-400">Uploading and processing...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="p-4 bg-slate-700 rounded-full"><Upload className="w-8 h-8 text-slate-400" /></div>
                <div>
                  <p className="text-white font-medium">Drop your file here or click to browse</p>
                  <p className="text-slate-400 text-sm mt-1">Supports CSV (.csv) and Excel (.xlsx, .xls) — max 10MB</p>
                </div>
              </div>
            )}
          </div>

          {/* Upload Result */}
          {result && (
            <div className={`rounded-xl p-5 border ${result.success ? "bg-green-500/10 border-green-500/30" : "bg-red-500/10 border-red-500/30"}`}>
              <div className="flex items-start gap-3">
                {result.success ? <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" /> : <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />}
                <div className="flex-1">
                  <p className={`font-semibold ${result.success ? "text-green-400" : "text-red-400"}`}>
                    {result.success ? `Successfully imported ${result.recordsInserted} records` : result.error}
                  </p>
                  {result.errors && result.errors.length > 0 && (
                    <div className="mt-2">
                      <p className="text-yellow-400 text-sm font-medium">Warnings ({result.errors.length}):</p>
                      <ul className="text-xs text-slate-400 mt-1 space-y-0.5 list-disc list-inside">
                        {result.errors.slice(0, 5).map((e: string, i: number) => <li key={i}>{e}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* Preview Table */}
              {result.preview && result.preview.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-slate-300 mb-2">Preview (first {result.preview.length} rows):</p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-900/50">
                        <tr>{Object.keys(result.preview[0]).slice(0, 8).map(k => <th key={k} className="px-2 py-1.5 text-left text-slate-400">{k}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/50">
                        {result.preview.map((row: any, i: number) => (
                          <tr key={i}>{Object.values(row).slice(0, 8).map((v: any, j: number) => <td key={j} className="px-2 py-1.5 text-slate-300">{String(v).substring(0, 20)}</td>)}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* Template Download */}
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <h3 className="text-base font-semibold text-white mb-3">CSV Template</h3>
            <p className="text-sm text-slate-400 mb-4">Download a sample CSV file to get started with the correct format.</p>
            <pre className="bg-slate-900 rounded-lg p-3 text-xs text-slate-400 overflow-x-auto mb-4 leading-relaxed">
              {csvTemplate.split("\n")[0]}
            </pre>
            <button
              onClick={() => {
                const blob = new Blob([csvTemplate], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a"); a.href = url; a.download = "template.csv"; a.click();
              }}
              className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" /> Download Template
            </button>
          </div>

          {/* Upload History */}
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <h3 className="text-base font-semibold text-white mb-3">Upload History</h3>
            {historyQuery.isLoading ? (
              <div className="flex justify-center py-4"><div className="animate-spin h-6 w-6 border-4 border-blue-500 border-t-transparent rounded-full" /></div>
            ) : historyQuery.data?.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-4">No uploads yet</p>
            ) : (
              <div className="space-y-2">
                {historyQuery.data?.slice(0, 8).map((h: any) => (
                  <div key={h.id} className="flex items-center gap-3 p-2 bg-slate-900/50 rounded-lg">
                    {h.status === "success" ? <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" /> : <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-white truncate">{h.filename}</p>
                      <p className="text-xs text-slate-500">{h.recordsInserted} records • {new Date(h.uploadedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
