export interface Customer {
  id: string;
  displayName: string;
  email: string;
  phone?: string;
  status: "active" | "inactive" | "suspended";
  createdAt: string;
}
