import "dotenv/config";
import cors from "cors";
import express from "express";
import connectDB from "./configs/connectDb.js";
import assistantRouter from "./Routes/assistant.route.js";

const app = express();
const PORT =
    process.env.ASSISTANT_PORT ||
    process.env.PORT ||
    8001;

app.use(express.json());
app.get("/", (req, res) => {
    res.json({
        service: "assistant-api",
        status: "ok",
    });
});
app.use(
    "/api/assistant",
    cors({ origin: "*" }),
    assistantRouter
);

app.listen(PORT, () => {
    console.log(`Assistant service started on port ${PORT}`);
    connectDB();
});
