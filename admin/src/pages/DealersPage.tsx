import {useEffect,useMemo,useState} from "react";
import {collection,onSnapshot,orderBy,query} from "firebase/firestore";
import {Building2,CheckCircle2,Clock3,XCircle} from "lucide-react";
import {db} from "../config/firebase";
import {reviewDealer,type DealerApplication} from "../services/dealerService";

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
  const [filter,setFilter]=useState<"all"|"pending"|"approved"|"rejected">("all");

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

  async function decide(item:DealerApplication,decision:"approved"|"rejected") {
    const action=decision==="approved"?"approve":"reject";
    const confirmed=window.confirm(
      decision==="rejected"&&item.status==="approved"
        ? `Reject ${item.businessName}'s approved dealer application? Their dealer access will be revoked.`
        : `Are you sure you want to ${action} ${item.businessName}'s dealer application?`
    );
    if(!confirmed)return;
    try {
      setBusy(item.id);
      setError("");
      await reviewDealer(item.id,decision);
    } catch(reason) {
      setError(reason instanceof Error?reason.message:"Unable to update dealer application.");
    } finally {
      setBusy("");
    }
  }

  const pending=applications.filter(item=>item.status==="pending");
  const approved=applications.filter(item=>item.status==="approved");
  const rejected=applications.filter(item=>item.status==="rejected");
  const visible=useMemo(
    ()=>applications.filter(item=>filter==="all"||item.status===filter),
    [applications,filter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-700">Aqua Flow / Partners</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Dealer management</h1>
          <p className="mt-1 text-sm text-slate-500">Review dealer applications and manage approved dealer access.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500"/>Live updates
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {label:"Pending applications",value:pending.length,icon:Clock3,tone:"bg-amber-50 text-amber-700"},
          {label:"Approved dealers",value:approved.length,icon:CheckCircle2,tone:"bg-emerald-50 text-emerald-700"},
          {label:"Rejected applications",value:rejected.length,icon:XCircle,tone:"bg-rose-50 text-rose-700"},
        ].map(card=>(
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{card.label}</p>
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${card.tone}`}><card.icon size={19}/></span>
            </div>
            <p className="mt-3 text-3xl font-black text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      {error&&<div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-slate-900">Dealer applications</h2>
            <p className="text-sm text-slate-500">Only users who submitted a dealer application appear here.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["all","pending","approved","rejected"] as const).map(value=>(
              <button key={value} onClick={()=>setFilter(value)}
                className={`rounded-full px-3.5 py-2 text-xs font-bold capitalize ${filter===value?"bg-slate-900 text-white":"bg-white text-slate-600 ring-1 ring-slate-200"}`}>
                {value}
              </button>
            ))}
          </div>
        </div>

        {loading?(
          <div className="rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">Loading dealer applications…</div>
        ):visible.length===0?(
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Building2 className="mx-auto text-slate-300" size={30}/>
            <p className="mt-3 text-sm font-semibold text-slate-700">No dealer applications found</p>
            <p className="mt-1 text-xs text-slate-500">New applications will appear here automatically.</p>
          </div>
        ):(
          <div className="grid gap-4 xl:grid-cols-2">
            {visible.map(item=>(
              <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-700"><Building2 size={20}/></span>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-black text-slate-900">{item.businessName}</p>
                      <p className="mt-0.5 text-xs text-slate-500">Submitted {dateLabel(item.createdAt)}</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${item.status==="pending"?"bg-amber-50 text-amber-700":item.status==="approved"?"bg-emerald-50 text-emerald-700":"bg-rose-50 text-rose-700"}`}>{item.status}</span>
                </div>
                <div className="mt-5 grid gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 sm:grid-cols-2">
                  <p className="truncate">✉ {item.email}</p>
                  <p>☎ {item.phone}</p>
                  <p className="sm:col-span-2">⌖ {item.businessAddress}</p>
                </div>
                {item.status==="pending"&&(
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    <button onClick={()=>void decide(item,"approved")} disabled={!!busy}
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                      {busy===item.id?"Saving…":"Approve dealer"}
                    </button>
                    <button onClick={()=>void decide(item,"rejected")} disabled={!!busy}
                      className="rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
                      Reject application
                    </button>
                  </div>
                )}
                {item.status==="approved"&&(
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <button onClick={()=>void decide(item,"rejected")} disabled={!!busy}
                      className="rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50">
                      {busy===item.id?"Updating…":"Reject approved dealer"}
                    </button>
                  </div>
                )}
                {item.status==="rejected"&&<p className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-400">This application is rejected and retained in history.</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
