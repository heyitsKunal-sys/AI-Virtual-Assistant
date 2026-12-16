import { searchKnowledge } from "./vector.service.js";

export async function retrieveWebsiteContext(
    userId,
    websiteUrl,
    question
) {
    try {

        if (!userId || !websiteUrl || !question?.trim()) {
            return "";
        }

        const website = new URL(websiteUrl).origin;

        const results = await searchKnowledge(
            userId,
            website,
            question,
            8
        );

        const relevantResults = results.filter(
            item => item.score >= 0.60
        );

        if (!relevantResults.length) {
            return "";
        }

        return relevantResults.map((item, index) => {

            return `
Source ${index + 1}
Title: ${item.title}
URL: ${item.url}
Content: ${item.content}
            `.trim();

        }).join("\n\n");

    } catch (error) {

        console.error("RAG Retrieval Error:", error.message);

        return "";
    }
}