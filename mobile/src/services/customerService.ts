import { httpsCallable } from "firebase/functions";
import { functions } from "@/config/firebase";

export interface ShippingAddress {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
}
export interface OrderPayload {
  items: { productId: string; quantity: number }[];
  shippingAddress: ShippingAddress;
  paymentMethod: "cod";
}
export async function createCustomerOrder(payload: OrderPayload) {
  const callable = httpsCallable<OrderPayload, { success: boolean; orderId: string; message?: string }>(
    functions, "createCustomerOrder"
  );
  return (await callable(payload)).data;
}
export async function getMyOrders() {
  const callable = httpsCallable<void, { success: boolean; orders: any[] }>(functions, "getMyOrders");
  return (await callable()).data.orders;
}
export interface ServiceBooking {
  id: string;
  bookingNumber: string;
  serviceType: string;
  preferredDate: string;
  address: string;
  notes?: string;
  status: "pending" | "confirmed" | "assigned" | "completed" | "cancelled";
  assignedTo?: string;
  createdAt?: unknown;
}

export async function createServiceRequest(payload: {
  serviceType: string; preferredDate: string; address: string; notes: string;
}) {
  const callable = httpsCallable<typeof payload, { success: boolean; requestId: string; bookingNumber: string; message?: string }>(
    functions, "createServiceRequest"
  );
  return (await callable(payload)).data;
}

export async function getMyServiceBookings() {
  const callable = httpsCallable<void, { success: boolean; bookings: ServiceBooking[] }>(
    functions, "getMyServiceBookings"
  );
  return (await callable()).data.bookings ?? [];
}

export async function cancelMyOrder(orderId: string, reason = "Cancelled by customer") {
  const callable = httpsCallable<{orderId: string; reason: string}, {success: boolean}>(functions, "cancelMyOrder");
  return (await callable({orderId, reason})).data;
}
