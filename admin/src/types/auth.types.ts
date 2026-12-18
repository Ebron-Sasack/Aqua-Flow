export type UserRole = "customer" | "dealer" | "admin";

export interface AdminAccount {
  uid: string;
  email: string;
  role: UserRole;
  status: "active" | "inactive" | "suspended";
  displayName?: string;
}
