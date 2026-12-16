import { domainLimiter } from "../Middleware/rateLimiter.js";
import express from "express"
import { isAuth } from "../Middleware/isAuth.js"
import { getCurrentUser, saveAssistant, registerDomain, confirmDomain, removeDomain } from "../Controllers/user.controller.js"

const userRouter = express.Router()


userRouter.get("/current-user" , isAuth , getCurrentUser)
userRouter.post("/save-assistant" , isAuth , saveAssistant)

userRouter.post('/domains/register', isAuth, domainLimiter, registerDomain);
userRouter.post('/domains/verify', isAuth, domainLimiter, confirmDomain);
userRouter.post('/domains/remove', isAuth, domainLimiter, removeDomain);
export default userRouter