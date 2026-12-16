import { pipeline } from "@huggingface/transformers";

let embeddingPipeline = null;

async function getEmbeddingPipeline() {

    if (!embeddingPipeline) {

        embeddingPipeline = pipeline(
            "feature-extraction",
            "Xenova/all-MiniLM-L6-v2",
            {
                dtype: "q8"
            }
        );
    }

    return await embeddingPipeline;
}

export async function generateEmbedding(text) {

    if (!text?.trim()) {
        throw new Error("Text is required");
    }

    const extractor = await getEmbeddingPipeline();

    const output = await extractor(text, {
        pooling: "mean",
        normalize: true
    });

    return Array.from(output.data);
}

export async function embedChunks(chunks) {

    const results = [];

    for (const chunk of chunks) {

        const embedding = await generateEmbedding(
            chunk.content
        );

        results.push({
            ...chunk,
            embedding
        });
    }

    return results;
}