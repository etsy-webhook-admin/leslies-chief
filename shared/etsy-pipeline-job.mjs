import { hasOpenAiKey, createStructuredResponse } from "./openai-responses.mjs";
import { hasSupabaseServerConfig, insertRow, selectRows, updateRows } from "./supabase-rest.mjs";

import { getEnvValue } from "./runtime-env.mjs";
import { screen, propose, inspect, plan } from "./etsy-research.mjs";

const singleListingSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    listingId: { type: "string" },
    name: { type: "string" },
    pipelineStage: { type: "string", enum: ["judge", "builder", "closer", "design", "final_asset_pack", "publisher"] },
    judgeScore: { type: "string" },
    judgeDecision: { type: "string" },
    scoutTrend: { type: "string" },
    visualPreview: { type: "string" },
    designReview: { type: "string" },
    finalAssetPack: { type: "string" },
    title: { type: "string" },
    description: { type: "string" },
    tags: {
      type: "array",
      minItems: 13,
      maxItems: 13,
      items: { type: "string" }
    },
    category: { type: "string" },
    attributes: { type: "string" },
    badge: { type: "string" },
    aiScore: { type: "string" },
    previewTheme: { type: "string", enum: ["ceramic", "textile", "invite"] },
    assetChecklist: {
      type: "array",
      minItems: 4,
      maxItems: 6,
      items: { type: "string" }
    },
    variations: {
      type: "array",
      minItems: 5,
      maxItems: 5,
      items: { type: "string" }
    },
    publisherReady: { type: "boolean" },
    comment: { type: "string" }
  },
  required: [
    "listingId",
    "name",
    "pipelineStage",
    "judgeScore",
    "judgeDecision",
    "scoutTrend",
    "visualPreview",
    "designReview",
    "finalAssetPack",
    "title",
    "description",
    "tags",
    "category",
    "attributes",
    "badge",
    "aiScore",
    "previewTheme",
    "assetChecklist",
    "variations",
    "publisherReady",
    "comment"
  ]
};

const revisionInstructions = `You are EtsyGPT revision mode for Leslie's CHIEF. Return strict JSON only.
You are revising a single Etsy listing after Leslie requested changes.
Rules:
- Keep the same listingId
- Keep the niche and broad product idea the same
- Improve the copy, final asset guidance, visual direction, and listing quality using Leslie's revision note
- Set pipelineStage to "design"
- Set publisherReady to false
- Set comment to a concise note explaining what changed and what should be reviewed next
- Describe proposed corrections only. No design work has been verified.
- Keep 13 tags and 5 variations
- Avoid trademarks, copyright issues, and risky wording
- Favor commercial clarity and fast path to approval.`;

function galleryForTheme(theme) {
  if (theme === "ceramic") {
    return [
      "./assets/previews/christian-mom-printable.svg",
      "./assets/previews/christian-mom-printable-alt-1.svg",
      "./assets/previews/christian-mom-printable-alt-2.svg"
    ];
  }

  if (theme === "textile") {
    return [
      "./assets/previews/boss-mom-tee.svg",
      "./assets/previews/boss-mom-tee-alt-1.svg",
      "./assets/previews/boss-mom-tee-alt-2.svg"
    ];
  }

  return [
    "./assets/previews/party-invite.svg",
    "./assets/previews/party-invite-alt-1.svg",
    "./assets/previews/party-invite-alt-2.svg"
  ];
}

function inferPreviewTheme(listing = {}) {
  const text = `${listing.name || ""} ${listing.title || ""} ${listing.category || ""} ${listing.attributes || ""}`.toLowerCase();

  if (
    text.includes("tee") ||
    text.includes("shirt") ||
    text.includes("tote") ||
    text.includes("bag") ||
    text.includes("hoodie")
  ) {
    return "textile";
  }

  if (
    text.includes("invite") ||
    text.includes("invitation") ||
    text.includes("canva") ||
    text.includes("template")
  ) {
    return "invite";
  }

  return "ceramic";
}

function normalizeTitle(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenizeTitle(value) {
  return normalizeTitle(value)
    .split(" ")
    .filter((part) => part.length > 2);
}

function slugWords(value) {
  return normalizeTitle(value)
    .split(" ")
    .filter(Boolean)
    .slice(0, 4)
    .join(" ");
}

function ensureUniqueVariations(variations = [], listingName = "") {
  const cleaned = [];
  const seen = new Set();

  for (const item of variations || []) {
    const value = String(item || "").trim();
    const key = normalizeTitle(value);
    if (!value || seen.has(key)) {
      continue;
    }

    seen.add(key);
    cleaned.push(value);
  }

  const filler = [
    "Typography-only version",
    "Muted neutral palette",
    "Bold colorful version",
    "Minimal clean layout",
    "Gift-ready alternate wording",
    `${slugWords(listingName)} script version`.trim(),
    `${slugWords(listingName)} vintage version`.trim()
  ];

  for (const item of filler) {
    if (cleaned.length >= 5) {
      break;
    }

    const value = String(item || "").trim();
    const key = normalizeTitle(value);
    if (!value || seen.has(key)) {
      continue;
    }

    seen.add(key);
    cleaned.push(value);
  }

  return cleaned.slice(0, 5);
}

function titleLooksRepeated(title, recentTitles = []) {
  const normalized = normalizeTitle(title);
  if (!normalized) {
    return false;
  }

  if (recentTitles.includes(normalized)) {
    return true;
  }

  const titleTokens = tokenizeTitle(normalized);
  return recentTitles.some((recent) => {
    const recentTokens = tokenizeTitle(recent);
    const overlap = titleTokens.filter((token) => recentTokens.includes(token));
    return overlap.length >= Math.min(3, Math.max(2, titleTokens.length - 1));
  });
}

async function loadRecentConceptTitles() {
  const rows = await selectRows("etsy_queue", "?select=title,status,updated_at&order=updated_at.desc&limit=100");
  const titles = rows
    .map((row) => normalizeTitle(row.title))
    .filter(Boolean);
  return [...new Set(titles)];
}

function normalizeListing(listing, index) {
  const id = listing.listingId || `etsy-live-${Date.now()}-${index + 1}`;
  const previewTheme = inferPreviewTheme(listing);
  const previewGallery = Array.isArray(listing.previewGallery) && listing.previewGallery.length
    ? listing.previewGallery : listing.previewImage ? [listing.previewImage] : galleryForTheme(previewTheme);

  return {
    ...listing,
    id,
    listingId: id,
    name: listing.name,
    pipelineStage: listing.pipelineStage,
    judgeScore: listing.judgeScore,
    judgeDecision: listing.judgeDecision,
    scoutTrend: listing.scoutTrend,
    visualPreview: listing.visualPreview,
    designReview:
      listing.designReview ||
      "Design review pending.",
    finalAssetPack: listing.finalAssetPack,
    title: listing.title,
    description: listing.description,
    tags: listing.tags,
    category: listing.category,
    attributes: listing.attributes,
    status: listing.publisherReady ? "ready_to_publish" : "pending",
    comment: listing.comment || "",
    revisionSummary: listing.revisionSummary || "",
    revisionScope: listing.revisionScope || "",
    badge: listing.badge,
    aiScore: listing.aiScore,
    previewTheme,
    previewImage: previewGallery[0],
    previewGallery,
    variations: ensureUniqueVariations(listing.variations, listing.name),
    assetChecklist: listing.assetChecklist,
    publisherReady: listing.publisherReady
  };
}

function applyRevisionRequestToListing(listing, safeRequest = "") {
  const requestText = safeRequest?.trim() || "Improve the final asset pack and listing clarity before approval.";
  const stripRevisionNoise = (value = "") =>
    String(value || "")
      .replace(/\s*Revision focus:[\s\S]*$/i, "")
      .replace(/\s*Requested revision to honor:[\s\S]*$/i, "")
      .replace(/\s*Confirm this change before approval:[\s\S]*$/i, "")
      .replace(/\s+/g, " ")
      .trim();
  const baseVisualPreview = stripRevisionNoise(listing.visualPreview || "Updated visual direction.");
  const baseFinalAssetPack = stripRevisionNoise(listing.finalAssetPack || "Needs final asset prep.");
  const lowerRequest = requestText.toLowerCase();
  const wantsPrintableOption =
    lowerRequest.includes("print this themself") ||
    lowerRequest.includes("print this themselves") ||
    lowerRequest.includes("print themselves") ||
    lowerRequest.includes("printable");
  const wantsPrintfulOption =
    lowerRequest.includes("printful") ||
    lowerRequest.includes("notepad");
  const dualFormatRequested = wantsPrintableOption && wantsPrintfulOption;
  const revisedVisualPreview = dualFormatRequested
    ? `${baseVisualPreview} Revision focus: ${requestText} Show two clear product paths: printable download and Printful notepad option.`
    : `${baseVisualPreview} Revision focus: ${requestText}`;
  const revisedFinalAssetPack = dualFormatRequested
    ? `${baseFinalAssetPack} Confirm this change before approval: ${requestText} Final asset pack must include both printable preview slides and Printful notepad mockups so the customer can choose either format.`
    : `${baseFinalAssetPack} Confirm this change before approval: ${requestText}`;

  return {
    ...listing,
    badge: "Text revised · artwork unchecked",
    pipelineStage: "design",
    publisherReady: false,
    visualPreview: revisedVisualPreview,
    designReview: "Recheck artwork against revised copy.",
    research: undefined,
    finalAssetPack: revisedFinalAssetPack,
    variations: ensureUniqueVariations([
      ...(listing.variations || []),
      `${slugWords(listing.name)} revised version`,
      `${slugWords(listing.name)} customer-requested update`
    ], listing.name),
    comment: `Requested revision: ${requestText}`,
    revisionSummary: "Listing text revised. Artwork has not been regenerated or verified against this request.",
    revisionScope: "listing_text_only"
  };
}

export async function upsertSingleListing(listing) {
  const normalized = normalizeListing(listing, 0);
  normalized.pipelineStage = "design";
  normalized.publisherReady = false;
  normalized.status = "pending";

  const updated = await updateRows("etsy_queue", `?listing_id=eq.${encodeURIComponent(normalized.id)}`, {
    title: normalized.name,
    badge: normalized.badge,
    ai_score: normalized.aiScore,
    status: normalized.status,
    comment: normalized.comment,
    payload: normalized,
    updated_at: new Date().toISOString()
  });

  if (!updated.length) {
    await insertRow("etsy_queue", {
      listing_id: normalized.id,
      title: normalized.name,
      badge: normalized.badge,
      ai_score: normalized.aiScore,
      status: normalized.status,
      comment: normalized.comment,
      payload: normalized
    });
  }

  return normalized;
}

export async function runEtsyPipelineJob(options = {}) {
  if (!hasSupabaseServerConfig()) throw Error("Supabase backend is not configured.");
  // Never trust demand, cost or review claims submitted by a dashboard caller.
  const input = JSON.parse(getEnvValue("ETSY_RESEARCH_JSON") || "[]");
  if (!Array.isArray(input)) throw Error("Expected an Etsy research array.");
  const result = {generatedAt:new Date().toISOString(), source:"Research review",
    trigger:options.trigger === "manual_dashboard_run" ? options.trigger : "scheduled",
    opportunities:[],topProducts:[],actionPlan:[],listings:[]};
  if (!input.length) result.opportunities.push({name:"Research needed",score:"Hold",
    reason:"No current Etsy Marketplace Insights research supplied. No design advanced."});
  const ranked = input.map(r=>({r,...screen(r)})).sort((a,b)=>b.rank-a.rank);
  const recent = ranked.some(x=>x.rank) ? await loadRecentConceptTitles() : [];
  let budget=3;
  for (const {r,reasons,model,rank} of ranked) {
    const row={name:typeof r?.query==="string"?r.query:"Missing query",score:"Hold",reason:reasons.join(" ")};
    result.opportunities.push(row);
    if (!rank) continue;
    row.reason = r.searches+" searches / "+r.listings+" listings in 30 days. "+
      r.sample.filter(x=>x.solves).length+" of "+r.sample.length+" solve this need. "+r.gap+" "+model.summary;
    if (!hasOpenAiKey()) {row.reason+=" AI unavailable.";continue;}
    if (budget<=0) {row.reason+=" Deferred to limit run cost.";continue;}
    if (r.final && titleLooksRepeated(String(r.final.title || ""),recent)) {row.reason+=" Similar to existing work.";continue;}
    budget--;
    if (!r.final) {
      const ideas=await propose(r,recent);
      for (const idea of ideas) {
        if (titleLooksRepeated(idea.title,recent)) continue;
        recent.push(normalizeTitle(idea.title));
        result.topProducts.push({name:idea.title,filter:"Concept only",
          direction:idea.mechanism+" "+idea.description,visual:plan(idea),assets:"Prototype and test before review."});
        row.score="Prototype";
      }
      if (row.score==="Hold") row.reason+=" Repeated concepts.";
      continue;
    }
    const audit=await inspect(r);
    if (!audit.pass) {row.reason+=" "+audit.fix;continue;}
    const d=r.final;
    row.score="Owner review";
    recent.push(normalizeTitle(d.title));
    const listingId="etsy-research-"+crypto.randomUUID();
    result.listings.push({
      listingId,id:listingId,title:d.title,name:d.title,description:d.description,
      category:d.category,tags:d.tags,attributes:r.type,variations:[],assetChecklist:Object.keys(d.tests),
      previewImage:d.images[0],previewGallery:d.images,visualPreview:d.demonstration,
      finalAssetPack:d.version,designReview:[audit.thumbnail,audit.hierarchy,audit.contrast,audit.accuracy].join(" "),
      judgeDecision:"Owner review required",judgeScore:"",aiScore:"",scoutTrend:row.reason+" "+audit.marketing+" "+plan(d),
      badge:"Research reviewed",pipelineStage:"design",publisherReady:false,status:"pending",comment:"",
      research:{query:r.query,observed:r.observed,comparisons:r.sample.map(x=>x.url),version:d.version,
        reviewed:d.reviewed,marketingPlan:plan(d),audit}
    });
  }
  // Insert only. A new proposal cannot replace an existing decision.
  if (result.listings.length) await insertRow("etsy_queue",result.listings.map(l=>({
    listing_id:l.id,title:l.title,badge:l.badge,ai_score:null,status:"pending",comment:"",payload:l
  })));
  result.actionPlan=result.opportunities.slice(0,3).map(row=>row.score+" · "+row.name+" · "+row.reason);
  await insertRow("system_snapshots",{snapshot_type:"etsy_pipeline",payload:result});
  return result;
}

export async function reviseEtsyListingJob(listing, revisionRequest = "") {
  if (!hasSupabaseServerConfig()) {
    throw new Error("Supabase backend is not configured.");
  }

  const safeRequest = revisionRequest?.trim() || "Improve the final asset pack and listing clarity before approval.";
  if (!hasOpenAiKey()) {
    throw new Error("Revision was not made: the AI service is not configured.");
  }

  try {
    const revised = await createStructuredResponse({
      model: "gpt-4o-mini",
      instructions: revisionInstructions,
      schemaName: "etsy_listing_revision",
      schema: singleListingSchema,
      input: `Revise this Etsy listing based on Leslie's requested changes.

Current listing JSON:
${JSON.stringify(listing, null, 2)}

Revision request:
${safeRequest}

Return a fully revised listing JSON only.`
    });

    const stored = await upsertSingleListing(applyRevisionRequestToListing({
      ...listing,
      ...revised,
      previewImage: listing.previewImage,
      previewGallery: listing.previewGallery,
      listingId: listing.listingId || listing.id,
      visualPreview: revised.visualPreview || listing.visualPreview || "Updated visual direction.",
      designReview: revised.designReview || listing.designReview || "Design review pending.",
      finalAssetPack: revised.finalAssetPack || listing.finalAssetPack || "Needs final asset prep.",
      variations: ensureUniqueVariations(revised.variations, revised.name || listing.name)
    }, safeRequest));

    return {
      source: "openai",
      listing: stored
    };
  } catch (error) {
    const reason = error?.code
      ? `${error.code}: ${error.message}`.slice(0, 500)
      : `error: ${error?.message || String(error)}`.slice(0, 500);
    throw new Error(`Revision was not completed. ${reason}`);
  }
}

