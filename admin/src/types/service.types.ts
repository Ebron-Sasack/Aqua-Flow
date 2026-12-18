export interface ServiceBooking {
  id: string;
  bookingNumber: string;
  customerName: string;
  productName: string;
  serviceType: string;
  scheduledAt: string;
  status: "pending" | "confirmed" | "assigned" | "completed" | "cancelled";
}
