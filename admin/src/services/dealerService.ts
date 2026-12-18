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
const listApplications = httpsCallable<void, {success: boolean; applications: DealerApplication[]}>(functions, "getDealerApplications");
const reviewApplication = httpsCallable<{applicationId: string; decision: "approved" | "rejected"}, {success: boolean}>(functions, "reviewDealerApplication");
export async function getDealers() { return (await listApplications()).data.applications ?? []; }
export async function reviewDealer(applicationId: string, decision: "approved" | "rejected") { await reviewApplication({applicationId, decision}); }
