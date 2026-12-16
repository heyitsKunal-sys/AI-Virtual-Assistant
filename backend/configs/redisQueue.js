import IORedis from "ioredis";

export const createQueueConnection = (isWorker = false) => {

    if (!process.env.REDIS_URL) {
        throw new Error("REDIS_URL is not configured");
    }

    const connection = new IORedis(
        process.env.REDIS_URL,
        {
            maxRetriesPerRequest: isWorker ? null : 1,
            connectTimeout: 5000,
            enableOfflineQueue: isWorker
        }
    );

    connection.on("error", (error) => {
        console.error("Redis Queue Error:", error.message);
    });

    return connection;
};