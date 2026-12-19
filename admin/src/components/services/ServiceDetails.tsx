import type { ServiceBooking } from "../../types/service.types";
import { StatusBadge } from "../common/StatusBadge";
import { formatDate } from "../../utils/formatDate";

export function ServiceDetails({ booking }: { booking: ServiceBooking }) {
  return <div className="space-y-3 text-sm">
    <div className="flex justify-between"><span className="text-slate-500">Booking</span><strong>{booking.bookingNumber}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Customer</span><strong>{booking.customerName}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Address</span><strong>{booking.address}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Service</span><strong>{booking.serviceType}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Preferred date</span><strong>{formatDate(booking.preferredDate)}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Status</span><StatusBadge status={booking.status} /></div>
  </div>;
}
