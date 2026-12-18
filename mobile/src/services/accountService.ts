
import { httpsCallable } from "firebase/functions";
import { functions } from "../config/firebase";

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
  const callable = httpsCallable<void, GetMyAccountResponse>(
    functions,
    "getMyAccount"
  );

  const result = await callable();

  return result.data;
}
