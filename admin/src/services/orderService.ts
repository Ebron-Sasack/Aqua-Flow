import {httpsCallable} from "firebase/functions";
import {functions} from "../config/firebase";

export interface AdminOrder {
  id: string;
  userId: string;
  userEmail?: string;
  orderType: "customer" | "dealer";
  items: {productId: string; name: string; sku: string; quantity: number; unitPrice: number; lineTotal: number}[];
  total: number;
  status: "pending_payment" | "payment_review" | "confirmed" | "shipped" | "delivered" | "cancelled";
  paymentMethod: "cod" | "online";
  paymentStatus: string;
  refundStatus?: string;
  shippingAddress?: {fullName: string; phone: string; line1: string; line2?: string; city: string; state: string; postalCode: string};
  createdAt?: unknown;
}
const listOrders = httpsCallable<void, {success: boolean; orders: AdminOrder[]}>(functions, "getOrders");
const changeStatus = httpsCallable<{orderId: string; status: "shipped" | "delivered"}, {success: boolean}>(functions, "updateOrderStatus");
const refundOrder = httpsCallable<{orderId:string},{success:boolean;message:string}>(functions,"refundCancelledOrder");
export async function getOrders() { return (await listOrders()).data.orders ?? []; }
export async function updateOrderStatus(orderId: string, status: "shipped" | "delivered") { await changeStatus({orderId, status}); }

export async function refundCancelledOrder(orderId:string){return (await refundOrder({orderId})).data;}
