import { randomUUID } from "node:crypto";

import { crawlWebsite } from "./crawler.service.js";
import { chunkPages } from "./chunking.service.js";
import { embedChunks } from "./embedding.service.js";

import {
    storeKnowledge,
    activateKnowledgeVersion,
    getActiveKnowledgeVersion,
    cleanupOldKnowledge,
    deleteKnowledgeVersion
} from "./vector.service.js";


export async function indexWebsite(userId, websiteUrl) {

    const startTime = Date.now();

    const version = randomUUID();

    let website = null;
    let activated = false;

    try {

        // 1. Crawl website

        console.log("Starting website crawl...");

        const result = await crawlWebsite(websiteUrl);

        website = result.website;

        if (!result.pages.length) {
            throw new Error("No website content found");
        }


        // 2. Split content

        console.log("Creating chunks...");

        const chunks = await chunkPages(result.pages);

        if (!chunks.length) {
            throw new Error("No valid chunks generated");
        }


        // 3. Generate embeddings

        console.log("Generating embeddings...");

        const embeddedChunks = await embedChunks(chunks);


        // 4. Get previous knowledge version

        const previousVersion = await getActiveKnowledgeVersion(
            userId,
            website
        );


        // 5. Store new knowledge version

        console.log("Storing new knowledge version:", version);

        const storedChunks = await storeKnowledge(
            userId,
            website,
            embeddedChunks,
            version
        );


        // 6. Activate new knowledge version

        await activateKnowledgeVersion(
            userId,
            website,
            version,
            result.totalPages,
            storedChunks
        );

        activated = true;


        // 7. Remove previous knowledge version

        let deletedChunks = 0;

        try {

            deletedChunks = await cleanupOldKnowledge(
                userId,
                website,
                previousVersion
            );

        } catch (cleanupError) {

            console.error(
                "Old knowledge cleanup failed:",
                cleanupError.message
            );
        }

        console.log("Old chunks removed:", deletedChunks);


        return {

            success: true,

            website,

            version,

            totalPages: result.totalPages,

            totalChunks: chunks.length,

            storedChunks,

            deletedChunks,

            duration:
                `${((Date.now() - startTime) / 1000).toFixed(2)} seconds`
        };

    } catch (error) {

        // Remove partially stored knowledge if indexing fails

        if (website && !activated) {

            try {

                await deleteKnowledgeVersion(
                    userId,
                    website,
                    version
                );

            } catch (cleanupError) {

                console.error(
                    "Rollback cleanup failed:",
                    cleanupError.message
                );
            }
        }

        console.error("Website indexing failed:", error.message);

        throw error;
    }
}