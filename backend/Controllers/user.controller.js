import { publicUser } from "../utils/publicUser.js";
import { normalizeOrigin, createVerificationToken, verifyDomain } from "../services/domain.service.js";
import User from "../Models/user.model.js"


export const getCurrentUser = async (req,res) => {
    try {
        const user = await User.findById(req.userId)
        if(!user){
            return res.status(404).json({message:"Failed to get current user"})
        }
        return res.status(200).json(publicUser(user))
    } catch (error) {
        console.log(error)
         return res.status(500).json({message:"Unable to load user"})
    }
}


export const saveAssistant = async (req,res) => {
    try {
        const {
        assistantName,
        businessName,
        businessType,
        businessDescription,
        tone,
        theme,
        provider,
        geminiApiKey,
        openAiApiKey,
        groqApiKey,
        pages,
        } = req.body || {}

        const user = await User.findById(req.userId)
        if(!user){
            return res.status(404).json({message:"Failed to get current user"})
        }
        if (![assistantName,businessName,businessType,businessDescription].every(v=>typeof v==="string" && v.trim() && v.length<=4000) || !["friendly","professional","sales"].includes(tone) || !["light","dark","glass","neon"].includes(theme) || !["gemini","openai","groq"].includes(provider) || ![geminiApiKey,openAiApiKey,groqApiKey].every(v=>v===undefined || typeof v==="string" && v.length<=4096) || !Array.isArray(pages) || pages.length>80 || !pages.every(v=>v && typeof v.name==="string" && v.name.length<=120 && typeof v.path==="string" && v.path.length<=500 && Array.isArray(v.keywords) && v.keywords.length<=30 && v.keywords.every(k=>typeof k==="string" && k.length<=100))) return res.status(400).json({message:"Invalid assistant configuration"});
        user.assistantName = assistantName;
        user.businessName = businessName;
        user.businessType = businessType;
        user.businessDescription = businessDescription;
        user.tone = tone;
        user.theme = theme;
        user.provider = provider || "gemini";

        if(geminiApiKey){
            user.geminiApiKey = geminiApiKey;
        }

        if(openAiApiKey){
            user.openAiApiKey = openAiApiKey;
        }

        if(groqApiKey){
            user.groqApiKey = groqApiKey;
        }

        user.providerStatus = "active";
        user.geminiStatus = "active";
        user.pages = pages || [];

        user.isSetupComplete = true
        await user.save()

        return res.status(200).json({ message:
          "Assistant saved successfully",
        user:publicUser(user)})
    } catch (error) {
        return res.status(500).json({message:"Unable to save assistant"})
    }
}



export const registerDomain = async (req,res) => {
    try {
        const { websiteUrl, method } = req.body || {};
        let origin;
        try { origin = normalizeOrigin(websiteUrl); } catch { return res.status(400).json({message:'Invalid public website URL'}); }
        if (!['dns','meta'].includes(method)) return res.status(400).json({message:'Invalid verification method'});
        const record = {origin, method, token:createVerificationToken(), verifiedAt:null};
        const user = await User.findOneAndUpdate({_id:req.userId, 'domains.origin':{$ne:origin}, $expr:{$lt:[{$size:{$ifNull:['$domains',[]]}},10]}}, {$push:{domains:record}}, {returnDocument:'after'}).select('domains');
        if (!user) return res.status(409).json({message:'Website already registered or 10 website limit reached'});
        return res.json({domains:user.domains});
    } catch { return res.status(500).json({message:'Registration failed'}); }
};
export const confirmDomain = async (req,res) => {
    try {
        const user = await User.findById(req.userId).select('domains');
        const record = user?.domains.find(d=>d.origin===req.body?.origin);
        if (!record) return res.status(404).json({message:'Website not registered'});
        let verified = false;
        try { verified = await verifyDomain(record); } catch { /* DNS or HTTP unavailable */ }
        if (!verified) return res.status(400).json({message:'Verification record not found or website unavailable'});
        const updated = await User.findOneAndUpdate({_id:req.userId, domains:{$elemMatch:{origin:record.origin,token:record.token}}}, {$set:{'domains.$.verifiedAt':new Date()}}, {returnDocument:'after'}).select('domains');
        if (!updated) return res.status(409).json({message:'Registration changed; retry'});
        return res.json({domains:updated.domains});
    } catch { return res.status(500).json({message:'Verification failed'}); }
};
export const removeDomain = async (req,res) => {
    try {
        const user = await User.findByIdAndUpdate(req.userId, {$pull:{domains:{origin:req.body?.origin || ''}}}, {returnDocument:'after'}).select('domains');
        if (!user) return res.status(404).json({message:'User not found'});
        return res.json({domains:user.domains});
    } catch { return res.status(500).json({message:'Removal failed'}); }
};
