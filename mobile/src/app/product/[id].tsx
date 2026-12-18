import React,{useEffect,useState} from "react";
import {ActivityIndicator,Alert,Image,ScrollView,Text,TouchableOpacity,View} from "react-native";
import {router,useLocalSearchParams} from "expo-router";
import {Button,Screen,Surface} from "@/components/ui";
import {getCustomerProductById} from "@/services/productService";
import {notifyMe} from "@/services/availabilityService";
import type {Product} from "@/types/product";
import {colors} from "@/theme";
import {useCart} from "@/context/CartContext";
import {useAuth} from "@/context/AuthContext";

export default function ProductDetailsScreen(){
 const {id}=useLocalSearchParams<{id:string}>();const [product,setProduct]=useState<Product|null>(null);const [loading,setLoading]=useState(true);const [subscribing,setSubscribing]=useState(false);
 const {add,buyNow}=useCart();const {userProfile}=useAuth();const dealer=userProfile?.role==="dealer";const outOfStock=!dealer&&(product?.retailStock??0)<=0;
 useEffect(()=>{let active=true;getCustomerProductById(String(id)).then(p=>{if(active)setProduct(p);}).catch(e=>Alert.alert("Product",e.message)).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[id]);
 async function subscribe(){if(!product)return;try{setSubscribing(true);await notifyMe(product.id);Alert.alert("You're on the list","We'll notify you when this product is available.");}catch(e){Alert.alert("Unable to subscribe",e instanceof Error?e.message:"Please try again.");}finally{setSubscribing(false);}}
 if(loading)return <View style={{flex:1,justifyContent:"center"}}><ActivityIndicator color={colors.blue}/></View>;
 if(!product)return <Screen><Text style={{color:colors.navy}}>Product not found.</Text></Screen>;
 const price=dealer?product.wholesalePrice:product.retailPrice;
 return <Screen><ScrollView showsVerticalScrollIndicator={false}>
  <View style={{height:255,backgroundColor:colors.aqua,borderRadius:22,alignItems:"center",justifyContent:"center",overflow:"hidden"}}>{product.imageUrl?<Image source={{uri:product.imageUrl}} resizeMode="contain" style={{width:"100%",height:"100%"}}/>:<Text style={{fontSize:100}}>💧</Text>}</View>
  <Text style={{color:colors.blue,fontSize:11,fontWeight:"900",marginTop:22}}>{(product.category||"Products").toUpperCase()} · {product.sku}</Text>
  <Text style={{color:colors.navy,fontSize:26,fontWeight:"900",marginTop:7}}>{product.name}</Text>
  <Text style={{color:colors.blueDark,fontSize:24,fontWeight:"900",marginTop:12}}>₹{price.toLocaleString("en-IN")}</Text>
  {!dealer&&<Text style={{color:outOfStock?colors.red:colors.muted,fontSize:12,fontWeight:"700",marginTop:7}}>{outOfStock?"Out of stock":`${product.retailStock} available`}</Text>}
  <Surface style={{marginTop:18,marginBottom:20}}><Text style={{color:colors.navy,fontWeight:"900",marginBottom:7}}>Product overview</Text><Text style={{color:colors.muted,lineHeight:22}}>{product.description||"Quality water care product from Aqua Flow."}</Text></Surface>
  {outOfStock?<TouchableOpacity disabled={subscribing} onPress={()=>void subscribe()} style={{backgroundColor:"#FFF3E7",padding:15,borderRadius:13}}><Text style={{color:"#A4530A",fontWeight:"900",textAlign:"center"}}>{subscribing?"Saving…":"Notify me when available"}</Text></TouchableOpacity>:<View style={{flexDirection:"row",gap:10}}>
   <TouchableOpacity onPress={()=>{add(product);Alert.alert("Added to cart",`${product.name} has been added.`);}} style={{flex:1,backgroundColor:"#FFFFFF",borderWidth:1.5,borderColor:colors.blue,borderRadius:13,paddingVertical:15,alignItems:"center",justifyContent:"center"}}>
    <Text style={{color:colors.blue,fontWeight:"900",fontSize:12}}>Add to Cart</Text>
   </TouchableOpacity>
   <TouchableOpacity onPress={()=>{buyNow(product);router.push("/checkout");}} style={{flex:1,backgroundColor:colors.blue,borderRadius:13,paddingVertical:15,alignItems:"center",justifyContent:"center"}}>
    <Text style={{color:"#FFFFFF",fontWeight:"900",fontSize:12}}>Buy Now →</Text>
   </TouchableOpacity>
  </View>}
  <View style={{height:24}}/>
 </ScrollView></Screen>;
}
