import type { Customer } from "../../types/customer.types";
import { DataTable, type Column } from "../common/DataTable";
import { StatusBadge } from "../common/StatusBadge";
import { formatDate } from "../../utils/formatDate";

const columns: Column<Customer>[] = [
  { key: "name", header: "Customer", render: (row) => <span className="font-semibold">{row.displayName}</span> },
  { key: "email", header: "Email", render: (row) => row.email },
  { key: "phone", header: "Phone", render: (row) => row.phone || "—" },
  { key: "created", header: "Joined", render: (row) => formatDate(row.createdAt) },
  { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
];

export function CustomerTable({ customers = [] }: { customers?: Customer[] }) {
  return <DataTable columns={columns} rows={customers} emptyTitle="No customers found" emptyDescription="Customer profiles will appear here after customer backend integration." />;
}
