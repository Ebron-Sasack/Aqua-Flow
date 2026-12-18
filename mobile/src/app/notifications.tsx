import React,{useCallback,useEffect,useState} from "react";
import {ActivityIndicator,ScrollView,Text,TouchableOpacity,View} from "react-native";
import {Heading,Screen,Surface,Button,EmptyState} from "@/components/ui";
import {getMyNotifications,markNotificationRead,type AppNotification} from "@/services/notificationService";
import {colors} from "@/theme";
function dateLabel(value:unknown){if(!value)return "Just now";const v=value as {seconds?:number;_seconds?:number};const d=typeof v.seconds==="number"?new Date(v.seconds*1000):typeof v._seconds==="number"?new Date(v._seconds*1000):new Date(String(value));return Number.isNaN(d.getTime())?"Just now":d.toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"});}
export default function NotificationsScreen(){const [items,setItems]=useState<AppNotification[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const load=useCallback(async()=>{try{setLoading(true);setError("");setItems(await getMyNotifications());}catch(e){setError(e instanceof Error?e.message:"Unable to load notifications.");}finally{setLoading(false);}},[]);
 useEffect(()=>{void load();},[load]);
 async function read(item:AppNotification){if(item.isRead)return;try{await markNotificationRead(item.id);setItems(current=>current.map(n=>n.id===item.id?{...n,isRead:true}:n));}catch(e){setError(e instanceof Error?e.message:"Unable to update notification.");}}
 return <Screen><Heading title="Notifications" subtitle="Updates about your orders and products."/>
 {loading?<ActivityIndicator color={colors.blue}/>:error?<><Text style={{color:colors.red,marginBottom:12}}>{error}</Text><Button title="Try again" onPress={()=>void load()} secondary/></>:!items.length?<EmptyState icon="🔔" title="You're all caught up" detail="New order and stock updates will appear here."/>:
 <ScrollView showsVerticalScrollIndicator={false}>{items.map(item=><TouchableOpacity key={item.id} activeOpacity={0.85} onPress={()=>void read(item)}><Surface style={{marginBottom:10,backgroundColor:item.isRead?"#FFFFFF":"#EFFAFF",borderWidth:1,borderColor:item.isRead?colors.border:"#BDEAF3"}}><View style={{flexDirection:"row",alignItems:"center"}}><View style={{width:38,height:38,borderRadius:13,backgroundColor:"#DDF5F8",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:18}}>{item.type==="back_in_stock"?"💧":item.type==="out_of_stock"?"📦":item.type.includes("order")?"🛍️":"🔔"}</Text></View><View style={{flex:1,marginLeft:11}}><Text style={{color:colors.navy,fontWeight:"900"}}>{item.title}</Text><Text style={{color:colors.muted,fontSize:11,marginTop:4,lineHeight:17}}>{item.message}</Text><Text style={{color:"#8A9AA8",fontSize:9,marginTop:6}}>{dateLabel(item.createdAt)}</Text></View>{!item.isRead&&<View style={{width:7,height:7,borderRadius:4,backgroundColor:colors.blue,marginLeft:8}}/>}</View></Surface></TouchableOpacity>)}</ScrollView>}
 </Screen>;
}
