import etsyPipeline from "../../netlify/functions/etsy-pipeline.mjs";
import { setRuntimeEnv } from "../../shared/runtime-env.mjs";

export async function onRequestPost(context) {
  setRuntimeEnv(context.env);
  return etsyPipeline(context.request);
}
