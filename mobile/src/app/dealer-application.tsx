import React,{useEffect,useState} from "react";
import {ActivityIndicator,Alert,ScrollView,Text} from "react-native";
import {router} from "expo-router";
import {Button,Field,Heading,Screen,Surface} from "@/components/ui";
import {getMyDealerApplication,submitDealerApplication,type DealerApplicationStatus} from "@/services/dealerService";
import {colors} from "@/theme";

export default function DealerApplicationScreen(){
 const [businessName,setBusinessName]=useState("");
 const [businessAddress,setBusinessAddress]=useState("");
 const [phone,setPhone]=useState("");
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [application,setApplication]=useState<DealerApplicationStatus|null>(null);

 useEffect(()=>{
  let active=true;
  getMyDealerApplication()
   .then(value=>{if(active)setApplication(value);})
   .catch(error=>console.warn("Unable to load dealer application",error))
   .finally(()=>{if(active)setLoading(false);});
  return ()=>{active=false;};
 },[]);

 async function submit(){
  if(!businessName.trim()||!businessAddress.trim()||!phone.trim())return Alert.alert("Missing details","Complete all required fields.");
  if(!/^[6-9][0-9]{9}$/.test(phone.trim()))return Alert.alert("Contact number","Enter a valid 10-digit Indian mobile number.");
  try{
   setBusy(true);
   await submitDealerApplication({businessName,businessAddress,phone});
   Alert.alert("Application submitted","Your new dealer request is waiting for Admin approval.",[{text:"Done",onPress:()=>router.back()}]);
  }catch(error){
   Alert.alert("Unable to submit",error instanceof Error?error.message:"Please try again.");
  }finally{setBusy(false);}
 }

 if(loading)return <Screen><ActivityIndicator color={colors.blue}/></Screen>;

 if(application?.status==="pending"){
  return <Screen><Heading title="Dealer application status" subtitle="Your request is currently under review."/>
   <Surface style={{marginBottom:16,borderWidth:1,borderColor:"#F5D79B",backgroundColor:"#FFFAEB"}}>
    <Text style={{color:"#9A6500",fontWeight:"900",fontSize:15}}>Application pending</Text>
    <Text style={{color:colors.muted,fontSize:12,lineHeight:19,marginTop:7}}>Your application for {application.businessName} has been submitted successfully. Our Admin team will review it. You will receive a notification when a decision is made.</Text>
   </Surface>
   <Button title="Back to profile" onPress={()=>router.back()} secondary/>
  </Screen>;
 }

 return <Screen><ScrollView showsVerticalScrollIndicator={false}>
  <Heading title={application?.status==="rejected"?"Apply again to become a dealer":"Become an Aqua Flow dealer"} subtitle="Tell us a little about your business. Our team will review your request."/>
  {application?.status==="rejected"&&<Surface style={{marginBottom:16,borderWidth:1,borderColor:"#F3C7C7",backgroundColor:"#FFF5F5"}}>
   <Text style={{color:"#B42318",fontWeight:"900",fontSize:14}}>Your previous application was rejected</Text>
   <Text style={{color:colors.muted,fontSize:12,lineHeight:19,marginTop:6}}>You can make another attempt. Please review your business information and submit a new application for Admin review.</Text>
  </Surface>}
  <Surface style={{marginBottom:16}}>
   <Text style={{color:colors.navy,fontWeight:"900",marginBottom:5}}>Wholesale access</Text>
   <Text style={{color:colors.muted,fontSize:12,lineHeight:19}}>Approved dealers can browse wholesale prices and place bulk orders. Your account remains a customer account until Admin approves your application.</Text>
  </Surface>
  <Field label="BUSINESS NAME *" value={businessName} onChangeText={setBusinessName} placeholder="Your shop or business name"/>
  <Field label="BUSINESS ADDRESS *" value={businessAddress} onChangeText={setBusinessAddress} placeholder="Registered business address"/>
  <Field label="CONTACT NUMBER *" value={phone} onChangeText={setPhone} placeholder="10-digit mobile number" keyboardType="phone-pad"/>
  <Button title={busy?"Submitting…":"Submit dealer request"} onPress={()=>void submit()} loading={busy}/>
 </ScrollView></Screen>;
}
