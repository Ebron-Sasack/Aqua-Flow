import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { CalendarDays, CheckCircle2, Clock3, Wrench } from "lucide-react";
import { db } from "../config/firebase";
import { updateServiceBooking } from "../services/serviceBookingService";
import type { ServiceBooking, ServiceBookingStatus } from "../types/service.types";

const statusStyles: Record<ServiceBookingStatus, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-sky-50 text-sky-700",
  assigned: "bg-violet-50 text-violet-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-rose-50 text-rose-700",
};

export function ServicesPage() {
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [assignees, setAssignees] = useState<Record<string, string>>({});

  useEffect(() => onSnapshot(
    query(collection(db, "serviceBookings"), orderBy("createdAt", "desc")),
    (snapshot) => {
      setBookings(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as ServiceBooking)));
      setLoading(false);
    },
    (reason) => { setError(reason.message || "Unable to load service bookings."); setLoading(false); }
  ), []);

  const counts = useMemo(() => ({
    pending: bookings.filter((item) => item.status === "pending").length,
    active: bookings.filter((item) => ["confirmed", "assigned"].includes(item.status)).length,
    completed: bookings.filter((item) => item.status === "completed").length,
  }), [bookings]);

  async function changeStatus(item: ServiceBooking, status: "confirmed" | "assigned" | "completed" | "cancelled") {
    try {
      setBusyId(item.id);
      setError("");
      await updateServiceBooking(item.id, status, assignees[item.id] || "");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update service booking.");
    } finally {
      setBusyId("");
    }
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-700">Aqua Flow / Operations</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900">Service desk</h1>
        <p className="mt-1 text-sm text-slate-500">Review customer requests, schedule visits and track service completion.</p>
      </div>
      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500"/>Live updates</span>
    </div>
    <div className="grid gap-4 sm:grid-cols-3">
      {[
        { label: "Awaiting review", value: counts.pending, icon: Clock3, tone: "bg-amber-50 text-amber-700" },
        { label: "In progress", value: counts.active, icon: Wrench, tone: "bg-sky-50 text-sky-700" },
        { label: "Completed", value: counts.completed, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
      ].map((card) => <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between"><p className="text-sm text-slate-500">{card.label}</p><span className={`grid h-10 w-10 place-items-center rounded-xl ${card.tone}`}><card.icon size={19}/></span></div>
        <p className="mt-3 text-3xl font-black text-slate-900">{card.value}</p>
      </div>)}
    </div>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-bold text-slate-900">Service requests</h2><p className="mt-1 text-xs text-slate-500">{bookings.length} total bookings</p></div><CalendarDays className="text-cyan-700" size={20}/></div>
      {loading ? <p className="p-12 text-center text-sm text-slate-500">Loading service requests…</p> : bookings.length === 0 ? <div className="p-12 text-center"><Wrench className="mx-auto text-slate-300" size={32}/><p className="mt-3 font-semibold text-slate-800">No service bookings yet</p><p className="mt-1 text-sm text-slate-500">New customer requests will appear here automatically.</p></div> :
        <div className="divide-y divide-slate-100">{bookings.map((item) => <article key={item.id} className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="font-bold text-slate-900">{item.bookingNumber}</p><p className="mt-1 text-sm text-slate-600">{item.customerName} · {item.customerEmail || "No email"}</p><p className="mt-1 text-sm font-medium text-cyan-800">{item.serviceType} · Preferred: {item.preferredDate}</p></div>
            <span className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${statusStyles[item.status] || statusStyles.pending}`}>{item.status}</span>
          </div>
          <div className="grid gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 sm:grid-cols-2"><p><strong className="text-slate-800">Address:</strong> {item.address}</p><p><strong className="text-slate-800">Notes:</strong> {item.notes || "—"}</p></div>
          <div className="flex flex-wrap items-center gap-2">
            {item.status === "pending" && <button disabled={busyId === item.id} onClick={() => void changeStatus(item, "confirmed")} className="rounded-lg bg-cyan-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Confirm booking</button>}
            {item.status === "confirmed" && <>
              <input value={assignees[item.id] || ""} onChange={(event) => setAssignees((prev) => ({ ...prev, [item.id]: event.target.value }))} placeholder="Technician / assignee name" className="min-w-52 rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-600"/>
              <button disabled={busyId === item.id || !(assignees[item.id] || "").trim()} onClick={() => void changeStatus(item, "assigned")} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Assign technician</button>
            </>}
            {item.status === "assigned" && <button disabled={busyId === item.id} onClick={() => void changeStatus(item, "completed")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Mark completed</button>}
            {["pending", "confirmed", "assigned"].includes(item.status) && <button disabled={busyId === item.id} onClick={() => void changeStatus(item, "cancelled")} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-50">Cancel</button>}
            {busyId === item.id && <span className="text-xs text-slate-400">Updating…</span>}
          </div>
        </article>)}</div>}
    </section>
  </div>;
}
