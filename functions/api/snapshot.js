import chiefSnapshot from "../../netlify/functions/chief-snapshot.mjs";
import { setRuntimeEnv } from "../../shared/runtime-env.mjs";

export async function onRequestGet(context) {
  setRuntimeEnv(context.env);
  return chiefSnapshot();
}
