import { canTrain } from "../services/domain.service.js";
import "dotenv/config";
import mongoose from "mongoose";
import { Worker } from "bullmq";

import connectDB from "../configs/connectDb.js";
import { createQueueConnection } from "../configs/redisQueue.js";
import { indexWebsite } from "../services/indexing.service.js";

await connectDB();

if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB connection is not ready");
}

const worker = new Worker(
    "website-indexing",

    async (job) => {

        const { userId, websiteUrl } = job.data;

        console.log(`Processing Job: ${job.id}`);

        if (!(await canTrain(userId, new URL(websiteUrl).origin))) throw new Error("Website authorization revoked or missing");
        await job.updateProgress(10);

        const result = await indexWebsite(
            userId,
            websiteUrl
        );

        await job.updateProgress(100);

        return result;
    },

    {
        connection: createQueueConnection(true),
        concurrency: 1
    }
);

worker.on("completed", (job) => {
    console.log(`Job ${job.id} completed`);
});

worker.on("failed", (job, error) => {
    console.error(
        `Job ${job?.id} failed:`,
        error.message
    );
});

worker.on("error", (error) => {
    console.error("Worker Error:", error.message);
});

const shutdown = async () => {
    await worker.close();
    await mongoose.disconnect();
    process.exit(0);
};

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

console.log("Website Indexing Worker Started");