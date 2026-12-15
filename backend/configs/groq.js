const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
const FALLBACK_RESPONSE = "The AI is busy right now. Please try again in a moment."
const QUOTA_RESPONSE = "The AI daily quota has been reached. Please try again later or upgrade your plan."

export const generateGroqResponse = async ({
    prompt,
    apikey,
    user,
}) => {
    try {
        if (!apikey) {
            throw new Error("Groq API key missing")
        }

        const response = await fetch(GROQ_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apikey}`,
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: [
                    {
                        role: "user",
                        content: prompt,
                    },
                ],
                temperature: 0.7,
                max_tokens: 200,
            }),
        })

        if (!response.ok) {
            const errText = await response.text()
            const status = response.status

            if (status === 401 || status === 403) {
                user.providerStatus = "invalid"
                await user.save()
                throw new Error(`Groq API key invalid: ${errText}`)
            }

            if (status === 429) {
                user.providerStatus = "quota_exceeded"
                await user.save()
                return QUOTA_RESPONSE
            }

            if ([500, 502, 503, 504].includes(status)) {
                return FALLBACK_RESPONSE
            }

            throw new Error(`Groq API error: ${status} ${errText}`)
        }

        const data = await response.json()
        const text = data.choices?.[0]?.message?.content

        if (!text) {
            throw new Error("No text returned from Groq")
        }

        user.providerStatus = "active"
        await user.save()

        return String(text).trim()
    } catch (error) {
        console.error("Groq Fetch Error:", error.message)

        if (error.message?.includes("Groq API key missing") || error.message?.includes("invalid")) {
            throw error
        }

        if (error.message?.includes("quota") || error.message?.includes("429")) {
            return QUOTA_RESPONSE
        }

        return FALLBACK_RESPONSE
    }
}
