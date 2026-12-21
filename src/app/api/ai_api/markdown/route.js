import { NextResponse } from "next/server";
import OpenAI from "openai";

const token = process.env.AI_TOKEN; // Gemini API key (Google AI Studio)
const AI_MODEL = process.env.AI_MODEL || "gemini-3.1-flash-lite";

const client = new OpenAI({
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    apiKey: token
  });

export async function POST(req) {
    const { prompt, markdown } = await req.json();

    const systemPrompt = `
        You are an AI assistant. Your job is to edit the provided Markdown based on the user's input.
        If no previous Markdown is provided, generate a new Markdown file from the input.
        Return only valid Markdown — do not wrap it in triple backticks (\`\`\`).
        At the bottom, include one line describing what you changed.

        previous markdown:
        ${markdown}

        User input:
        "${prompt}"

        Reply with only valid markdown then on the bottom line reply with an explnation of what u changed
        `;
    let res;
    try {

        res = await client.chat.completions.create({
        model: AI_MODEL,
        reasoning_effort: "minimal",
        temperature: 0.1,
        max_tokens: 5000,
        messages: [
            { role: "user", content: systemPrompt }, // Gemini rejects requests with no user message
        ],
        });
    } catch (err) {
        console.error("AI request failed:", err?.status, err?.message);
        return NextResponse.json({ error: `AI request failed (${err?.status ?? "no status"}): ${err?.message ?? "unknown error"}` }, { status: 502 });
    }
    const content = res.choices[0].message.content.trim();
    const lines = content.split("\n");
    let explanation = "";
    let markdownContent = content;

    if (lines.length > 1) {
        explanation = lines[lines.length - 1];
        markdownContent = lines.slice(0, -1).join("\n").trim();
    }
    return NextResponse.json({
        newMarkdown: markdownContent,
        explanation: explanation,
    });
}
