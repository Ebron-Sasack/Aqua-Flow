import type { ServiceBooking } from "../../types/service.types";
import { DataTable, type Column } from "../common/DataTable";
import { StatusBadge } from "../common/StatusBadge";
import { formatDate } from "../../utils/formatDate";

const columns: Column<ServiceBooking>[] = [
  { key: "booking", header: "Booking", render: (row) => <span className="font-semibold">{row.bookingNumber}</span> },
  { key: "customer", header: "Customer", render: (row) => row.customerName },
  { key: "address", header: "Address", render: (row) => row.address },
  { key: "service", header: "Service type", render: (row) => row.serviceType },
  { key: "date", header: "Preferred date", render: (row) => formatDate(row.preferredDate) },
  { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
];

export function ServiceTable({ bookings = [] }: { bookings?: ServiceBooking[] }) {
  return <DataTable columns={columns} rows={bookings} emptyTitle="No service bookings" emptyDescription="Service bookings will appear here after service booking integration." />;
}
