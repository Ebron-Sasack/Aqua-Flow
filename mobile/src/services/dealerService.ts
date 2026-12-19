import {httpsCallable} from "firebase/functions";
import {functions} from "@/config/firebase";

export interface DealerApplicationStatus {
  id: string;
  businessName: string;
  businessAddress: string;
  phone: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: unknown;
  reviewedAt?: unknown;
}

const submit = httpsCallable<
  {businessName:string;businessAddress:string;phone:string},
  {success:boolean;applicationId:string}
>(functions,"submitDealerApplication");

const getMine = httpsCallable<void,{
  success:boolean;
  application:DealerApplicationStatus|null;
}>(functions,"getMyDealerApplication");

export async function submitDealerApplication(payload:{businessName:string;businessAddress:string;phone:string}) {
  return (await submit(payload)).data;
}

export async function getMyDealerApplication() {
  return (await getMine()).data.application;
}
