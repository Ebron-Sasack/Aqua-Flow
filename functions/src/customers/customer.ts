
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../config/firebase";
import { requireRole } from "../middleware/auth";

const usersCollection = adminDb.collection("users");

type CustomerStatus = "active" | "inactive";

function formatCreatedAt(value: unknown): string | null {
  if (!value) return null;

  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "string") {
    return value;
  }

  return null;
}

// GET ALL CUSTOMERS
export const getCustomers = onCall(async (request) => {
  await requireRole(request, ["admin"]);

  const snapshot = await usersCollection
    .where("role", "==", "customer")
    .limit(200)
    .get();

  const customers = snapshot.docs.map((doc) => {
    const data = doc.data();

    return {
      id: doc.id,
      displayName: data.displayName ?? "",
      email: data.email ?? "",
      phone: data.phone ?? "",
      role: data.role,
      status: data.status,
      createdAt: formatCreatedAt(data.createdAt),
    };
  });

  // Sort newest customers first.
  customers.sort((a, b) => {
    const dateA = a.createdAt
      ? new Date(a.createdAt).getTime()
      : 0;

    const dateB = b.createdAt
      ? new Date(b.createdAt).getTime()
      : 0;

    return dateB - dateA;
  });

  return {
    success: true,
    customers,
  };
});

// GET CUSTOMER BY ID
export const getCustomerById = onCall(async (request) => {
  await requireRole(request, ["admin"]);

  const { customerId } = request.data as {
    customerId?: string;
  };

  if (!customerId?.trim()) {
    throw new HttpsError(
      "invalid-argument",
      "Customer ID is required."
    );
  }

  const customerDoc = await usersCollection
    .doc(customerId)
    .get();

  if (!customerDoc.exists) {
    throw new HttpsError(
      "not-found",
      "Customer not found."
    );
  }

  const data = customerDoc.data();

  if (!data || data.role !== "customer") {
    throw new HttpsError(
      "not-found",
      "Customer not found."
    );
  }

  return {
    success: true,
    customer: {
      id: customerDoc.id,
      displayName: data.displayName ?? "",
      email: data.email ?? "",
      phone: data.phone ?? "",
      role: data.role,
      status: data.status,
      createdAt: formatCreatedAt(data.createdAt),
    },
  };
});

// UPDATE CUSTOMER STATUS
export const updateCustomerStatus = onCall(async (request) => {
  await requireRole(request, ["admin"]);

  const { customerId, status } = request.data as {
    customerId?: string;
    status?: CustomerStatus;
  };

  if (!customerId?.trim()) {
    throw new HttpsError(
      "invalid-argument",
      "Customer ID is required."
    );
  }

  if (!["active", "inactive"].includes(status ?? "")) {
    throw new HttpsError(
      "invalid-argument",
      "Invalid customer status."
    );
  }

  const customerRef = usersCollection.doc(customerId);
  const customerDoc = await customerRef.get();

  if (!customerDoc.exists) {
    throw new HttpsError(
      "not-found",
      "Customer not found."
    );
  }

  const customerData = customerDoc.data();

  // Never allow this endpoint to modify an admin or dealer.
  if (!customerData || customerData.role !== "customer") {
    throw new HttpsError(
      "permission-denied",
      "This operation is only available for customer accounts."
    );
  }

  if (customerData.status === status) {
    throw new HttpsError(
      "failed-precondition",
      `Customer account is already ${status}.`
    );
  }

  await customerRef.update({
    status,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return {
    success: true,
    message: `Customer account ${status === "active" ? "activated" : "deactivated"} successfully.`,
  };
});
