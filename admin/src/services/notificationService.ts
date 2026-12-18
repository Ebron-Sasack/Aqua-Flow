import {httpsCallable} from "firebase/functions";
import {functions} from "../config/firebase";
export interface AdminNotification {id:string;type:string;title:string;message:string;isRead:boolean;createdAt?:unknown;relatedOrderId?:string;productId?:string}
const list=httpsCallable<void,{success:boolean;notifications:AdminNotification[]}>(functions,"getMyNotifications");
const mark=httpsCallable<{notificationId:string},{success:boolean}>(functions,"markNotificationRead");
export async function getNotifications(){return (await list()).data.notifications??[];}
export async function markRead(id:string){await mark({notificationId:id});}
