import { createClient } from "redis";

let client;
let connectionPromise = null;

export async function getRateLimitRedisClient() {

    if (!process.env.REDIS_URL) {
        throw new Error("REDIS_URL is not configured");
    }

    if (!client) {

        client = createClient({

            url: process.env.REDIS_URL,

            disableOfflineQueue: true,

            socket: {
                connectTimeout: 5000
            }

        });

        client.on("error", (error) => {
            console.error(
                "Rate Limit Redis Error:",
                error.message
            );
        });

        client.on("ready", () => {
            console.log("Rate Limit Redis Connected");
        });

        client.on("reconnecting", () => {
            console.log("Rate Limit Redis Reconnecting...");
        });
    }

    // Return immediately if Redis is ready

    if (client.isReady) {
        return client;
    }

    // Wait for an existing connection attempt

    if (connectionPromise) {
        await connectionPromise;
    }

    // Otherwise, establish a new connection

    else if (!client.isOpen) {

        connectionPromise = client.connect()
            .finally(() => {
                connectionPromise = null;
            });

        await connectionPromise;
    }

    if (!client.isReady) {
        throw new Error("Rate Limit Redis is not ready");
    }

    return client;
}


export async function sendRateLimitCommand(...args) {

    const redis = await getRateLimitRedisClient();

    return redis.sendCommand(args);
}