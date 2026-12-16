import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 150,
    separators: ["\n\n", "\n", ". ", " ", ""]
});

export async function chunkPages(pages) {

    const chunks = [];

    for (const page of pages) {

        if (!page.content?.trim()) continue;

        const texts = await splitter.splitText(page.content);

        texts.forEach((text, index) => {

            chunks.push({
                url: page.url,
                title: page.title,
                content: text,
                chunkIndex: index,
                crawledAt: page.crawledAt
            });

        });
    }

    return chunks;
}