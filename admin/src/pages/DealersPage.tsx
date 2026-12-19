import {useEffect,useMemo,useState} from "react";
import {collection,onSnapshot,orderBy,query} from "firebase/firestore";
import {Building2,CheckCircle2,Clock3,ShieldAlert,X,XCircle} from "lucide-react";
import {db} from "../config/firebase";
import {reviewDealer,type DealerApplication} from "../services/dealerService";

type Decision = "approved" | "rejected";
type Confirmation = {item:DealerApplication;decision:Decision};

function dateLabel(value:unknown) {
  if (!value) return "Recently";
  const v=value as {seconds?:number;_seconds?:number};
  const d=typeof v.seconds==="number"?new Date(v.seconds*1000):typeof v._seconds==="number"?new Date(v._seconds*1000):new Date(String(value));
  return Number.isNaN(d.getTime())?"Recently":d.toLocaleDateString("en-IN",{dateStyle:"medium"});
}

export function DealersPage() {
  const [applications,setApplications]=useState<DealerApplication[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState("");
  const [confirmation,setConfirmation]=useState<Confirmation|null>(null);

  useEffect(()=>{
    const unsubscribe=onSnapshot(
      query(collection(db,"dealerApplications"),orderBy("createdAt","desc")),
      snapshot=>{
        setApplications(snapshot.docs.map(doc=>({id:doc.id,...doc.data()} as DealerApplication)));
        setLoading(false);
      },
      reason=>{setError(reason.message);setLoading(false);}
    );
    return unsubscribe;
  },[]);

  const pending=useMemo(()=>applications.filter(item=>item.status==="pending"),[applications]);
  const approved=useMemo(()=>applications.filter(item=>item.status==="approved"),[applications]);
  const rejectedCount=applications.filter(item=>item.status==="rejected").length;

  async function confirmDecision() {
    if(!confirmation)return;
    const {item,decision}=confirmation;
    try {
      setBusy(item.id);
      setError("");
      await reviewDealer(item.id,decision);
      setConfirmation(null);
    } catch(reason) {
      setError(reason instanceof Error?reason.message:"Unable to update dealer application.");
    } finally {
      setBusy("");
    }
  }

  function applicationCard(item:DealerApplication,kind:"pending"|"approved") {
    return (
      <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-700"><Building2 size={20}/></span>
            <div className="min-w-0">
              <p className="truncate text-lg font-black text-slate-900">{item.businessName}</p>
              <p className="mt-0.5 text-xs text-slate-500">{kind==="pending"?"Applied":"Approved"} {dateLabel(item.createdAt)}</p>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${kind==="pending"?"bg-amber-50 text-amber-700":"bg-emerald-50 text-emerald-700"}`}>{kind==="pending"?"Pending":"Active dealer"}</span>
        </div>
        <div className="mt-5 grid gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 sm:grid-cols-2">
          <p className="truncate">✉ {item.email}</p>
          <p>☎ {item.phone}</p>
          <p className="sm:col-span-2">⌖ {item.businessAddress}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {kind==="pending"?(
            <>
              <button onClick={()=>setConfirmation({item,decision:"approved"})} disabled={!!busy} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50">Approve application</button>
              <button onClick={()=>setConfirmation({item,decision:"rejected"})} disabled={!!busy} className="rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50">Reject application</button>
            </>
          ):(
            <button onClick={()=>setConfirmation({item,decision:"rejected"})} disabled={!!busy} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50">Revoke dealer approval</button>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-700">Aqua Flow / Partners</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Dealer management</h1>
          <p className="mt-1 text-sm text-slate-500">Review new applications and manage your approved dealer network.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500"/>Live updates</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {label:"Pending applications",value:pending.length,icon:Clock3,tone:"bg-amber-50 text-amber-700"},
          {label:"Approved dealers",value:approved.length,icon:CheckCircle2,tone:"bg-emerald-50 text-emerald-700"},
          {label:"Rejected applications",value:rejectedCount,icon:XCircle,tone:"bg-rose-50 text-rose-700"},
        ].map(card=>(
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><p className="text-sm text-slate-500">{card.label}</p><span className={`grid h-10 w-10 place-items-center rounded-xl ${card.tone}`}><card.icon size={19}/></span></div>
            <p className="mt-3 text-3xl font-black text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      {error&&<div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><div className="flex items-center gap-2"><h2 className="text-xl font-black text-slate-900">Pending applications</h2><span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">{pending.length}</span></div><p className="mt-1 text-sm text-slate-500">New dealer requests waiting for admin review.</p></div>
        </div>
        {loading?<div className="rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">Loading applications…</div>:pending.length===0?<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><Clock3 className="mx-auto text-slate-300" size={30}/><p className="mt-3 text-sm font-semibold text-slate-700">You're all caught up</p><p className="mt-1 text-xs text-slate-500">New dealer applications will appear here automatically.</p></div>:<div className="grid gap-4 xl:grid-cols-2">{pending.map(item=>applicationCard(item,"pending"))}</div>}
      </section>

      <section className="space-y-4 border-t border-slate-200 pt-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><div className="flex items-center gap-2"><h2 className="text-xl font-black text-slate-900">Approved dealers</h2><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">{approved.length}</span></div><p className="mt-1 text-sm text-slate-500">Your active dealer network. You can revoke approval when necessary.</p></div>
        </div>
        {loading?<div className="rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">Loading approved dealers…</div>:approved.length===0?<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><Building2 className="mx-auto text-slate-300" size={30}/><p className="mt-3 text-sm font-semibold text-slate-700">No approved dealers yet</p><p className="mt-1 text-xs text-slate-500">Approved applications will appear in this section.</p></div>:<div className="grid gap-4 xl:grid-cols-2">{approved.map(item=>applicationCard(item,"approved"))}</div>}
      </section>

      {rejectedCount>0&&<p className="text-xs text-slate-400">{rejectedCount} rejected application(s) are retained in application history.</p>}

      {confirmation&&(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)setConfirmation(null);}}>
          <div role="dialog" aria-modal="true" aria-labelledby="dealer-confirm-title" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className={`grid h-12 w-12 place-items-center rounded-2xl ${confirmation.decision==="approved"?"bg-emerald-50 text-emerald-600":"bg-rose-50 text-rose-600"}`}>
              {confirmation.decision==="approved"?<CheckCircle2 size={23}/>:<ShieldAlert size={23}/>}
            </div>
            <h3 id="dealer-confirm-title" className="mt-4 text-xl font-black text-slate-900">{confirmation.decision==="approved"?"Approve dealer application?":confirmation.item.status==="approved"?"Revoke dealer approval?":"Reject dealer application?"}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {confirmation.decision==="approved"
                ? <><strong>{confirmation.item.businessName}</strong> will be approved and gain dealer access with wholesale privileges.</>
                : confirmation.item.status==="approved"
                  ? <><strong>{confirmation.item.businessName}</strong> will lose dealer access and their account will return to customer status.</>
                  : <>The application from <strong>{confirmation.item.businessName}</strong> will be rejected. The applicant will not receive dealer access.</>}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button onClick={()=>setConfirmation(null)} disabled={!!busy} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
              <button onClick={()=>void confirmDecision()} disabled={!!busy} className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 ${confirmation.decision==="approved"?"bg-emerald-600 hover:bg-emerald-700":"bg-rose-600 hover:bg-rose-700"}`}>{busy?"Please wait…":confirmation.decision==="approved"?"Confirm approval":"Confirm rejection"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
