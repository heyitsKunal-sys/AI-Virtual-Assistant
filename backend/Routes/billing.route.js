import { billingLimiter } from "../Middleware/rateLimiter.js";
import express from "express"
import { isAuth } from "../Middleware/isAuth.js"
import { createOrder, verifyBilling } from "../Controllers/billing.controller.js"


const billingRouter = express.Router()


billingRouter.post("/order" , isAuth, billingLimiter, createOrder)
billingRouter.post("/verify", isAuth, billingLimiter, verifyBilling)

export default billingRouter