import etsyRevise from "../../netlify/functions/etsy-revise.mjs";
import { setRuntimeEnv } from "../../shared/runtime-env.mjs";

export async function onRequestPost(context) {
  setRuntimeEnv(context.env);
  return etsyRevise(context.request);
}
