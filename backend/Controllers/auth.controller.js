import axios from "axios";
import { genToken } from "../configs/token.js";
import User from "../Models/user.model.js";
import { publicUser } from "../utils/publicUser.js";
const cookieOptions = () => ({ httpOnly:true, secure:process.env.NODE_ENV === "production", sameSite:process.env.NODE_ENV === "production" ? "none" : "lax", path:"/" });
export const googleAuth = async (req,res) => {
  const { idToken } = req.body || {};
  if(typeof idToken !== "string" || idToken.length > 12000 || !idToken) return res.status(400).json({message:"Identity token required"});
  if(!process.env.FIREBASE_WEB_API_KEY || !process.env.FIREBASE_PROJECT_ID) return res.status(503).json({message:"Authentication not configured"});
  let identity;
  try {
    const {data} = await axios.post("https://identitytoolkit.googleapis.com/v1/accounts:lookup", {idToken}, {params:{key:process.env.FIREBASE_WEB_API_KEY},timeout:8000,maxRedirects:0});
    identity = data.users?.[0];
    const claims = JSON.parse(Buffer.from(idToken.split(".")[1],"base64url").toString());
    if(claims.aud !== process.env.FIREBASE_PROJECT_ID || claims.iss !== `https://securetoken.google.com/${process.env.FIREBASE_PROJECT_ID}` || claims.sub !== identity?.localId || claims.firebase?.sign_in_provider !== "google.com" || !identity?.emailVerified || identity.disabled || !identity.email || claims.exp <= Date.now()/1000) throw Error("Invalid identity");
  } catch { return res.status(401).json({message:"Invalid Google identity"}); }
  try {
    const user = await User.findOneAndUpdate({email:identity.email},{$setOnInsert:{name:identity.displayName || identity.email,email:identity.email}},{upsert:true,returnDocument:"after",setDefaultsOnInsert:true});
    res.cookie("token",await genToken(user._id),{...cookieOptions(),maxAge:7*86400000});
    return res.json(publicUser(user));
  } catch { return res.status(500).json({message:"Login failed"}); }
};
export const logOut = (req,res) => {res.clearCookie("token",cookieOptions());return res.json({message:"Logged out"});};
