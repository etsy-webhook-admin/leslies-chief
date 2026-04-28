import { jsonResponse } from "../../shared/json-response.mjs";
import { runEtsyPipelineJob } from "../../shared/etsy-pipeline-job.mjs";

export default async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const result = await runEtsyPipelineJob(body && typeof body === "object" ? body : {});
    return jsonResponse({
      ok: true,
      ...result
    });
  } catch (error) {
    return jsonResponse({ error: error.message }, 500);
  }
};
