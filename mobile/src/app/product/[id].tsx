import React,{useEffect,useState} from "react";
import {ActivityIndicator,Alert,Image,ScrollView,Text,TouchableOpacity,View} from "react-native";
import {router,useLocalSearchParams} from "expo-router";
import {Screen,Surface} from "@/components/ui";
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
 return <Screen><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:28}}>
  <View style={{backgroundColor:"#E3F8F8",borderRadius:26,overflow:"hidden",padding:14}}>
   <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
    <TouchableOpacity onPress={()=>router.back()} style={{width:38,height:38,borderRadius:19,backgroundColor:"#FFFFFF",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:22,color:colors.navy}}>‹</Text></TouchableOpacity>
    <View style={{backgroundColor:"#FFFFFF",paddingHorizontal:12,paddingVertical:7,borderRadius:18}}><Text style={{color:colors.blueDark,fontSize:10,fontWeight:"900"}}>AQUA FLOW • PRODUCT</Text></View>
   </View>
   <View style={{height:245,alignItems:"center",justifyContent:"center"}}>{product.imageUrl?<Image source={{uri:product.imageUrl}} resizeMode="contain" style={{width:"100%",height:"100%"}}/>:<Text style={{fontSize:112}}>💧</Text>}</View>
   <View style={{alignSelf:"flex-start",backgroundColor:"#FFFFFF",paddingHorizontal:11,paddingVertical:7,borderRadius:18,marginTop:8}}><Text style={{color:colors.blueDark,fontSize:10,fontWeight:"900"}}>{(product.category||"WATER CARE").toUpperCase()}</Text></View>
  </View>
  <View style={{paddingHorizontal:3,marginTop:22}}>
   <Text style={{color:colors.muted,fontSize:11,fontWeight:"800",letterSpacing:1}}>SKU • {product.sku}</Text>
   <Text style={{color:colors.navy,fontSize:28,fontWeight:"900",lineHeight:35,marginTop:7}}>{product.name}</Text>
   <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:15}}>
    <View><Text style={{color:colors.muted,fontSize:11,fontWeight:"700"}}>{dealer?"DEALER PRICE":"PRICE"}</Text><Text style={{color:colors.blueDark,fontSize:29,fontWeight:"900",marginTop:2}}>₹{price.toLocaleString("en-IN")}</Text></View>
    {!dealer&&<View style={{backgroundColor:outOfStock?"#FFF0F0":"#E9F9EF",paddingHorizontal:12,paddingVertical:9,borderRadius:13}}><Text style={{color:outOfStock?"#D14343":"#16834A",fontSize:11,fontWeight:"900"}}>{outOfStock?"OUT OF STOCK":`✓ ${product.retailStock} IN STOCK`}</Text></View>}
   </View>
  </View>
  <Surface style={{marginTop:20,marginBottom:18}}>
   <Text style={{color:colors.navy,fontWeight:"900",fontSize:16,marginBottom:8}}>Product highlights</Text>
   <Text style={{color:colors.muted,lineHeight:23,fontSize:13}}>{product.description||"A quality water care product, selected to help you enjoy cleaner, better-tasting water."}</Text>
   <View style={{height:1,backgroundColor:colors.border,marginVertical:14}}/>
   <View style={{flexDirection:"row",justifyContent:"space-between"}}><View style={{flex:1}}><Text style={{fontSize:10,color:colors.muted,fontWeight:"800"}}>QUALITY</Text><Text style={{color:colors.navy,fontSize:12,fontWeight:"800",marginTop:4}}>Aqua Flow</Text></View><View style={{flex:1}}><Text style={{fontSize:10,color:colors.muted,fontWeight:"800"}}>PRODUCT CODE</Text><Text style={{color:colors.navy,fontSize:12,fontWeight:"800",marginTop:4}}>{product.sku}</Text></View></View>
  </Surface>
  {outOfStock?<TouchableOpacity disabled={subscribing} onPress={()=>void subscribe()} style={{backgroundColor:"#FFF0DF",padding:16,borderRadius:15}}><Text style={{color:"#A4530A",fontWeight:"900",textAlign:"center"}}>{subscribing?"Saving…":"Notify me when available"}</Text></TouchableOpacity>:<View style={{flexDirection:"row",gap:10}}>
   <TouchableOpacity onPress={()=>{add(product);Alert.alert("Added to cart",`${product.name} has been added.`);}} style={{flex:1,backgroundColor:"#FFFFFF",borderWidth:1.5,borderColor:colors.blue,borderRadius:15,paddingVertical:16,alignItems:"center",justifyContent:"center"}}><Text style={{color:colors.blue,fontWeight:"900",fontSize:13}}>＋ Add to Cart</Text></TouchableOpacity>
   <TouchableOpacity onPress={()=>{buyNow(product);router.push("/checkout");}} style={{flex:1,backgroundColor:"#087F8C",borderRadius:15,paddingVertical:16,alignItems:"center",justifyContent:"center"}}><Text style={{color:"#FFFFFF",fontWeight:"900",fontSize:13}}>Buy Now →</Text></TouchableOpacity>
  </View>}
 </ScrollView></Screen>;
}
