import { buildMockSnapshot } from "../../shared/mock-snapshot.mjs";
import { jsonResponse } from "../../shared/json-response.mjs";
import { hasSupabaseServerConfig, selectRows } from "../../shared/supabase-rest.mjs";

export default async () => {
  if (!hasSupabaseServerConfig()) {
    return jsonResponse({
      ...buildMockSnapshot(),
      backendMode: "mock"
    });
  }

  try {
    const [agentMetrics, etsyQueue, etsySnapshots] = await Promise.all([
      selectRows("agent_metrics", "?select=agent_id,metric_value,detail&order=recorded_at.desc"),
      selectRows("etsy_queue", "?select=listing_id,title,status,ai_score,badge,comment,payload&status=neq.archived&order=updated_at.desc"),
      selectRows("system_snapshots", "?select=snapshot_type,payload,created_at&snapshot_type=eq.etsy_pipeline&order=created_at.desc&limit=1")
    ]);

    const snapshot = buildMockSnapshot();
    const latestByAgent = new Map();

    for (const row of agentMetrics) {
      if (!latestByAgent.has(row.agent_id)) {
        latestByAgent.set(row.agent_id, row);
      }
    }

    snapshot.agents = snapshot.agents.map((agent) => {
      const live = latestByAgent.get(agent.id);
      if (!live) {
        return agent;
      }

      return {
        ...agent,
        highlightMetric: live.metric_value || agent.highlightMetric,
        highlightDetail: live.detail || agent.highlightDetail
      };
    });

    const latestListings = new Map();
    for (const row of etsyQueue) {
      if (!latestListings.has(row.listing_id)) {
        latestListings.set(row.listing_id, row);
      }
    }

    const latestEtsyPipeline = etsySnapshots[0]?.payload;
    if (latestEtsyPipeline) {
      const activeBatchListings = Array.isArray(latestEtsyPipeline.listings) ? latestEtsyPipeline.listings : [];
      if (activeBatchListings.length) {
        snapshot.etsy.listings = activeBatchListings.map((listing) => {
          const live = latestListings.get(listing.id || listing.listingId);
          return live
            ? {
                ...listing,
                ...(live.payload && typeof live.payload === "object" ? live.payload : {}),
                id: live.listing_id || listing.id || listing.listingId,
                listingId: live.listing_id || listing.listingId || listing.id,
                name: live.title || listing.name,
                status: live.status || listing.status || "pending",
                aiScore: live.ai_score || listing.aiScore,
                badge: live.badge || listing.badge,
                comment: live.comment || listing.comment
              }
            : listing;
        });
      } else if (latestListings.size) {
        snapshot.etsy.listings = [...latestListings.values()].map((row) => ({
          id: row.listing_id,
          name: row.title || row.listing_id,
          status: row.status || "pending",
          aiScore: row.ai_score || "",
          badge: row.badge || "New Listing",
          comment: row.comment || "",
          ...(row.payload && typeof row.payload === "object" ? row.payload : {})
        }));
      } else {
        snapshot.etsy.listings = snapshot.etsy.listings.map((listing) => {
          const live = latestListings.get(listing.id);
          return live
            ? {
                ...listing,
                ...(live.payload && typeof live.payload === "object" ? live.payload : {}),
                name: live.title || listing.name,
                status: live.status || listing.status,
                aiScore: live.ai_score || listing.aiScore,
                badge: live.badge || listing.badge,
                comment: live.comment || listing.comment
              }
            : listing;
        });
      }

      if (Array.isArray(latestEtsyPipeline.opportunities)) {
        snapshot.etsy.opportunities = latestEtsyPipeline.opportunities;
      }

      if (Array.isArray(latestEtsyPipeline.topProducts)) {
        snapshot.etsy.topProducts = latestEtsyPipeline.topProducts;
      }

      if (latestEtsyPipeline.source) {
        snapshot.etsy.source = latestEtsyPipeline.source;
      }

      if (latestEtsyPipeline.trigger) {
        snapshot.etsy.trigger = latestEtsyPipeline.trigger;
      }

      if (Array.isArray(latestEtsyPipeline.actionPlan)) {
        snapshot.quickActions = latestEtsyPipeline.actionPlan;
      }
    } else if (latestListings.size) {
      snapshot.etsy.listings = [...latestListings.values()].map((row) => ({
        id: row.listing_id,
        name: row.title || row.listing_id,
        status: row.status || "pending",
        aiScore: row.ai_score || "",
        badge: row.badge || "New Listing",
        comment: row.comment || "",
        ...(row.payload && typeof row.payload === "object" ? row.payload : {})
      }));
    }

    return jsonResponse({
      ...snapshot,
      backendMode: "supabase"
    });
  } catch (error) {
    return jsonResponse({
      ...buildMockSnapshot(),
      backendMode: "fallback",
      backendError: error.message
    });
  }
};
