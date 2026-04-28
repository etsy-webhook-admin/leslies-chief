import agentRun from "../../netlify/functions/agent-run.mjs";
import { setRuntimeEnv } from "../../shared/runtime-env.mjs";

export async function onRequestPost(context) {
  setRuntimeEnv(context.env);
  return agentRun(context.request);
}
