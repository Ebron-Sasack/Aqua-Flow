import {httpsCallable} from "firebase/functions";
import {functions} from "@/config/firebase";
import type {ShippingAddress} from "@/services/customerService";
type Line={productId:string;quantity:number};
const createLink=httpsCallable<{items:Line[];shippingAddress:ShippingAddress},{success:boolean;orderId:string;paymentUrl:string;total:number}>(functions,"createRazorpayPaymentLink");
const verifyLink=httpsCallable<{orderId:string},{success:boolean;status:string;message:string}>(functions,"verifyRazorpayPayment");
export async function createPaymentLink(items:Line[],shippingAddress:ShippingAddress){return (await createLink({items,shippingAddress})).data;}
export async function verifyPayment(orderId:string){return (await verifyLink({orderId})).data;}
