import { httpsCallable } from "firebase/functions";
import { functions } from "../config/firebase";

const updateBooking = httpsCallable<
  { bookingId: string; status: "confirmed" | "assigned" | "completed" | "cancelled"; assignedTo?: string },
  { success: boolean; message?: string }
>(functions, "updateServiceBooking");

export async function updateServiceBooking(
  bookingId: string,
  status: "confirmed" | "assigned" | "completed" | "cancelled",
  assignedTo?: string
) {
  return (await updateBooking({ bookingId, status, assignedTo })).data;
}
