import { jsonResponse } from "../../shared/json-response.mjs";
import { hasSupabaseServerConfig, selectRows, updateRows } from "../../shared/supabase-rest.mjs";

const REVIEW_STATUSES = new Set([
  "pending", "approved", "rejected", "changes_requested", "ready_to_publish", "published"
]);

export default async (req) => {
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse({ error: "A JSON object is required" }, 400);
  }
  const { listingId, decision } = body;
  if (typeof listingId !== "string" || !listingId.trim() || listingId.length > 250 ||
      !REVIEW_STATUSES.has(decision) ||
      (Object.hasOwn(body, "comment") && typeof body.comment !== "string")) {
    return jsonResponse({ error: "A valid listingId, review decision and text comment are required" }, 400);
  }
  if (!hasSupabaseServerConfig()) {
    return jsonResponse({ ok: false, backendReady: false, error: "Review was not saved: storage is not configured." }, 503);
  }
  try {
    const filter = `?listing_id=eq.${encodeURIComponent(listingId)}`;
    const rows = await selectRows("etsy_queue", `${filter}&limit=2`);
    if (!rows.length) return jsonResponse({ error: "Listing no longer exists. Refresh before reviewing." }, 404);
    if (rows.length !== 1) return jsonResponse({ error: "Listing is not unique. Review was not saved." }, 409);
    const current = rows[0];
    if (Object.hasOwn(body, "expectedUpdatedAt") && body.expectedUpdatedAt !== current.updated_at) {
      return jsonResponse({ error: "This review is out of date. Refresh to see the latest product." }, 409);
    }
    // A review records a decision, never a stale browser copy of the product.
    const payload = current.payload && typeof current.payload === "object" && !Array.isArray(current.payload)
      ? { ...current.payload } : {};
    const comment = Object.hasOwn(body, "comment") ? body.comment : (current.comment ?? "");
    payload.status = decision;
    payload.comment = comment;
    payload.publisherReady = ["ready_to_publish", "published"].includes(decision);
    if (decision === "changes_requested") payload.pipelineStage = "design";
    const patch = { status: decision, comment, payload, updated_at: new Date().toISOString() };
    const versionFilter = current.updated_at
      ? `&updated_at=eq.${encodeURIComponent(current.updated_at)}` : "&updated_at=is.null";
    const updated = await updateRows("etsy_queue", filter + versionFilter, patch);
    if (updated.length !== 1) return jsonResponse({ error: "Listing changed while saving. Refresh and try again." }, 409);
    return jsonResponse({ ok: true, backendReady: true, listingId, decision, comment,
      listing: { ...payload, id: listingId, listingId }, message: "Review decision saved" });
  } catch (error) {
    return jsonResponse({ ok: false, error: error.message }, 500);
  }
};
