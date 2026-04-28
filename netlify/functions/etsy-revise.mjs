import { jsonResponse } from "../../shared/json-response.mjs";
import { reviseEtsyListingJob } from "../../shared/etsy-pipeline-job.mjs";

export default async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const body = await req.json().catch(() => ({}));
  const { listing, revisionRequest = "" } = body;

  if (!listing || typeof listing !== "object") {
    return jsonResponse({ error: "listing is required" }, 400);
  }

  try {
    const result = await reviseEtsyListingJob(listing, revisionRequest);
    return jsonResponse({
      ok: true,
      ...result
    });
  } catch (error) {
    return jsonResponse({ error: error.message }, 500);
  }
};
