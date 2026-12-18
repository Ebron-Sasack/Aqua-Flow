
export type CustomerStatus = "active" | "inactive";

export interface Customer {
  id: string;
  displayName: string;
  email: string;
  phone?: string;
  role: "customer";
  status: CustomerStatus;
  createdAt: string | null;
}
