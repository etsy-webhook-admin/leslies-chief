import { jsonResponse } from "../../shared/json-response.mjs";
import { hasSupabaseServerConfig, insertRow, updateRows } from "../../shared/supabase-rest.mjs";

export default async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const body = await req.json().catch(() => ({}));
  const { listingId, decision, comment = "", listing = null } = body;

  if (!listingId || !decision) {
    return jsonResponse({ error: "listingId and decision are required" }, 400);
  }

  const payload = listing && typeof listing === "object" ? listing : null;
  const normalizedTitle = payload?.name || payload?.title || listingId;

  if (hasSupabaseServerConfig()) {
    try {
      const updated = await updateRows(`etsy_queue`, `?listing_id=eq.${encodeURIComponent(listingId)}`, {
        title: normalizedTitle,
        badge: payload?.badge || null,
        ai_score: payload?.aiScore || null,
        status: decision,
        comment,
        payload: payload || {},
        updated_at: new Date().toISOString()
      });

      if (!updated.length) {
        await insertRow("etsy_queue", {
          listing_id: listingId,
          title: normalizedTitle,
          badge: payload?.badge || null,
          ai_score: payload?.aiScore || null,
          status: decision,
          comment,
          payload: payload || {}
        });
      }
    } catch (error) {
      return jsonResponse({ error: error.message }, 500);
    }
  }

  return jsonResponse({
    ok: true,
    listingId,
    decision,
    comment,
    listing,
    message: "Etsy review decision accepted",
    backendReady: hasSupabaseServerConfig()
  });
};
