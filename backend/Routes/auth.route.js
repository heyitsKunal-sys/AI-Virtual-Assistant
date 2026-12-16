import { loginLimiter } from "../Middleware/rateLimiter.js";
import express from "express"
import { googleAuth, logOut } from "../Controllers/auth.controller.js"

const authRouter = express.Router()

authRouter.post("/google", loginLimiter, googleAuth)
authRouter.post("/logout", logOut)


export default authRouter