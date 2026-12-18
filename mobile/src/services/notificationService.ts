import {httpsCallable} from "firebase/functions";
import {functions} from "@/config/firebase";
export interface AppNotification {id:string;type:string;title:string;message:string;isRead:boolean;createdAt?:unknown;relatedOrderId?:string;productId?:string}
const list=httpsCallable<void,{success:boolean;notifications:AppNotification[]}>(functions,"getMyNotifications");
const mark=httpsCallable<{notificationId:string},{success:boolean}>(functions,"markNotificationRead");
export async function getMyNotifications(){return (await list()).data.notifications??[];}
export async function markNotificationRead(id:string){await mark({notificationId:id});}
