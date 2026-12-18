import {httpsCallable} from "firebase/functions";
import {functions} from "@/config/firebase";

type CartLine = {productId: string; quantity: number};
const getCart = httpsCallable<void, {success: boolean; items: CartLine[]}>(functions, "getMyCart");
const saveCart = httpsCallable<{items: CartLine[]}, {success: boolean}>(functions, "saveMyCart");
export async function getCloudCart() { return (await getCart()).data.items ?? []; }
export async function saveCloudCart(items: CartLine[]) { await saveCart({items}); }
