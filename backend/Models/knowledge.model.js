import mongoose from "mongoose";

const knowledgeSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true
    },

    website: {
        type: String,
        required: true
    },

    version: {
        type: String,
        required: true
    },

    url: {
        type: String,
        required: true
    },

    title: {
        type: String
    },

    content: {
        type: String,
        required: true
    },

    chunkIndex: {
        type: Number,
        required: true
    },

    embedding: {
        type: [Number],
        required: true,
        validate: {
            validator: value => value.length === 384,
            message: "Embedding must have 384 dimensions"
        }
    },

    crawledAt: {
        type: Date,
        default: Date.now
    }

}, {
    timestamps: true,
    collection: "knowledge"
});

knowledgeSchema.index(
    {
        userId: 1,
        website: 1,
        version: 1,
        url: 1,
        chunkIndex: 1
    },
    { unique: true }
);

const Knowledge = mongoose.model(
    "Knowledge",
    knowledgeSchema
);

export default Knowledge;