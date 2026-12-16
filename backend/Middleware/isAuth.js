import jwt from "jsonwebtoken"

export const isAuth = async (req,res,next) => {
    try {
        const token = req.cookies?.token

        if(!token){
            return res.status(401).json({message:"Authentication required"})
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured")
        }

        try {
            const verifyToken = jwt.verify(token,process.env.JWT_SECRET,{algorithms:["HS256"],issuer:"chatplug",audience:"chatplug-dashboard"})
            if (!/^[a-f0-9]{24}$/i.test(verifyToken.userId || "")) return res.status(401).json({message:"Invalid session"});
            req.userId = verifyToken.userId
        } catch (error) {
            if (["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(error.name)) {
                return res.status(401).json({message:"Invalid or expired authentication token"})
            }
            throw error
        }
        next()
    } catch (error) {
            console.log(error)
         return res.status(500).json({message:"Authentication failed"})
    }
}