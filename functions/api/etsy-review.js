import etsyReview from "../../netlify/functions/etsy-review.mjs";
import { setRuntimeEnv } from "../../shared/runtime-env.mjs";

export async function onRequestPost(context) {
  setRuntimeEnv(context.env);
  return etsyReview(context.request);
}
