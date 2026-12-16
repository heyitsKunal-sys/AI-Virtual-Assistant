import { crawlWebsite } from "./services/crawler.service.js";
import { chunkPages } from "./services/chunking.service.js";
import { embedChunks } from "./services/embedding.service.js";

try {

    const result = await crawlWebsite("https://example.com");

    const chunks = await chunkPages(result.pages);

    const embeddedChunks = await embedChunks(chunks);

    console.log("Total Pages:", result.totalPages);
    console.log("Total Chunks:", chunks.length);
    console.log("Embedded Chunks:", embeddedChunks.length);

    console.log(
        "Embedding Dimensions:",
        embeddedChunks[0]?.embedding.length
    );

    console.log(
        "Sample Embedding:",
        embeddedChunks[0]?.embedding.slice(0, 5)
    );

} catch (error) {

    console.error(error);

}