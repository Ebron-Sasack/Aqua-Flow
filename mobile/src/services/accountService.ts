
import { httpsCallable } from "firebase/functions";
import { auth, functions } from "../config/firebase";

interface GetMyAccountResponse {
  success: boolean;
  message: string;
  account: {
    uid: string;
    email: string;
    role: "customer" | "dealer" | "admin";
    status: string;
  };
}

export async function getMyAccount(): Promise<GetMyAccountResponse> {
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error("No authenticated Firebase user found.");
  }

  // Get the current Firebase ID token without forcing a refresh.
  await currentUser.getIdToken();

  const callable = httpsCallable<void, GetMyAccountResponse>(
    functions,
    "getMyAccount"
  );

  const result = await callable();

  return result.data;
}
