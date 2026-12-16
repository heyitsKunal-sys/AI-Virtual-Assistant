import { razorpay } from "../configs/razorpay.js";
import Billing from "../Models/billing.model.js";
import crypto from "node:crypto";
import mongoose from "mongoose";
import User from "../Models/user.model.js";
import { publicUser } from "../utils/publicUser.js";
export const createOrder = async (req,res)=>{
 if(req.body?.plan!=="pro")return res.status(400).json({message:"Invalid plan"});
 try {const order=await razorpay.orders.create({amount:69900,currency:"INR",receipt:crypto.randomUUID()});await Billing.create({userId:req.userId,amount:699,plan:"pro",orderId:order.id});return res.json({success:true,order});}catch{return res.status(500).json({success:false,message:"Order creation failed"});}
};
export const verifyBilling = async(req,res)=>{
 const {razorpay_order_id:orderId,razorpay_payment_id:paymentId,razorpay_signature:signature}=req.body||{};
 if(typeof orderId!=="string" || !/^order_[a-zA-Z0-9]{1,80}$/.test(orderId)||typeof paymentId!=="string"||!/^pay_[a-zA-Z0-9]{1,80}$/.test(paymentId)||typeof signature!=="string"||! /^[a-f0-9]{64}$/i.test(signature))return res.status(400).json({success:false,message:"Invalid payment details"});
 try {
 const expected=crypto.createHmac("sha256",process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest();
 if(!crypto.timingSafeEqual(expected,Buffer.from(signature,"hex")))return res.status(400).json({success:false,message:"Invalid payment signature"});
 const bill=await Billing.findOne({orderId,userId:req.userId,plan:"pro",amount:699});
 if(!bill)return res.status(404).json({success:false,message:"Order not found"});
 if(bill.status==="paid")return res.status(409).json({success:false,message:"Order already redeemed"});
 const payment=await razorpay.payments.fetch(paymentId);
 if(payment.order_id!==orderId||payment.amount!==69900||payment.currency!=="INR"||payment.status!=="captured")return res.status(400).json({success:false,message:"Payment not captured or mismatched"});
 const session=await mongoose.startSession();let user;
 try {await session.withTransaction(async()=>{const claimed=await Billing.findOneAndUpdate({_id:bill._id,status:"created",userId:req.userId},{$set:{status:"paid",paymentId}},{session,returnDocument:"after"});if(!claimed)throw Error("Already redeemed");user=await User.findByIdAndUpdate(req.userId,[{$set:{plan:"pro",proExpiresAt:{$add:[{$max:[{$ifNull:["$proExpiresAt",new Date()]},new Date()]},90*86400000]}}}],{session,returnDocument:"after"});if(!user)throw Error("Missing user");});}finally{await session.endSession();}
 return res.json({success:true,user:publicUser(user)});
 }catch{return res.status(500).json({success:false,message:"Payment verification failed"});}
};
