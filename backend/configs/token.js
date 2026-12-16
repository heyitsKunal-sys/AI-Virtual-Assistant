import jwt from "jsonwebtoken";
export const genToken = async userId => jwt.sign({userId:String(userId)},process.env.JWT_SECRET,{algorithm:"HS256",expiresIn:"7d",issuer:"chatplug",audience:"chatplug-dashboard"});
