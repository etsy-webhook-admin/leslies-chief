import { agentRegistry } from "../../shared/agent-registry.mjs";
import { jsonResponse } from "../../shared/json-response.mjs";
import { getEnvValue } from "../../shared/runtime-env.mjs";
import { hasSupabaseServerConfig, insertRow } from "../../shared/supabase-rest.mjs";

export default async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const body = await req.json().catch(() => ({}));
  const agentId = body.agentId;
  const agent = agentRegistry.find((item) => item.id === agentId);

  if (!agent) {
    return jsonResponse({ error: "Unknown agent" }, 404);
  }

  if (hasSupabaseServerConfig()) {
    try {
      await insertRow("agent_runs", {
        agent_id: agentId,
        status: getEnvValue("OPENAI_API_KEY") ? "queued" : "ready_for_ai_key",
        objective: agent.objective,
        output: {
          outputs: agent.outputs,
          note: getEnvValue("OPENAI_API_KEY")
            ? "Agent run queued for autonomous processing."
            : "OpenAI API key is still required for autonomous generation."
        }
      });
    } catch (error) {
      return jsonResponse({ error: error.message }, 500);
    }
  }

  return jsonResponse({
    ok: true,
    agentId,
    message: `${agent.name} run queued`,
    objective: agent.objective,
    outputs: agent.outputs,
    backendReady: hasSupabaseServerConfig(),
    aiReady: Boolean(getEnvValue("OPENAI_API_KEY"))
  });
};
