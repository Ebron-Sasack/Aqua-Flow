import { httpsCallable } from "firebase/functions";
import { functions } from "../config/firebase";
import type { AdminAccount } from "../types/auth.types";

interface GetMyAccountResponse {
  success: boolean;
  message: string;
  account: AdminAccount;
}

export async function getMyAccount(): Promise<GetMyAccountResponse> {
  const callable = httpsCallable<void, GetMyAccountResponse>(
    functions,
    "getMyAccount"
  );

  const result = await callable();

  return result.data;
}