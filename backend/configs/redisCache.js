import { createClient } from "redis";

const RESPONSE_CACHE_TTL_SECONDS = 300;

let client;
let missingUrlWarningShown = false;

const getRedisClient = () => {
    if (!process.env.REDIS_URL) {
        if (!missingUrlWarningShown) {
            console.warn("REDIS_URL is not set; AI response caching is disabled.");
            missingUrlWarningShown = true;
        }

        return null;
    }

    if (!client) {
        client = createClient({
            url: process.env.REDIS_URL,
            disableOfflineQueue: true,
            socket: {
                connectTimeout: 1000,
            },
        });

        client.on("error", (error) => {
            console.error("Redis client error:", error.message);
        });

        client.connect().catch((error) => {
            console.error("Redis connection failed:", error.message);
        });
    }

    return client.isReady ? client : null;
};

export const getCachedAssistantResponse = async (key) => {
    const redis = getRedisClient();

    if (!redis) {
        return null;
    }

    try {
        return await redis.get(key);
    } catch (error) {
        console.error("Redis response cache read failed:", error.message);
        return null;
    }
};

export const cacheAssistantResponse = async (key, response) => {
    const redis = getRedisClient();

    if (!redis) {
        return;
    }

    try {
        await redis.set(key, response, {
            EX: RESPONSE_CACHE_TTL_SECONDS,
        });
    } catch (error) {
        console.error("Redis response cache write failed:", error.message);
    }
};
