import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarIcon, Plus, Trash2, Edit2, X } from "lucide-react";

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

const EVENT_COLORS: Record<string, string> = {
  audit: "bg-red-500/20 border-red-500/50 text-red-300",
  payment: "bg-yellow-500/20 border-yellow-500/50 text-yellow-300",
  review: "bg-blue-500/20 border-blue-500/50 text-blue-300",
  meeting: "bg-purple-500/20 border-purple-500/50 text-purple-300",
  other: "bg-slate-500/20 border-slate-500/50 text-slate-300",
};

const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-red-500/20 text-red-400",
  medium: "bg-yellow-500/20 text-yellow-400",
  low: "bg-green-500/20 text-green-400",
};

function EventModal({ event, onClose, onSave }: { event?: any; onClose: () => void; onSave: (data: any) => void }) {
  const [form, setForm] = useState({
    title: event?.title || "",
    type: event?.type || "meeting",
    description: event?.description || "",
    date: event?.date || new Date().toISOString().substring(0, 10),
    priority: event?.priority || "medium",
  });

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <h3 className="text-lg font-semibold text-white">{event ? "Edit Event" : "New Event"}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Title</label>
            <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Type</label>
              <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {["audit", "payment", "review", "meeting", "other"].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Priority</label>
              <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {["low", "medium", "high"].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Date</label>
            <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Description (optional)</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
        </div>
        <div className="flex gap-3 p-5 border-t border-slate-700">
          <button onClick={onClose} className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors">Cancel</button>
          <button onClick={() => { onSave(form); onClose(); }} className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors">
            {event ? "Update" : "Create"} Event
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CalendarPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ open: boolean; event?: any }>({ open: false });
  const [currentDate, setCurrentDate] = useState(new Date());

  const { data: events = [] } = useQuery({
    queryKey: ["calendar-events"],
    queryFn: () => fetchWithAuth(`${API_BASE}/calendar/events`),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => fetchWithAuth(`${API_BASE}/calendar/events`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["calendar-events"] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: any) => fetchWithAuth(`${API_BASE}/calendar/events/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["calendar-events"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => fetchWithAuth(`${API_BASE}/calendar/events/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["calendar-events"] }),
  });

  // Calendar grid
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = currentDate.toLocaleString("default", { month: "long", year: "numeric" });

  const eventsByDate = events.reduce((acc: Record<string, any[]>, evt: any) => {
    const dateKey = evt.date.substring(0, 10);
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(evt);
    return acc;
  }, {});

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const upcomingEvents = events
    .filter((e: any) => new Date(e.date) >= new Date())
    .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Business Calendar</h1>
          <p className="text-slate-400 mt-1">Track audits, payments, reviews, and meetings</p>
        </div>
        <button onClick={() => setModal({ open: true })} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors">
          <Plus className="w-4 h-4" /> Add Event
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-2 bg-slate-800 rounded-xl p-5 border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors">◀</button>
            <h3 className="text-base font-semibold text-white">{monthName}</h3>
            <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors">▶</button>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {dayNames.map(d => (
              <div key={d} className="text-center text-xs font-medium text-slate-500 py-2">{d}</div>
            ))}
            {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const dayEvents = eventsByDate[dateKey] || [];
              const isToday = new Date().toISOString().substring(0, 10) === dateKey;

              return (
                <div key={day} className={`min-h-[64px] rounded-lg p-1.5 border text-xs ${isToday ? "border-blue-500 bg-blue-500/10" : "border-slate-700 hover:border-slate-600"} cursor-pointer`}
                  onClick={() => setModal({ open: true })}>
                  <div className={`font-medium mb-1 ${isToday ? "text-blue-400" : "text-slate-300"}`}>{day}</div>
                  {dayEvents.slice(0, 2).map((evt: any) => (
                    <div key={evt.id} className={`text-[10px] px-1 py-0.5 rounded mb-0.5 truncate border ${EVENT_COLORS[evt.type] || EVENT_COLORS.other}`}>
                      {evt.title}
                    </div>
                  ))}
                  {dayEvents.length > 2 && <div className="text-[10px] text-slate-500">+{dayEvents.length - 2} more</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h3 className="text-base font-semibold text-white mb-4">Upcoming Events</h3>
          <div className="space-y-3">
            {upcomingEvents.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-8">No upcoming events</p>
            ) : upcomingEvents.map((evt: any) => (
              <div key={evt.id} className={`p-3 rounded-lg border ${EVENT_COLORS[evt.type] || EVENT_COLORS.other}`}>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{evt.title}</p>
                    <p className="text-xs opacity-70 mt-0.5">{evt.date} • <span className="capitalize">{evt.type}</span></p>
                    {evt.description && <p className="text-xs opacity-60 mt-1 line-clamp-2">{evt.description}</p>}
                  </div>
                  <div className="flex gap-1 ml-2">
                    <button onClick={() => setModal({ open: true, event: evt })} className="p-1 hover:bg-white/10 rounded">
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button onClick={() => deleteMutation.mutate(evt.id)} className="p-1 hover:bg-white/10 rounded">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium mt-1.5 inline-block capitalize ${PRIORITY_COLORS[evt.priority]}`}>
                  {evt.priority} priority
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {modal.open && (
        <EventModal
          event={modal.event}
          onClose={() => setModal({ open: false })}
          onSave={(data) => {
            if (modal.event) {
              updateMutation.mutate({ id: modal.event.id, ...data });
            } else {
              createMutation.mutate(data);
            }
          }}
        />
      )}
    </div>
  );
}
