import {FieldValue} from "firebase-admin/firestore";
import {onCall, HttpsError} from "firebase-functions/v2/https";
import {adminDb} from "../config/firebase";
import {requireRole} from "../middleware/auth";

const bookings = adminDb.collection("serviceBookings");
const users = adminDb.collection("users");
const serviceTypes = ["Regular maintenance", "Filter replacement", "Repair / issue", "Installation"];

function requiredText(value: unknown, label: string, max = 500): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    throw new HttpsError("invalid-argument", `${label} is required (maximum ${max} characters).`);
  }
  return value.trim();
}

export const createServiceRequest = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const data = request.data ?? {};
  const serviceType = requiredText(data.serviceType, "Service type", 60);
  if (!serviceTypes.includes(serviceType)) throw new HttpsError("invalid-argument", "Choose a valid service type.");
  const preferredDate = requiredText(data.preferredDate, "Preferred date", 10);
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(preferredDate) || Number.isNaN(Date.parse(`${preferredDate}T00:00:00`))) {
    throw new HttpsError("invalid-argument", "Enter the preferred date in YYYY-MM-DD format.");
  }
  if (preferredDate < new Date().toISOString().slice(0, 10)) throw new HttpsError("invalid-argument", "Preferred date cannot be in the past.");
  const address = requiredText(data.address, "Service address", 600);
  const notes = typeof data.notes === "string" ? data.notes.trim().slice(0, 1000) : "";
  const profile = await users.doc(user.uid).get();
  const customerName = String(profile.data()?.displayName ?? user.email.split("@")[0] ?? "Customer");
  const ref = bookings.doc();
  const bookingNumber = `AFS-${Date.now().toString().slice(-8)}`;
  await ref.set({
    bookingNumber, userId: user.uid, customerName, customerEmail: user.email,
    serviceType, preferredDate, address, notes, status: "pending",
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  const admins = await users.where("role", "==", "admin").where("status", "==", "active").get();
  const batch = adminDb.batch();
  for (const admin of admins.docs) {
    batch.set(adminDb.collection("notifications").doc(), {
      userId: admin.id, type: "service_booking", title: "New service booking",
      message: `${customerName} requested ${serviceType} for ${preferredDate}.`,
      relatedServiceBookingId: ref.id, isRead: false, createdAt: FieldValue.serverTimestamp(),
    });
  }
  if (!admins.empty) await batch.commit();
  return {success: true, requestId: ref.id, bookingId: ref.id, bookingNumber, message: `Service booking ${bookingNumber} submitted.`};
});

export const getMyServiceBookings = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const snapshot = await bookings.where("userId", "==", user.uid).orderBy("createdAt", "desc").limit(50).get();
  return {success: true, bookings: snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}))};
});

export const updateServiceBooking = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const bookingId = requiredText(request.data?.bookingId, "Booking ID", 128);
  const status = request.data?.status;
  const allowed = ["confirmed", "assigned", "completed", "cancelled"];
  if (!allowed.includes(status)) throw new HttpsError("invalid-argument", "Choose a valid service status.");
  const ref = bookings.doc(bookingId);
  const result = await adminDb.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists) throw new HttpsError("not-found", "Service booking not found.");
    const current = String(snapshot.data()?.status ?? "");
    const transitions: Record<string, string[]> = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["assigned", "cancelled"],
      assigned: ["completed", "cancelled"],
      completed: [],
      cancelled: [],
    };
    if (!transitions[current]?.includes(status)) throw new HttpsError("failed-precondition", `Cannot change a ${current} booking to ${status}.`);
    const update: Record<string, unknown> = {status, updatedAt: FieldValue.serverTimestamp()};
    if (status === "confirmed") update.confirmedAt = FieldValue.serverTimestamp();
    if (status === "assigned") {
      update.assignedTo = typeof request.data?.assignedTo === "string" ? request.data.assignedTo.trim().slice(0, 120) : "";
      update.assignedAt = FieldValue.serverTimestamp();
    }
    if (status === "completed") update.completedAt = FieldValue.serverTimestamp();
    if (status === "cancelled") update.cancelledAt = FieldValue.serverTimestamp();
    tx.update(ref, update);
    return {userId: String(snapshot.data()?.userId ?? ""), bookingNumber: String(snapshot.data()?.bookingNumber ?? bookingId), serviceType: String(snapshot.data()?.serviceType ?? "")};
  });
  if (result.userId) {
    await adminDb.collection("notifications").add({
      userId: result.userId, type: "service_update", title: "Service booking updated",
      message: `${result.bookingNumber}: your ${result.serviceType} booking is now ${status}.`,
      relatedServiceBookingId: bookingId, isRead: false, createdAt: FieldValue.serverTimestamp(),
    });
  }
  return {success: true, message: "Service booking updated."};
});
