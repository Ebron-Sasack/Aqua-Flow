import React,{useState} from "react";
import {Alert,Image,Text,TouchableOpacity,View} from "react-native";
import {useRouter} from "expo-router";
import type {Product} from "@/types/product";
import {colors,shadow} from "@/theme";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {notifyMe} from "@/services/availabilityService";

export default function ProductCard({product,onAdd,variant="shop"}:{product:Product;onAdd:(p:Product)=>void;variant?:"shop"|"featured"}){
 const router=useRouter();const {userProfile}=useAuth();const {buyNow}=useCart();const [subscribing,setSubscribing]=useState(false);
 const dealer=userProfile?.role==="dealer";const price=dealer?product.wholesalePrice:product.retailPrice;const outOfStock=!dealer&&(product.retailStock??0)<=0;
 async function subscribe(){try{setSubscribing(true);await notifyMe(product.id);Alert.alert("You're on the list","We'll notify you when this product is available.");}catch(e){Alert.alert("Unable to subscribe",e instanceof Error?e.message:"Please try again.");}finally{setSubscribing(false);}}
 return <View style={{width:"48%",backgroundColor:"#fff",borderRadius:19,padding:11,marginBottom:14,...shadow}}>
  <TouchableOpacity onPress={()=>router.push(`/product/${product.id}`)}>
   <View style={{height:122,borderRadius:14,backgroundColor:"#E5F8F8",alignItems:"center",justifyContent:"center",overflow:"hidden"}}>
    {product.imageUrl?<Image source={{uri:product.imageUrl}} resizeMode="cover" style={{width:"100%",height:"100%"}}/>:<Text style={{fontSize:47}}>💧</Text>}
    {outOfStock&&<View style={{position:"absolute",bottom:7,left:7,backgroundColor:"#172033",borderRadius:20,paddingHorizontal:8,paddingVertical:4}}><Text style={{color:"#fff",fontSize:9,fontWeight:"900"}}>OUT OF STOCK</Text></View>}
   </View>
   <Text numberOfLines={2} style={{color:colors.navy,fontWeight:"800",fontSize:13,marginTop:10,minHeight:34}}>{product.name}</Text>
   <Text style={{color:colors.muted,fontSize:10,marginTop:3}}>{product.category||"Products"}</Text>
   <Text style={{color:colors.blueDark,fontSize:15,fontWeight:"900",marginTop:7}}>₹{price.toLocaleString("en-IN")}</Text>
   {!dealer&&<Text style={{color:outOfStock?"#D14343":"#16834A",fontSize:10,fontWeight:"800",marginTop:5}}>{outOfStock?"Out of stock":`${product.retailStock} available`}</Text>}
  </TouchableOpacity>
  {variant==="featured"?<TouchableOpacity onPress={()=>router.push("/(tabs)/catalogue")} style={{backgroundColor:"#087F8C",borderRadius:10,paddingVertical:11,marginTop:11,alignItems:"center"}}><Text style={{color:"#FFFFFF",fontSize:11,fontWeight:"900"}}>Shop now  →</Text></TouchableOpacity>:outOfStock?<TouchableOpacity disabled={subscribing} onPress={()=>void subscribe()} style={{backgroundColor:"#FFF3E7",borderRadius:9,paddingVertical:9,marginTop:10}}><Text style={{color:"#A4530A",textAlign:"center",fontSize:11,fontWeight:"800"}}>{subscribing?"Saving…":"Notify me"}</Text></TouchableOpacity>:<View style={{flexDirection:"row",gap:7,marginTop:11}}><TouchableOpacity onPress={()=>onAdd(product)} style={{flex:1,backgroundColor:"#EAF5FF",borderRadius:10,paddingVertical:10,alignItems:"center"}}><Text style={{color:colors.blue,fontSize:10,fontWeight:"900"}}>＋ Cart</Text></TouchableOpacity><TouchableOpacity onPress={()=>{buyNow(product);router.push("/checkout");}} style={{flex:1,backgroundColor:"#087F8C",borderRadius:10,paddingVertical:10,alignItems:"center"}}><Text style={{color:"#FFFFFF",fontSize:10,fontWeight:"900"}}>Buy Now</Text></TouchableOpacity></View>}
 </View>;
}
