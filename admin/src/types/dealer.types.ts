export interface Dealer {
  id: string;
  businessName: string;
  contactName: string;
  email: string;
  phone?: string;
  status: "pending" | "approved" | "rejected" | "suspended";
  createdAt: string;
}
