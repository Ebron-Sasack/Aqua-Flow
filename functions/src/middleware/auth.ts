
import {CallableRequest, HttpsError} from "firebase-functions/v2/https";
import {adminDb} from "../config/firebase";

export type UserRole = "customer" | "dealer" | "admin";

export interface AuthenticatedUser {
  uid: string;
  email: string;
  role: UserRole;
  status: string;
}

export async function requireAuth(
  request: CallableRequest
): Promise<AuthenticatedUser> {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Please log in to continue."
    );
  }

  const uid = request.auth.uid;

  const userDoc = await adminDb
    .collection("users")
    .doc(uid)
    .get();

  if (!userDoc.exists) {
    throw new HttpsError(
      "not-found",
      "User profile not found."
    );
  }

  const userData = userDoc.data();

  if (!userData || userData.status !== "active") {
    throw new HttpsError(
      "permission-denied",
      "Your account is not active."
    );
  }

  const allowedRoles: UserRole[] = [
    "customer",
    "dealer",
    "admin"
  ];

  if (!allowedRoles.includes(userData.role)) {
    throw new HttpsError(
      "permission-denied",
      "Invalid user role."
    );
  }

  return {
    uid,
    email: request.auth.token.email ?? "",
    role: userData.role,
    status: userData.status
  };
}

export async function requireRole(
  request: CallableRequest,
  allowedRoles: UserRole[]
): Promise<AuthenticatedUser> {
  const user = await requireAuth(request);

  if (!allowedRoles.includes(user.role)) {
    throw new HttpsError(
      "permission-denied",
      "You do not have permission to perform this action."
    );
  }

  return user;
}
