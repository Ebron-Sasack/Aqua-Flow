export type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "cod" | "online";

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  orderType: "customer" | "dealer";
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  createdAt: string;
}
