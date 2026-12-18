import {httpsCallable} from "firebase/functions";
import {functions} from "@/config/firebase";
import type {ShippingAddress} from "@/services/customerService";
export interface SavedAddress extends ShippingAddress {id:string;label:string;isDefault:boolean}
const list=httpsCallable<void,{success:boolean;addresses:SavedAddress[]}>(functions,"getMyAddresses");
const save=httpsCallable<ShippingAddress & {addressId?:string;label?:string;isDefault?:boolean},{success:boolean;addressId:string}>(functions,"saveMyAddress");
const remove=httpsCallable<{addressId:string},{success:boolean}>(functions,"deleteMyAddress");
export async function getSavedAddresses(){return (await list()).data.addresses??[];}
export async function saveAddress(address:ShippingAddress,options:{addressId?:string;label?:string;isDefault?:boolean}={}){return (await save({...address,...options})).data;}
export async function deleteAddress(addressId:string){await remove({addressId});}
