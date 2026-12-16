import mongoose from "mongoose";

const knowledgeVersionSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },

    website: {
        type: String,
        required: true
    },

    activeVersion: {
        type: String,
        required: true
    },

    totalPages: {
        type: Number,
        default: 0
    },

    totalChunks: {
        type: Number,
        default: 0
    },

    indexedAt: {
        type: Date,
        default: Date.now
    }

}, {
    timestamps: true,
    collection: "knowledge_versions"
});

knowledgeVersionSchema.index(
    {
        userId: 1,
        website: 1
    },
    { unique: true }
);

const KnowledgeVersion = mongoose.model(
    "KnowledgeVersion",
    knowledgeVersionSchema
);

export default KnowledgeVersion;