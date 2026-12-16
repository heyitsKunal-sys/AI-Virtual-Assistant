import { dashboardOrigins, dashboardGuard, securityHeaders, safeError } from "./Middleware/security.js";
import "dotenv/config";
import express from "express";
import connectDB from "./configs/connectDb.js";
import authRouter from "./Routes/auth.route.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import userRouter from "./Routes/user.route.js";
import assistantRouter from "./Routes/assistant.route.js";
import billingRouter from "./Routes/billing.route.js";

const app = express();
app.disable("x-powered-by");
app.use(securityHeaders);


// Configure only after verifying trusted proxy topology

const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);

if (Number.isInteger(proxyHops) && proxyHops > 0) {
    app.set("trust proxy", proxyHops);
}


const privateCors = cors({

    origin: dashboardOrigins,

    credentials: true,

    exposedHeaders: [
        "RateLimit",
        "RateLimit-Policy",
        "Retry-After"
    ]

});


const publicCors = cors({

    origin: "*",

    exposedHeaders: [
        "RateLimit",
        "RateLimit-Policy",
        "Retry-After",
        "X-Cache"
    ]

});


app.use(express.json({ limit: "256kb" }));

app.use(cookieParser());


app.get("/", (req, res) => {
    res.json("Hello from Server");
});


app.use("/api/auth", privateCors, dashboardGuard, authRouter);

app.use("/api/user", privateCors, dashboardGuard, userRouter);

app.use("/api/billing", privateCors, dashboardGuard, billingRouter);


app.use(

    "/api/assistant",

    (req, res, next) => {

        const path = req.path.toLowerCase();

        if (
            path === "/train" ||
            path.startsWith("/train/")
        ) {
            return privateCors(req, res, () => dashboardGuard(req,res,next));
        }

        return publicCors(req, res, next);
    },

    assistantRouter
);


app.use(safeError);
const PORT = process.env.PORT;

app.listen(PORT, () => {

    console.log(`Server Started on Port ${PORT}`);

    connectDB();

});