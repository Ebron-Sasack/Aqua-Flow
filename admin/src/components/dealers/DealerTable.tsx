import type { Dealer } from "../../types/dealer.types";
import { DataTable, type Column } from "../common/DataTable";
import { StatusBadge } from "../common/StatusBadge";

const columns: Column<Dealer>[] = [
  { key: "business", header: "Business", render: (row) => <span className="font-semibold">{row.businessName}</span> },
  { key: "contact", header: "Contact person", render: (row) => row.contactName },
  { key: "email", header: "Email", render: (row) => row.email },
  { key: "phone", header: "Phone", render: (row) => row.phone || "—" },
  { key: "status", header: "Application", render: (row) => <StatusBadge status={row.status} /> },
];

export function DealerTable({ dealers = [] }: { dealers?: Dealer[] }) {
  return <DataTable columns={columns} rows={dealers} emptyTitle="No dealer applications" emptyDescription="Dealer applications will appear here after dealer registration and admin endpoints are connected." />;
}
