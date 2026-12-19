export type ServiceBookingStatus = "pending" | "confirmed" | "assigned" | "completed" | "cancelled";

export interface ServiceBooking {
  id: string;
  bookingNumber: string;
  userId: string;
  customerName: string;
  customerEmail?: string;
  serviceType: string;
  preferredDate: string;
  address: string;
  notes?: string;
  status: ServiceBookingStatus;
  assignedTo?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
