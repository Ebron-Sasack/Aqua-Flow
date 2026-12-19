import {httpsCallable} from "firebase/functions";
import {functions} from "../config/firebase";

export interface DealerApplication {
  id: string;
  userId: string;
  email: string;
  businessName: string;
  businessAddress: string;
  phone: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: unknown;
}
export interface ManagedAccount {
  id: string;
  displayName?: string;
  email?: string;
  phone?: string;
  role: "customer" | "dealer" | "admin";
  status: "active" | "inactive";
  businessName?: string;
  businessAddress?: string;
}
const listApplications = httpsCallable<void, {success: boolean; applications: DealerApplication[]}>(functions, "getDealerApplications");
const reviewApplication = httpsCallable<{applicationId: string; decision: "approved" | "rejected"}, {success: boolean}>(functions, "reviewDealerApplication");
const changeRole = httpsCallable<{userId:string;role:"customer"|"dealer"}, {success:boolean;message:string}>(functions,"setAccountRole");
export async function getDealers() { return (await listApplications()).data.applications ?? []; }
export async function reviewDealer(applicationId: string, decision: "approved" | "rejected") { await reviewApplication({applicationId, decision}); }
export async function setAccountRole(userId:string,role:"customer"|"dealer") { return (await changeRole({userId,role})).data; }
