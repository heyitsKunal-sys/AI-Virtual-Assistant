import { securityHeaders, safeError } from "./Middleware/security.js";
import "dotenv/config";
import cors from "cors";
import express from "express";
import connectDB from "./configs/connectDb.js";
import assistantRouter from "./Routes/assistant.route.js";

const app = express();
app.disable("x-powered-by");
app.use(securityHeaders);

const PORT =
    process.env.ASSISTANT_PORT ||
    process.env.PORT ||
    8001;


const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);

if (Number.isInteger(proxyHops) && proxyHops > 0) {
    app.set("trust proxy", proxyHops);
}


app.use(express.json({ limit: "256kb" }));


app.get("/", (req, res) => {

    res.json({
        service: "assistant-api",
        status: "ok"
    });

});


app.use(

    "/api/assistant",

    cors({

        origin: "*",

        exposedHeaders: [
            "RateLimit",
            "RateLimit-Policy",
            "Retry-After",
            "X-Cache"
        ]

    }),

    (req, res, next) => {

        const path = req.path.toLowerCase();

        // Training is handled by the main backend only

        if (
            path === "/train" ||
            path.startsWith("/train/")
        ) {

            return res.status(404).json({
                success: false,
                message: "Endpoint not available on assistant service"
            });

        }

        next();
    },

    assistantRouter
);


app.use(safeError);
app.listen(PORT, () => {

    console.log(
        `Assistant service started on port ${PORT}`
    );

    connectDB();

});