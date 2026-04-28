import { agentRegistry } from "../../shared/agent-registry.mjs";
import { jsonResponse } from "../../shared/json-response.mjs";
import { getEnvValue } from "../../shared/runtime-env.mjs";
import { hasSupabaseServerConfig, insertRow } from "../../shared/supabase-rest.mjs";

export default async () => {
  if (hasSupabaseServerConfig()) {
    await Promise.all(
      agentRegistry.map((agent) =>
        insertRow("agent_runs", {
          agent_id: agent.id,
          status: getEnvValue("OPENAI_API_KEY") ? "heartbeat_queued" : "waiting_for_ai_key",
          objective: agent.objective,
          output: { cadence: agent.cadence }
        }).catch(() => null)
      )
    );
  }

  return jsonResponse({
    ok: true,
    ranAt: new Date().toISOString(),
    agentsScheduled: agentRegistry.map((agent) => ({ id: agent.id, cadence: agent.cadence })),
    backendReady: hasSupabaseServerConfig(),
    aiReady: Boolean(getEnvValue("OPENAI_API_KEY"))
  });
};

export const config = {
  schedule: "@hourly"
};
