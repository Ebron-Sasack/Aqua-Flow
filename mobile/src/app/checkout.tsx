import React,{useState} from "react";
import {Alert,Linking,ScrollView,Text,TouchableOpacity} from "react-native";
import {router} from "expo-router";
import {Button,Field,Screen,Surface,Heading} from "@/components/ui";
import {useCart} from "@/context/CartContext";
import {createCustomerOrder,type ShippingAddress} from "@/services/customerService";
import {createPaymentLink,verifyPayment} from "@/services/paymentService";
import {useAuth} from "@/context/AuthContext";
import {colors} from "@/theme";

export default function CheckoutScreen(){
 const {items,subtotal,clear}=useCart();const {userProfile}=useAuth();const dealer=userProfile?.role==="dealer";
 const [fullName,setFullName]=useState(userProfile?.displayName||"");const [phone,setPhone]=useState("");const [line1,setLine1]=useState("");const [line2,setLine2]=useState("");const [city,setCity]=useState("");const [state,setState]=useState("Tamil Nadu");const [postalCode,setPostalCode]=useState("");
 const [paymentMethod,setPaymentMethod]=useState<"cod"|"online">(dealer?"online":"cod");const [busy,setBusy]=useState(false);const [pendingOrderId,setPendingOrderId]=useState("");
 const shippingAddress:ShippingAddress={fullName,phone,line1,line2,city,state,postalCode};
 function validate(){if(!items.length)return "Your cart is empty.";if(!fullName.trim()||!phone.trim()||!line1.trim()||!city.trim()||!state.trim()||!postalCode.trim())return "Complete all required delivery address fields.";if(!/^[6-9]\d{9}$/.test(phone.trim()))return "Enter a valid 10-digit Indian mobile number.";if(!/^\d{6}$/.test(postalCode.trim()))return "Enter a valid 6-digit PIN code.";return "";}
 async function submit(){const issue=validate();if(issue)return Alert.alert("Check your details",issue);if(dealer&&paymentMethod!=="online")return Alert.alert("Payment method","Dealer orders require online payment.");
 try{setBusy(true);if(paymentMethod==="cod"){const result=await createCustomerOrder({items:items.map(({product,quantity})=>({productId:product.id,quantity})),shippingAddress,paymentMethod:"cod"});clear();Alert.alert("Order confirmed",result.message||`Order ID: ${result.orderId}`,[{text:"View orders",onPress:()=>router.replace("/(tabs)/orders")}]);}
 else{const result=await createPaymentLink(items.map(({product,quantity})=>({productId:product.id,quantity})),shippingAddress);setPendingOrderId(result.orderId);await Linking.openURL(result.paymentUrl);Alert.alert("Complete your payment","Finish the Razorpay checkout in your browser. Return here and tap Verify payment.");}}
 catch(e){Alert.alert("Checkout unavailable",e instanceof Error?e.message:"Unable to place your order.");}finally{setBusy(false);}}
 async function verify(){if(!pendingOrderId)return;try{setBusy(true);const result=await verifyPayment(pendingOrderId);if(result.success){clear();setPendingOrderId("");Alert.alert("Payment verified",result.message,[{text:"View orders",onPress:()=>router.replace("/(tabs)/orders")}]);}else{Alert.alert("Payment not confirmed",result.message||"Please finish the payment and try again.");}}catch(e){Alert.alert("Verification failed",e instanceof Error?e.message:"Try again shortly.");}finally{setBusy(false);}}
 return <Screen><ScrollView showsVerticalScrollIndicator={false}>
 <Heading title="Delivery details" subtitle="Where should we deliver your Aqua Flow order?"/>
 <Field label="FULL NAME *" value={fullName} onChangeText={setFullName} placeholder="Recipient name"/>
 <Field label="MOBILE NUMBER *" value={phone} onChangeText={setPhone} placeholder="10-digit mobile number" keyboardType="phone-pad"/>
 <Field label="ADDRESS LINE 1 *" value={line1} onChangeText={setLine1} placeholder="Door no., street, area"/>
 <Field label="ADDRESS LINE 2" value={line2} onChangeText={setLine2} placeholder="Landmark (optional)"/>
 <Field label="CITY *" value={city} onChangeText={setCity} placeholder="City"/>
 <Field label="STATE *" value={state} onChangeText={setState} placeholder="State"/>
 <Field label="PINCODE *" value={postalCode} onChangeText={setPostalCode} placeholder="6-digit pincode" keyboardType="number-pad"/>
 <Surface style={{marginBottom:16}}><Text style={{color:colors.navy,fontWeight:"900",marginBottom:10}}>Payment method</Text>
 {!dealer&&<TouchableOpacity onPress={()=>setPaymentMethod("cod")} style={{paddingVertical:9}}><Text style={{color:paymentMethod==="cod"?colors.blue:colors.muted,fontWeight:"800"}}>{paymentMethod==="cod"?"●":"○"}  Cash on Delivery</Text></TouchableOpacity>}
 <TouchableOpacity onPress={()=>setPaymentMethod("online")} style={{paddingVertical:9}}><Text style={{color:paymentMethod==="online"?colors.blue:colors.muted,fontWeight:"800"}}>{paymentMethod==="online"?"●":"○"}  Online payment · Razorpay test mode</Text></TouchableOpacity>
 {dealer&&<Text style={{color:colors.muted,fontSize:10,marginTop:5}}>Dealer orders support online payment only.</Text>}
 </Surface>
 <Surface style={{marginBottom:16}}><Text style={{color:colors.muted}}>Cart subtotal</Text><Text style={{color:colors.navy,fontSize:22,fontWeight:"900",marginTop:5}}>₹{subtotal.toLocaleString("en-IN")}</Text><Text style={{color:colors.muted,fontSize:10,marginTop:5}}>Final price and stock are verified by the server.</Text></Surface>
 {pendingOrderId?<><Button title="Verify payment" onPress={()=>void verify()} loading={busy}/><Text style={{color:colors.muted,fontSize:10,textAlign:"center",marginTop:8}}>Order #{pendingOrderId.slice(0,9)} is waiting for payment confirmation.</Text></>:<Button title={busy?"Please wait…":paymentMethod==="cod"?"Place COD order":"Continue to Razorpay"} onPress={()=>void submit()} loading={busy}/>}
 <Text style={{color:colors.muted,fontSize:10,textAlign:"center",marginVertical:15}}>Never close the app before payment verification is complete.</Text>
 </ScrollView></Screen>;
}
