import { Queue } from "bullmq";
import { createHash } from "node:crypto";
import { createQueueConnection } from "../configs/redisQueue.js";

export const indexingQueue = new Queue(
    "website-indexing",
    {
        connection: createQueueConnection(),

        defaultJobOptions: {

            attempts: 3,

            backoff: {
                type: "exponential",
                delay: 5000
            },

            removeOnComplete: {
                age: 86400,
                count: 1000
            },

            removeOnFail: {
                age: 604800,
                count: 1000
            }
        }
    }
);


// Generate a unique deduplication ID

function generateDeduplicationId(userId, website) {

    return createHash("sha256")
        .update(JSON.stringify({
            userId: String(userId),
            website
        }))
        .digest("hex");
}


// Add website indexing job

export async function addIndexingJob(userId, websiteUrl) {

    const website = new URL(websiteUrl).origin;

    const deduplicationId = generateDeduplicationId(
        userId,
        website
    );

    const job = await indexingQueue.add(

        "index-website",

        {
            userId: String(userId),
            websiteUrl
        },

        {
            deduplication: {
                id: deduplicationId
            }
        }
    );

    const status = await job.getState();

    return {
        jobId: job.id,
        status: status === "waiting" ? "queued" : status
    };
}