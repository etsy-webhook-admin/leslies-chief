import agentHeartbeat from "../../netlify/functions/agent-heartbeat.mjs";
import { setRuntimeEnv } from "../../shared/runtime-env.mjs";

export async function onRequestGet(context) {
  setRuntimeEnv(context.env);
  return agentHeartbeat();
}
