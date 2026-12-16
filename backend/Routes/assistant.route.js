import express from "express";

import {
    askAssistant,
    getAssistantConfig
} from "../Controllers/assistant.controller.js";

import {
    trainWebsite,
    getIndexingStatus
} from "../Controllers/indexing.controller.js";

import { isAuth } from "../Middleware/isAuth.js";

import {
    askLimiter,
    assistantUsageLimiter,
    configLimiter,
    trainingLimiter,
    statusLimiter
} from "../Middleware/rateLimiter.js";

const assistantRouter = express.Router();


// Protected routes

assistantRouter.post(
    "/train",
    isAuth,
    trainingLimiter,
    trainWebsite
);

assistantRouter.get(
    "/train/status/:jobId",
    isAuth,
    statusLimiter,
    getIndexingStatus
);


// Public routes

assistantRouter.get(
    "/config/:userId",
    configLimiter,
    getAssistantConfig
);

assistantRouter.post(
    "/ask",
    askLimiter,
    assistantUsageLimiter,
    askAssistant
);

export default assistantRouter;