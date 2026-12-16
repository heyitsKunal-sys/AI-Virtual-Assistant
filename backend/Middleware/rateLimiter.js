import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";

import {
    sendRateLimitCommand
} from "../configs/redisRateLimit.js";


function createLimiter({

    prefix,
    windowMs,
    limit,
    message,
    keyGenerator

}) {

    return rateLimit({

        windowMs,

        limit,

        standardHeaders: "draft-7",

        legacyHeaders: false,

        passOnStoreError: false,

        store: new RedisStore({

            sendCommand: (...args) =>
                sendRateLimitCommand(...args),

            prefix: `chatplug:ratelimit:${prefix}:`

        }),

        keyGenerator: keyGenerator ||
            ((req) => ipKeyGenerator(req.ip)),

        handler: (req, res) => {

            return res.status(429).json({

                success: false,

                message,

                retryAfter: res.getHeader("Retry-After")

            });
        }

    });
}


// Assistant requests per visitor IP

export const askLimiter = createLimiter({

    prefix: "ask",

    windowMs: 60 * 1000,

    limit: 30,

    message: "Too many requests. Please try again shortly."

});


// Additional assistant-wide protection

export const assistantUsageLimiter = createLimiter({

    prefix: "assistant-usage",

    windowMs: 60 * 1000,

    limit: 120,

    message: "This assistant is receiving too many requests.",

    keyGenerator: (req) => {

        const userId = req.body?.userId;

        if (
            typeof userId === "string" &&
            /^[a-fA-F0-9]{24}$/.test(userId)
        ) {
            return userId.toLowerCase();
        }

        return ipKeyGenerator(req.ip);
    }

});


// Assistant configuration

export const configLimiter = createLimiter({

    prefix: "config",

    windowMs: 60 * 1000,

    limit: 60,

    message: "Too many configuration requests."

});


// Website training per authenticated user

export const trainingLimiter = createLimiter({

    prefix: "training",

    windowMs: 15 * 60 * 1000,

    limit: 3,

    message: "Training limit reached. Please try again later.",

    keyGenerator: (req) => String(req.userId)

});


// Website indexing status polling

export const statusLimiter = createLimiter({

    prefix: "training-status",

    windowMs: 60 * 1000,

    limit: 60,

    message: "Too many status requests.",

    keyGenerator: (req) => String(req.userId)

});
export const loginLimiter = createLimiter({prefix:"login",windowMs:600000,limit:20,message:"Too many login attempts"});
export const domainLimiter = createLimiter({prefix:"domain",windowMs:600000,limit:20,message:"Too many domain requests",keyGenerator:req=>String(req.userId)});
export const billingLimiter = createLimiter({prefix:"billing",windowMs:600000,limit:20,message:"Too many billing requests",keyGenerator:req=>String(req.userId)});
