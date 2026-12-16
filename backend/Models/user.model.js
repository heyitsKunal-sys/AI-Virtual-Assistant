import mongoose from "mongoose";

const pageSchema = new mongoose.Schema(
    {
    name: String,

    path: String,

    keywords: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
)

const userSchema = new mongoose.Schema({
    domains: { type: [new mongoose.Schema({
        origin: { type: String, required: true },
        method: { type: String, enum: ['dns', 'meta'], required: true },
        token: { type: String, required: true },
        verifiedAt: { type: Date, default: null }
    }, { _id: false })], default: [] },
    name:{
        type:String,
        required:true
    },
    email:{
        type:String,
        required:true,
        unique:true
    },
    assistantName:{
        type:String,
        default:"ChatPlug"
    },
    businessName:{
        type:String,
        default:""
    },
    businessType:{
        type:String,
        default:""
    },
    businessDescription:{
        type:String,
        default:""
    },
    tone:{
        type:String,
        enum: [
        "friendly",
        "professional",
        "sales",
      ],
      default:"friendly"
    },
    theme:{
        type:String,
        enum:[
        "light",
        "dark",
        "glass",
        "neon",
      ],
      default:"dark"
    },
    enableVoice:{
        type:Boolean,
        default:true
    },
    pages:{
        type:[pageSchema],
        default:[]
    },
    enableNavigation:{
        type:Boolean,
        default:true
    },
    provider:{
        type:String,
        enum:["gemini","openai","groq"],
        default:"gemini"
    },
    geminiApiKey:{
        type:String,
        default:""
    },
    openAiApiKey:{
        type:String,
        default:""
    },
    groqApiKey:{
        type:String,
        default:""
    },
    providerStatus:{
        type:String,
        enum:[
        "active",
        "quota_exceeded",
        "invalid",
        ]
    },
    geminiStatus:{
        type:String,
        enum:[
        "active",
        "quota_exceeded",
        "invalid",
      ],
      default:"active"
    },
    totalMessages:{
        type:Number,
        default:0
    },
    plan:{
        type:String,
        enum:["free","pro"],
        default:"free"
    },
    requestLimit: {
      type: Number,
      default: 200,
    },

    proExpiresAt: {
      type: Date,
      default: null,
    },

    isSetupComplete:{
        type:Boolean,
        default:false
    }

},{timestamps:true})


const User = mongoose.model("User" ,userSchema)

export default User