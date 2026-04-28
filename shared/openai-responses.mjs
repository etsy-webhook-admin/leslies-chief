import { getEnvValue } from "./runtime-env.mjs";

function extractOutputText(payload) {
  if (typeof payload?.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text;
  }

  if (Array.isArray(payload?.output)) {
    const chunks = [];

    for (const item of payload.output) {
      if (Array.isArray(item?.content)) {
        for (const content of item.content) {
          if (content?.type === "output_text" && typeof content.text === "string") {
            chunks.push(content.text);
          }
        }
      }
    }

    if (chunks.length) {
      return chunks.join("\n");
    }
  }

  return "";
}

export function hasOpenAiKey() {
  return Boolean(getEnvValue("OPENAI_API_KEY"));
}

export async function createStructuredResponse({ model = "gpt-4o-mini", instructions, schemaName, schema, input }) {
  const apiKey = getEnvValue("OPENAI_API_KEY");
  if (!apiKey) {
    const err = new Error("OPENAI_API_KEY is missing in runtime env.");
    err.code = "missing_api_key";
    throw err;
  }

  let response;
  try {
    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        input: [
          { role: "system", content: instructions },
          { role: "user", content: input }
        ],
        text: {
          format: {
            type: "json_schema",
            name: schemaName,
            strict: true,
            schema
          }
        }
      })
    });
  } catch (networkErr) {
    const err = new Error(`OpenAI network error: ${networkErr?.message || networkErr}`);
    err.code = "network_error";
    throw err;
  }

  if (!response.ok) {
    const body = await response.text();
    const err = new Error(`OpenAI request failed: ${response.status} ${body.slice(0, 800)}`);
    err.code = `http_${response.status}`;
    err.status = response.status;
    err.body = body.slice(0, 800);
    throw err;
  }

  const payload = await response.json();
  const outputText = extractOutputText(payload);

  if (!outputText) {
    const err = new Error("OpenAI response did not contain structured text output.");
    err.code = "empty_output";
    throw err;
  }

  return JSON.parse(outputText);
}
