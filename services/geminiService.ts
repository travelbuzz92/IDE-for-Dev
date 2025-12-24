
import { MODELS } from "../types";

const OPENROUTER_API_KEY = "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";

export async function* sendMessageStream(
  message: string,
  modelId: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
  attachments: { data: string; mimeType: string }[] = [],
  signal?: AbortSignal
) {
  let content: any = message;
  
  if (attachments.length > 0) {
    content = [
      { type: "text", text: message },
      ...attachments.map(att => ({
        type: "image_url",
        image_url: {
          url: `data:${att.mimeType};base64,${att.data}`
        }
      }))
    ];
  }

  // Filter history to ensure it matches OpenRouter's expected format
  const sanitizedHistory = history.map(h => ({
    role: h.role,
    content: h.content
  }));

  const messages = [
    {
      role: "system",
      content: "You are a world-class senior developer. If asked to build a site, output ONLY the code in a ```html block. Include Tailwind CSS CDN. No thinking blocks. No preamble."
    },
    ...sanitizedHistory,
    { role: "user", content }
  ];

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://gemini-ide-build.preview",
        "X-Title": "Gemini Web-Builder IDE"
      },
      body: JSON.stringify({
        model: modelId,
        messages,
        stream: true,
        temperature: 0.5, // Lower temperature for more reliable code output
        max_tokens: 4000
      }),
      signal
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorJson;
      try { errorJson = JSON.parse(errorText); } catch(e) {}
      throw new Error(errorJson?.error?.message || `API Error: ${response.status} - ${errorText.substring(0, 100)}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    if (!reader) return;

    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const cleaned = line.replace(/^data: /, "").trim();
        if (!cleaned || cleaned === "[DONE]") continue;

        try {
          const parsed = JSON.parse(cleaned);
          const chunk = parsed.choices?.[0]?.delta?.content;
          if (chunk) yield chunk;
        } catch (e) {
          // Incomplete JSON chunk, skip and wait for more data
        }
      }
    }
  } catch (error: any) {
    if (error.name === 'AbortError') return;
    throw error;
  }
}

export async function generateChatTitle(firstPrompt: string, modelId: string): Promise<string> {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          { role: "user", content: `Give me a 3 word title for a chat about: "${firstPrompt.substring(0, 50)}". Plain text only.` }
        ],
        max_tokens: 10
      })
    });
    const data = await response.json();
    const title = data.choices?.[0]?.message?.content?.replace(/["']/g, "").trim();
    return title || "New Build Chat";
  } catch (e) {
    return "New Build Chat";
  }
}
