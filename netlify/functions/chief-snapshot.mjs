import { buildMockSnapshot } from "../../shared/mock-snapshot.mjs";
import { jsonResponse } from "../../shared/json-response.mjs";
import { hasSupabaseServerConfig, selectRows } from "../../shared/supabase-rest.mjs";

function emptySnapshot() {
  return {
    generatedAt: new Date().toISOString(),
    kpis: [], quickActions: [], etsy: { listings: [] },
    agents: buildMockSnapshot().agents.map(({ id }) => ({
      id, status: "Awaiting data", highlightMetric: "No verified data",
      highlightDetail: "No live update is available for this agent."
    }))
  };
}

function fromRow(row) {
  // Database decisions outrank an old status embedded in the product payload.
  return {
    ...(row.payload && typeof row.payload === "object" ? row.payload : {}),
    id: row.listing_id, listingId: row.listing_id,
    name: row.title ?? row.listing_id, status: row.status ?? "pending",
    aiScore: row.ai_score ?? "", badge: row.badge ?? "New Listing",
    comment: row.comment ?? "", updatedAt: row.updated_at ?? null
  };
}

export default async () => {
  const snapshot = emptySnapshot();
  if (!hasSupabaseServerConfig()) {
    return jsonResponse({ ...snapshot, backendMode: "unconfigured", backendError: "Storage is not configured." });
  }
  try {
    const [agentMetrics, etsyQueue, etsySnapshots] = await Promise.all([
      selectRows("agent_metrics", "?select=agent_id,metric_value,detail,recorded_at&order=recorded_at.desc"),
      selectRows("etsy_queue", "?select=listing_id,title,status,ai_score,badge,comment,payload,updated_at&status=neq.archived&order=updated_at.desc"),
      selectRows("system_snapshots", "?select=snapshot_type,payload,created_at&snapshot_type=eq.etsy_pipeline&order=created_at.desc&limit=1")
    ]);
    const latestByAgent = new Map();
    for (const row of agentMetrics) if (!latestByAgent.has(row.agent_id)) latestByAgent.set(row.agent_id, row);
    snapshot.agents = snapshot.agents.map((agent) => {
      const live = latestByAgent.get(agent.id);
      return live ? { ...agent, status: "Last recorded update",
        highlightMetric: live.metric_value ?? "", highlightDetail: live.detail ?? "",
        lastUpdated: live.recorded_at ?? null } : agent;
    });
    const latestListings = new Map();
    for (const row of etsyQueue) {
      if (!latestListings.has(row.listing_id)) latestListings.set(row.listing_id, fromRow(row));
    }
    // A new featured batch must not hide unresolved earlier approvals/revisions.
    snapshot.etsy.listings = [...latestListings.values()];
    const pipeline = etsySnapshots[0]?.payload;
    if (pipeline) {
      for (const key of ["opportunities", "topProducts"]) {
        if (Array.isArray(pipeline[key])) snapshot.etsy[key] = pipeline[key];
      }
      snapshot.etsy.source = pipeline.source || "";
      snapshot.etsy.trigger = pipeline.trigger || "";
      if (Array.isArray(pipeline.actionPlan)) snapshot.quickActions = pipeline.actionPlan;
    }
    return jsonResponse({ ...snapshot, backendMode: "supabase" });
  } catch (error) {
    return jsonResponse({ ...emptySnapshot(), backendMode: "unavailable", backendError: error.message });
  }
};
