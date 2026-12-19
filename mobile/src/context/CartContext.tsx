import React, {createContext, useContext, useEffect, useMemo, useState, type ReactNode} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useAuth} from "@/context/AuthContext";
import {getCloudCart, saveCloudCart} from "@/services/cartService";
import {getCustomerProducts} from "@/services/productService";
import type {Product} from "@/types/product";

export interface CartItem {product: Product; quantity: number}
interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  itemsLoading: boolean;
  checkoutItems: CartItem[] | null;
  checkoutSubtotal: number;
  buyNow: (product: Product) => void;
  clearCheckout: () => void;
  setCheckoutQuantity: (productId: string, quantity: number) => void;
  add: (product: Product) => void;
  remove: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
}
const CartContext = createContext<CartContextValue | undefined>(undefined);
const storageKey = (uid: string) => `@aqua-flow/cart-v2:${uid}`;

export function CartProvider({children}:{children:ReactNode}) {
  const {user,userProfile} = useAuth();
  const uid = user?.uid ?? null;
  const role = userProfile?.role ?? "customer";
  const [items,setItems] = useState<CartItem[]>([]);
  const [loadedUid,setLoadedUid] = useState<string|null>(null);
  const [itemsLoading,setItemsLoading] = useState(false);
  const [checkoutItems,setCheckoutItems] = useState<CartItem[] | null>(null);

  useEffect(()=>{
    if(role!=="dealer")return;
    setItems(current=>{
      let changed=false;
      const normalized=current.map(line=>{
        if(line.quantity>=10)return line;
        changed=true;
        return {...line,quantity:10};
      });
      return changed?normalized:current;
    });
  },[role]);

  // Each account has its own local cart. The cloud cart is the cross-device source of truth.
  useEffect(()=>{
    let active=true;
    if(!uid){setItems([]);setLoadedUid(null);setItemsLoading(false);return;}
    setItems([]);setLoadedUid(null);setItemsLoading(true);
    (async()=>{
      let local:CartItem[]=[];
      try {
        const raw=await AsyncStorage.getItem(storageKey(uid));
        if(raw) local=JSON.parse(raw) as CartItem[];
      } catch(error){console.warn("Unable to read local cart",error);}
      if(!active)return;
      try {
        const cloud=await getCloudCart();
        if(cloud.length){
          const catalogue=await getCustomerProducts();
          const byId=new Map(catalogue.map(product=>[product.id,product]));
          const restored=cloud.flatMap(line=>{
            const product=byId.get(line.productId);
            return product&&Number.isInteger(line.quantity)&&line.quantity>0?[{product,quantity:line.quantity}]:[];
          });
          if(active)setItems(restored);
        } else {
          if(active)setItems(local);
          if(local.length) await saveCloudCart(local.map(line=>({productId:line.product.id,quantity:line.quantity})));
        }
      } catch(error) {
        console.warn("Cloud cart unavailable; using this account's local cart",error);
        if(active)setItems(local);
      }
      if(active){setLoadedUid(uid);setItemsLoading(false);}
    })();
    return ()=>{active=false;};
  },[uid]);

  useEffect(()=>{
    if(!uid||loadedUid!==uid)return;
    const payload=items.map(line=>({productId:line.product.id,quantity:line.quantity}));
    AsyncStorage.setItem(storageKey(uid),JSON.stringify(items)).catch(error=>console.warn("Unable to save local cart",error));
    const timer=setTimeout(()=>{saveCloudCart(payload).catch(error=>console.warn("Unable to sync cloud cart",error));},450);
    return ()=>clearTimeout(timer);
  },[items,uid,loadedUid]);

  const value=useMemo<CartContextValue>(()=>({
    items,
    checkoutItems,
    checkoutSubtotal:(checkoutItems ?? []).reduce((sum,line)=>sum+(role==="dealer"?line.product.wholesalePrice:line.product.retailPrice)*line.quantity,0),
    buyNow:(product)=>setCheckoutItems([{product,quantity:role==="dealer"?10:1}]),
    clearCheckout:()=>setCheckoutItems(null),
    setCheckoutQuantity:(id,quantity)=>setCheckoutItems(current=>current?.map(line=>line.product.id===id?{...line,quantity:Math.max(role==="dealer"?10:1,Math.floor(quantity))}:line)??null),
    count:items.reduce((sum,line)=>sum+line.quantity,0),
    subtotal:items.reduce((sum,line)=>sum+(role==="dealer"?line.product.wholesalePrice:line.product.retailPrice)*line.quantity,0),
    itemsLoading,
    add:(product)=>setItems(current=>{
      const found=current.find(line=>line.product.id===product.id);
      return found?current.map(line=>line.product.id===product.id?{...line,quantity:line.quantity+1}:line):[...current,{product,quantity:role==="dealer"?10:1}];
    }),
    remove:(id)=>setItems(current=>current.filter(line=>line.product.id!==id)),
    setQuantity:(id,quantity)=>setItems(current=>current.map(line=>line.product.id===id?{...line,quantity:Math.max(role==="dealer"?10:1,Math.floor(quantity))}:line)),
    clear:()=>setItems([]),
  }),[items,itemsLoading,role,checkoutItems]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export function useCart(){
 const value=useContext(CartContext);
 if(!value)throw new Error("useCart must be used inside CartProvider");
 return value;
}
