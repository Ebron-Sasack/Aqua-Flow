import {httpsCallable} from "firebase/functions";
import {functions} from "@/config/firebase";
const subscribe = httpsCallable<{productId:string},{success:boolean}>(functions,"subscribeToProduct");
export async function notifyMe(productId:string){await subscribe({productId});}
