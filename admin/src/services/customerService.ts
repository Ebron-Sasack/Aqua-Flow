
import { httpsCallable } from "firebase/functions";
import { functions } from "../config/firebase";
import type {
  Customer,
  CustomerStatus,
} from "../types/customer.types";

interface GetCustomersResponse {
  success: boolean;
  customers: Customer[];
}

interface GetCustomerByIdResponse {
  success: boolean;
  customer: Customer;
}

interface UpdateCustomerStatusResponse {
  success: boolean;
  message: string;
}

export async function getCustomers(): Promise<Customer[]> {
  const callable = httpsCallable<
    void,
    GetCustomersResponse
  >(functions, "getCustomers");

  const result = await callable();

  return result.data.customers;
}

export async function getCustomerById(
  customerId: string
): Promise<Customer> {
  const callable = httpsCallable<
    { customerId: string },
    GetCustomerByIdResponse
  >(functions, "getCustomerById");

  const result = await callable({ customerId });

  return result.data.customer;
}

export async function updateCustomerStatus(
  customerId: string,
  status: CustomerStatus
): Promise<string> {
  const callable = httpsCallable<
    {
      customerId: string;
      status: CustomerStatus;
    },
    UpdateCustomerStatusResponse
  >(functions, "updateCustomerStatus");

  const result = await callable({
    customerId,
    status,
  });

  return result.data.message;
}
