import {httpsCallable} from "firebase/functions";
import {functions} from "../config/firebase";
export interface DashboardSummary {
 totalOrders:number;customers:number;dealers:number;activeProducts:number;pendingDealerApplications:number;outOfStockProducts:number;
}
const summaryCall=httpsCallable<void,{success:boolean;summary:DashboardSummary}>(functions,"getDashboardSummary");
export async function getDashboardAnalytics(){return (await summaryCall()).data.summary;}
