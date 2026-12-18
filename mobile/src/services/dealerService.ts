import {httpsCallable} from "firebase/functions";
import {functions} from "@/config/firebase";
const submit = httpsCallable<{businessName:string;businessAddress:string;phone:string},{success:boolean;applicationId:string}>(functions,"submitDealerApplication");
export async function submitDealerApplication(payload:{businessName:string;businessAddress:string;phone:string}){return (await submit(payload)).data;}
