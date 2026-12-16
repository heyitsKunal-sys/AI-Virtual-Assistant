import mongoose from "mongoose";
import Knowledge from "../Models/knowledge.model.js";
import KnowledgeVersion from "../Models/knowledgeVersion.model.js";
import { generateEmbedding } from "./embedding.service.js";


export async function storeKnowledge(
    userId,
    website,
    chunks,
    version
) {

    if (!chunks.length) return 0;

    const operations = chunks.map(chunk => ({

        updateOne: {

            filter: {
                userId,
                website,
                version,
                url: chunk.url,
                chunkIndex: chunk.chunkIndex
            },

            update: {
                $set: {
                    ...chunk,
                    userId,
                    website,
                    version
                }
            },

            upsert: true
        }
    }));

    await Knowledge.bulkWrite(operations);

    return chunks.length;
}


export async function activateKnowledgeVersion(
    userId,
    website,
    version,
    totalPages,
    totalChunks
) {

    return await KnowledgeVersion.findOneAndUpdate(

        {
            userId,
            website
        },

        {
            $set: {
                activeVersion: version,
                totalPages,
                totalChunks,
                indexedAt: new Date()
            }
        },

        {
            upsert: true,
            returnDocument: "after",
            runValidators: true
        }
    );
}


export async function getActiveKnowledgeVersion(
    userId,
    website
) {

    const record = await KnowledgeVersion.findOne({
        userId,
        website
    }).lean();

    return record?.activeVersion || null;
}


export async function cleanupOldKnowledge(
    userId,
    website,
    previousVersion
) {

    if (!previousVersion) return 0;

    const activeVersion = await getActiveKnowledgeVersion(
        userId,
        website
    );

    if (activeVersion === previousVersion) {
        return 0;
    }

    const result = await Knowledge.deleteMany({

        userId,
        website,
        version: previousVersion

    });

    return result.deletedCount;
}


export async function deleteKnowledgeVersion(
    userId,
    website,
    version
) {

    const activeVersion = await getActiveKnowledgeVersion(
        userId,
        website
    );

    if (activeVersion === version) {
        return 0;
    }

    const result = await Knowledge.deleteMany({
        userId,
        website,
        version
    });

    return result.deletedCount;
}


export async function searchKnowledge(
    userId,
    website,
    question,
    limit = 4
) {

    const activeVersion = await getActiveKnowledgeVersion(
        userId,
        website
    );

    if (!activeVersion) {
        return [];
    }

    const queryVector = await generateEmbedding(question);

    const results = await Knowledge.aggregate([

        {
            $vectorSearch: {

                index: "knowledge_vector_index",

                path: "embedding",

                queryVector,

                numCandidates: Math.max(100, limit * 20),

                limit,

                filter: {
                    userId: new mongoose.Types.ObjectId(userId),
                    website,
                    version: activeVersion
                }
            }
        },

        {
            $project: {
                _id: 0,
                title: 1,
                url: 1,
                content: 1,
                score: {
                    $meta: "vectorSearchScore"
                }
            }
        }

    ]);

    return results;
}
// Only published, tenant-scoped public pages can become indexed destinations.
export async function getIndexedRoutes(userId, website, version) {
    if (!version) return [];
    return Knowledge.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId), website, version } },
        { $group: { _id: "$url", title: { $first: "$title" } } },
        { $sort: { _id: 1 } },
        { $limit: 80 }
    ]);
}
