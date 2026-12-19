import type { NextFunction, Request, Response } from "express";
import { adminAuth, adminDb } from "../config/firebase";

export type UserRole = "customer" | "dealer" | "admin";

export interface AuthenticatedRequest extends Request {
  authUser?: { uid: string; email: string; role: UserRole; status: string };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.header("authorization") ?? "";
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match) {
      res.status(401).json({ success: false, error: { code: "unauthenticated", message: "A valid Firebase ID token is required." } });
      return;
    }

    const decoded = await adminAuth.verifyIdToken(match[1]);
    const profile = await adminDb.collection("users").doc(decoded.uid).get();
    const data = profile.data();

    if (!profile.exists || !data) {
      res.status(403).json({ success: false, error: { code: "permission-denied", message: "User profile not found." } });
      return;
    }
    if (data.status !== "active") {
      res.status(403).json({ success: false, error: { code: "permission-denied", message: "Your account is not active." } });
      return;
    }
    if (!["customer", "dealer", "admin"].includes(data.role)) {
      res.status(403).json({ success: false, error: { code: "permission-denied", message: "Invalid user role." } });
      return;
    }

    req.authUser = {
      uid: decoded.uid,
      email: decoded.email ?? "",
      role: data.role as UserRole,
      status: data.status,
    };
    next();
  } catch {
    res.status(401).json({ success: false, error: { code: "unauthenticated", message: "Firebase ID token is invalid or expired." } });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      res.status(403).json({ success: false, error: { code: "permission-denied", message: "You do not have permission to perform this action." } });
      return;
    }
    next();
  };
}
