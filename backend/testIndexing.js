import "dotenv/config";
import mongoose from "mongoose";
import { indexWebsite } from "./services/indexing.service.js";
import { searchKnowledge } from "./services/vector.service.js";

try {

    await mongoose.connect(process.env.MONGODB_URL);

    console.log("MongoDB connected");

    const userId = "6ab1257e48dad96d327e5a32";
    const website = "https://example.com";

    const result = await indexWebsite(userId, website);

    console.log("Indexing Result:", result);

    // Allow Atlas time to index newly inserted documents
    await new Promise(resolve => setTimeout(resolve, 5000));

    const results = await searchKnowledge(
        userId,
        website,
        "What is this domain used for?"
    );

    console.log("Search Results:", results);

} catch (error) {

    console.error(error);

} finally {

    await mongoose.disconnect();

}