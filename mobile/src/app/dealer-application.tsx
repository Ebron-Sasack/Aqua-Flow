import React,{useState} from "react";
import {Alert,ScrollView,Text} from "react-native";
import {router} from "expo-router";
import {Button,Field,Heading,Screen,Surface} from "@/components/ui";
import {submitDealerApplication} from "@/services/dealerService";
import {colors} from "@/theme";

export default function DealerApplicationScreen(){
 const [businessName,setBusinessName]=useState("");const [businessAddress,setBusinessAddress]=useState("");const [phone,setPhone]=useState("");const [busy,setBusy]=useState(false);
 async function submit(){if(!businessName.trim()||!businessAddress.trim()||!phone.trim())return Alert.alert("Missing details","Complete all required fields.");if(!/^[6-9]\d{9}$/.test(phone.trim()))return Alert.alert("Contact number","Enter a valid 10-digit Indian mobile number.");try{setBusy(true);await submitDealerApplication({businessName,businessAddress,phone});Alert.alert("Application submitted","Your dealer request is waiting for Admin approval.",[{text:"Done",onPress:()=>router.back()}]);}catch(e){Alert.alert("Unable to submit",e instanceof Error?e.message:"Please try again.");}finally{setBusy(false);}}
 return <Screen><ScrollView showsVerticalScrollIndicator={false}><Heading title="Become an Aqua Flow dealer" subtitle="Tell us a little about your business. Our team will review your request."/><Surface style={{marginBottom:16}}><Text style={{color:colors.navy,fontWeight:"900",marginBottom:5}}>Wholesale access</Text><Text style={{color:colors.muted,fontSize:12,lineHeight:19}}>Approved dealers can browse wholesale prices and place bulk orders. Your account stays a customer account until Admin approves your application.</Text></Surface><Field label="BUSINESS NAME *" value={businessName} onChangeText={setBusinessName} placeholder="Your shop or business name"/><Field label="BUSINESS ADDRESS *" value={businessAddress} onChangeText={setBusinessAddress} placeholder="Registered business address"/><Field label="CONTACT NUMBER *" value={phone} onChangeText={setPhone} placeholder="10-digit mobile number" keyboardType="phone-pad"/><Button title="Submit dealer request" onPress={()=>void submit()} loading={busy}/></ScrollView></Screen>;
}
