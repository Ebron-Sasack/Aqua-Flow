
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../config/firebase";
import {
  Search,
  Users,
  UserCheck,
  UserX,
  Eye,
  X,
  Mail,
  Phone,
  CalendarDays,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";

import {
  getCustomerById,
  updateCustomerStatus,
} from "../services/customerService";

import type {
  Customer,
  CustomerStatus,
} from "../types/customer.types";

type StatusFilter = "all" | CustomerStatus;

function formatDate(date: string | null) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(error: unknown, fallback: string) {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

export function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);

  const [showDetails, setShowDetails] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [confirmCustomer, setConfirmCustomer] =
    useState<Customer | null>(null);

  const [processingCustomerId, setProcessingCustomerId] =
    useState<string | null>(null);

  useEffect(() => {
    const customersQuery = query(collection(db, "users"), where("role", "==", "customer"));
    return onSnapshot(customersQuery, (snapshot) => {
      const data = snapshot.docs.map((doc) => {
        const value = doc.data();
        const createdAt = value.createdAt && typeof value.createdAt.toDate === "function"
          ? value.createdAt.toDate().toISOString()
          : typeof value.createdAt === "string" ? value.createdAt : null;
        return {
          id: doc.id,
          displayName: value.displayName ?? "",
          email: value.email ?? "",
          phone: value.phone ?? "",
          role: "customer" as const,
          status: value.status,
          createdAt,
        } as Customer;
      });
      data.sort((a,b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
      setCustomers(data);
      setLoading(false);
    }, (err) => {
      setError(getErrorMessage(err, "Unable to watch customers."));
      setLoading(false);
    });
  }, []);

  const filteredCustomers = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch =
        !normalizedSearch ||
        customer.displayName.toLowerCase().includes(normalizedSearch) ||
        customer.email.toLowerCase().includes(normalizedSearch) ||
        customer.id.toLowerCase().includes(normalizedSearch) ||
        (customer.phone ?? "").toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" ||
        customer.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [customers, searchTerm, statusFilter]);

  const activeCount = customers.filter(
    (customer) => customer.status === "active"
  ).length;

  const inactiveCount = customers.filter(
    (customer) => customer.status === "inactive"
  ).length;

  async function handleViewCustomer(customer: Customer) {
    try {
      setDetailsLoading(true);
      setError("");

      const fullCustomer = await getCustomerById(customer.id);

      setSelectedCustomer(fullCustomer);
      setShowDetails(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load customer details.")
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  async function handleCustomerStatusChange() {
    if (!confirmCustomer) return;

    const customer = confirmCustomer;

    const newStatus: CustomerStatus =
      customer.status === "active" ? "inactive" : "active";

    try {
      setProcessingCustomerId(customer.id);
      setError("");
      setSuccessMessage("");

      const message = await updateCustomerStatus(
        customer.id,
        newStatus
      );

      setSuccessMessage(message);
      setConfirmCustomer(null);

      await loadCustomers();

      if (selectedCustomer?.id === customer.id) {
        const updatedCustomer = await getCustomerById(customer.id);
        setSelectedCustomer(updatedCustomer);
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to update customer account status."
        )
      );
    } finally {
      setProcessingCustomerId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Customer Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            View and manage Aqua Flow customer accounts.
          </p>
        </div>


      </div>

      {/* SUCCESS MESSAGE */}
      {successMessage && (
        <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <span>{successMessage}</span>

          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Total Customers
              </p>

              <p className="mt-2 text-2xl font-bold text-gray-900">
                {customers.length}
              </p>
            </div>

            <div className="grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-blue-600">
              <Users size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Active Customers
              </p>

              <p className="mt-2 text-2xl font-bold text-green-600">
                {activeCount}
              </p>
            </div>

            <div className="grid h-12 w-12 place-items-center rounded-xl bg-green-50 text-green-600">
              <UserCheck size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Inactive Customers
              </p>

              <p className="mt-2 text-2xl font-bold text-gray-500">
                {inactiveCount}
              </p>
            </div>

            <div className="grid h-12 w-12 place-items-center rounded-xl bg-gray-100 text-gray-500">
              <UserX size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* CUSTOMER TABLE */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {/* TABLE HEADER */}
        <div className="flex flex-col gap-4 border-b border-gray-200 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">
              All Customers
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {filteredCustomers.length} customer
              {filteredCustomers.length !== 1 ? "s" : ""} found
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {/* SEARCH */}
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search customers..."
                className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64"
              />
            </div>

            {/* STATUS FILTER */}
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* TABLE CONTENT */}
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw
              size={25}
              className="mx-auto animate-spin text-blue-600"
            />

            <p className="mt-3 text-sm text-gray-500">
              Loading customers...
            </p>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <Users
              size={35}
              className="mx-auto text-gray-300"
            />

            <h3 className="mt-3 font-medium text-gray-900">
              No customers found
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {customers.length === 0
                ? "Customer accounts will appear here when users register."
                : "Try changing your search or status filter."}
            </p>

            {(searchTerm || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="mt-4 text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-5 py-4 font-medium">
                    Customer
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Contact
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Joined Date
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Status
                  </th>

                  <th className="px-5 py-4 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="transition hover:bg-gray-50"
                  >
                    {/* CUSTOMER */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-semibold uppercase text-blue-700">
                          {customer.displayName
                            ? customer.displayName.charAt(0)
                            : "C"}
                        </div>

                        <div className="min-w-0">
                          <p className="font-medium text-gray-900">
                            {customer.displayName || "Unnamed Customer"}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            ID: {customer.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* CONTACT */}
                    <td className="px-5 py-4">
                      <p className="text-gray-700">
                        {customer.email || "No email"}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {customer.phone || "No phone number"}
                      </p>
                    </td>

                    {/* JOINED DATE */}
                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(customer.createdAt)}
                    </td>

                    {/* STATUS */}
                    <td className="px-5 py-4">
                      {customer.status === "active" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
                          Inactive
                        </span>
                      )}
                    </td>

                    {/* ACTIONS */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleViewCustomer(customer)
                          }
                          disabled={detailsLoading}
                          title="View customer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                        >
                          <Eye size={15} />
                          View
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmCustomer(customer)
                          }
                          disabled={
                            processingCustomerId === customer.id
                          }
                          className={`rounded-lg px-3 py-2 text-xs font-medium transition disabled:opacity-50 ${
                            customer.status === "active"
                              ? "bg-red-50 text-red-600 hover:bg-red-100"
                              : "bg-green-50 text-green-700 hover:bg-green-100"
                          }`}
                        >
                          {customer.status === "active"
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CUSTOMER DETAILS MODAL */}
      {showDetails && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Customer Profile
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Customer account information
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close customer details"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-6">
              <div className="flex flex-col items-center text-center">
                <div className="grid h-20 w-20 place-items-center rounded-full bg-blue-100 text-2xl font-bold uppercase text-blue-700">
                  {selectedCustomer.displayName
                    ? selectedCustomer.displayName.charAt(0)
                    : "C"}
                </div>

                <h3 className="mt-3 text-xl font-bold text-gray-900">
                  {selectedCustomer.displayName || "Unnamed Customer"}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Customer Account
                </p>

                <span
                  className={`mt-3 rounded-full px-3 py-1 text-xs font-medium ${
                    selectedCustomer.status === "active"
                      ? "bg-green-50 text-green-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {selectedCustomer.status === "active"
                    ? "Active Account"
                    : "Inactive Account"}
                </span>
              </div>

              <div className="mt-7 space-y-4">
                <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-4">
                  <Mail
                    size={18}
                    className="mt-0.5 text-gray-400"
                  />

                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">
                      Email Address
                    </p>

                    <p className="mt-1 break-all text-sm font-medium text-gray-900">
                      {selectedCustomer.email || "Not available"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-4">
                  <Phone
                    size={18}
                    className="mt-0.5 text-gray-400"
                  />

                  <div>
                    <p className="text-xs text-gray-500">
                      Phone Number
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-900">
                      {selectedCustomer.phone || "Not provided"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-4">
                  <CalendarDays
                    size={18}
                    className="mt-0.5 text-gray-400"
                  />

                  <div>
                    <p className="text-xs text-gray-500">
                      Registration Date
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-900">
                      {formatDate(selectedCustomer.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-4">
                  {selectedCustomer.status === "active" ? (
                    <ShieldCheck
                      size={18}
                      className="mt-0.5 text-green-600"
                    />
                  ) : (
                    <ShieldAlert
                      size={18}
                      className="mt-0.5 text-gray-500"
                    />
                  )}

                  <div>
                    <p className="text-xs text-gray-500">
                      Account Status
                    </p>

                    <p className="mt-1 text-sm font-medium capitalize text-gray-900">
                      {selectedCustomer.status}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-700">
                Customer ID: {selectedCustomer.id}
              </div>
            </div>

            <div className="flex justify-end border-t border-gray-200 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVATE / DEACTIVATE CONFIRMATION */}
      {confirmCustomer && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">
              {confirmCustomer.status === "active"
                ? "Deactivate Customer?"
                : "Activate Customer?"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-600">
              {confirmCustomer.status === "active"
                ? `Are you sure you want to deactivate ${confirmCustomer.displayName || "this customer"}? The customer will no longer be able to use features that require an active account.`
                : `Are you sure you want to activate ${confirmCustomer.displayName || "this customer"}? The customer will be able to use the account again.`}
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmCustomer(null)}
                disabled={processingCustomerId !== null}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleCustomerStatusChange()}
                disabled={processingCustomerId !== null}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                  confirmCustomer.status === "active"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {processingCustomerId
                  ? "Please wait..."
                  : confirmCustomer.status === "active"
                    ? "Yes, Deactivate"
                    : "Yes, Activate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
