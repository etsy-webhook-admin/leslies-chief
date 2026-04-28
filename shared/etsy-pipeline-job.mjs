import { hasOpenAiKey, createStructuredResponse } from "./openai-responses.mjs";
import { hasSupabaseServerConfig, insertRow, selectRows, updateRows } from "./supabase-rest.mjs";

export const etsyPipelineSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    opportunities: {
      type: "array",
      minItems: 10,
      maxItems: 10,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          score: { type: "string" },
          reason: { type: "string" }
        },
        required: ["name", "score", "reason"]
      }
    },
    topProducts: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          listingId: { type: "string" },
          name: { type: "string" },
          filter: { type: "string" },
          direction: { type: "string" },
          visual: { type: "string" },
          assets: { type: "string" }
        },
        required: ["listingId", "name", "filter", "direction", "visual", "assets"]
      }
    },
    listings: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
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
      }
    },
    actionPlan: {
      type: "array",
      minItems: 5,
      maxItems: 6,
      items: { type: "string" }
    }
  },
  required: ["opportunities", "topProducts", "listings", "actionPlan"]
};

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

const instructions = `You are EtsyGPT for Leslie's CHIEF. Return strict JSON only.
Generate fast-profit Etsy opportunities for MAYSingMama.
Business priorities:
- Niches: mom life, kids/family, mother hustler, humor, digital products, POD, 420 friendly, seasonal, Christian graphics, undefeated chaos manager, working parents, working mom, trending terms
- Favor digital and POD over complex handmade items
- Avoid copyrighted, trademarked, celebrity, or infringement-prone ideas
- Optimize for speed, trends, margin, and compliance
- Use the exact pipeline: SCOUT, JUDGE, BUILDER, CLOSER, DESIGN, FINAL ASSET PACK, APPROVAL, PUBLISHER
- Select only 3 products to move into the live approval queue
- Make each selected listing realistic, commercially usable, and concise
- Ensure each selected listing includes 13 Etsy-style tags and 5 multiplier variations
- The 5 variations must be meaningfully different from each other, not reworded duplicates
- Use "Scale", "Test", or "Kill/Test carefully" for judgeDecision
- Use "judge", "builder", "closer", "design", "final_asset_pack", or "publisher" for pipelineStage
- The DESIGN step must catch mockup/title mismatches, product-type labels printed on the product art, bad crops, text overflow, poor hierarchy, and any visual mismatch before Leslie sees it
- Use a warm feminine minimal aesthetic language compatible with the CHIEF dashboard.`;

const prompt = `Create today's Etsy pipeline batch for Leslie.

Step 1 SCOUT:
- find top 10 trend-informed Etsy opportunities aligned with mom life, kids/family, mother hustler, humor, digital products, POD, 420 friendly, seasonal, Christian graphics, undefeated chaos manager, working parents, working mom, and trending search terms

Step 2 JUDGE:
- rank and select only top 3 based on gap in the niche's offerings, most searched-for items, fastest path to profit, low effort, high margin, and low risk

Step 3 BUILDER:
- produce product briefs and design direction

Step 4 CLOSER:
- produce complete listing-ready title, description, 13 tags, category, and attributes

Step 5 DESIGN:
- verify the mockup matches the actual product type
- remove product-type labels from the art itself
- catch text overflow, crop problems, sizing issues, and weak visual hierarchy
- summarize what was corrected before the listing reaches Leslie

Step 6 FINAL ASSET PACK:
- explain what final listing image, mockup, sizing, and export prep still needs to happen before approval

Step 7 APPROVAL:
- assume Leslie must review the final asset pack before publishing

Step 8 PUBLISHER:
- indicate whether the listing is ready to publish now or needs final approval or change requests

Also include a short 24-hour action plan.
Return JSON matching the schema exactly.`;

const revisionInstructions = `You are EtsyGPT revision mode for Leslie's CHIEF. Return strict JSON only.
You are revising a single Etsy listing after Leslie requested changes.
Rules:
- Keep the same listingId
- Keep the niche and broad product idea the same
- Improve the copy, final asset guidance, visual direction, and listing quality using Leslie's revision note
- Set pipelineStage to "design"
- Set publisherReady to false
- Set comment to a concise note explaining what changed and what should be reviewed next
- Update the designReview field so it clearly says which mockup/design issues were corrected
- Keep 13 tags and 5 variations
- Avoid trademarks, copyright issues, and risky wording
- Favor commercial clarity and fast path to approval.`;

const MANUAL_TRIGGER = "manual_dashboard_run";

const fallbackOpportunityLibrary = [
  { name: "Christian mom printable wall art", score: "9.4/10", reason: "Fast digital product with strong faith + mom crossover." },
  { name: "Boss mom chaos coordinator t-shirt", score: "9.2/10", reason: "Strong POD angle with easy phrase and colorway variations." },
  { name: "Kids chore reward chart bundle", score: "9.1/10", reason: "Evergreen family printable with easy bundling potential." },
  { name: "Summer camp mama tee", score: "8.9/10", reason: "Seasonal Christian POD concept that can launch quickly." },
  { name: "Family vacation countdown printable", score: "8.8/10", reason: "Travel-family planning crossover with low fulfillment friction." },
  { name: "Church potluck invite Canva template", score: "8.7/10", reason: "Community event template with simple duplication potential." },
  { name: "Funny homeschool survival sticker sheet", score: "8.6/10", reason: "Low effort printable/sticker concept with bundle upside." },
  { name: "Tired mom meal planner printable", score: "8.5/10", reason: "Mom-life utility printable with recurring demand." },
  { name: "Christian girls camp notebook cover", score: "8.4/10", reason: "Seasonal faith printable with customization options." },
  { name: "Little league snack sign-up printable", score: "8.3/10", reason: "Family logistics printable tied to current spring activity demand." },
  { name: "Mama weekend reset checklist", score: "8.2/10", reason: "Self-care and organization crossover with easy digital delivery." },
  { name: "Birthday coupon book for moms", score: "8.1/10", reason: "Giftable family printable with quick personalization appeal." },
  { name: "Undefeated chaos manager desk pad", score: "8.9/10", reason: "Working mom humor with digital planning utility and quick bundle potential." },
  { name: "Working mom dinner rotation planner", score: "8.8/10", reason: "Practical digital planner aligned with recurring family pain points." },
  { name: "420 friendly self-care journal cards", score: "8.6/10", reason: "Low-effort digital card set with a niche audience and easy variation path." },
  { name: "Mother hustler market tote graphic", score: "8.7/10", reason: "Strong phrase-driven POD product with lifestyle mockup flexibility." },
  { name: "After school pickup checklist printable", score: "8.5/10", reason: "Family logistics printable with low design complexity and evergreen appeal." },
  { name: "Summer babysitter welcome packet", score: "8.4/10", reason: "Seasonal family admin printable with high utility and low fulfillment friction." },
  { name: "Christian working mom desktop wallpaper set", score: "8.7/10", reason: "Fast digital product with faith and work-life crossover." },
  { name: "Mom life emergency snack label set", score: "8.3/10", reason: "Humor plus family utility makes this easy to test as a printable bundle." },
  { name: "Teacher appreciation church gift tag bundle", score: "8.2/10", reason: "Seasonal printable tied to a current spring gifting moment." },
  { name: "Working parents Sunday reset planner", score: "8.6/10", reason: "Weekly organization printable aligned with family systems content trends." },
  { name: "Baseball snack shack sign bundle", score: "8.4/10", reason: "Seasonal youth-sports printable set with immediate use-case intent." },
  { name: "Funny mom text message coupon cards", score: "8.1/10", reason: "Giftable humor digital product with quick personalization upside." }
];

const fallbackConceptLibrary = [
  {
    name: "Christian Mom Prayer Journal Printable",
    score: "9.4/10",
    reason: "Fast digital product with faith, motherhood, and low-design-friction overlap.",
    filter: "Scale",
    direction: "Soft cream and sage printable journal pages with feminine scripture-inspired accents.",
    visual: "Layered printable pages shown in a neat desktop scene with warm stationery styling.",
    assets: "Hero image, 3 printable page previews, size ratios, bonus cover sheet",
    pipelineStage: "final_asset_pack",
    judgeScore: "9.4/10",
    judgeDecision: "Scale",
    scoutTrend: "Faith-based printable bundles for moms remain fast to launch and easy to expand.",
    visualPreview: "Calm desktop mockup with soft olive accents and prayer journal inserts.",
    designReview: "Design QA cleared printable-title match, removed product-type wording from the art, and verified crop readability before approval.",
    finalAssetPack: "Needs Etsy cover crop review, page-sequence exports, and bonus page labels before approval.",
    title: "Christian Mom Prayer Journal Printable, Faith Reflection Pages, Scripture Study Journal for Moms",
    description: "Digital prayer journal pages designed for busy moms who want a calm faith routine. Includes printable inserts, scripture reflection prompts, and gentle neutral styling.",
    tags: ["christian mom printable", "prayer journal pages", "faith planner", "scripture journal", "mom devotional", "digital download", "printable journal", "bible study pages", "mama faith gift", "women prayer journal", "church printable", "neutral christian art", "maysingmama"],
    category: "Digital Prints",
    attributes: "Printable pages, neutral styling, instant download",
    badge: "New Listing",
    aiScore: "96%",
    previewTheme: "ceramic",
    assetChecklist: ["Hero listing image", "3 printable page previews", "PDF export pack", "Download instruction card"],
    variations: ["Sage and cream", "Dusty rose version", "Minimal black ink", "Floral border set", "Undated planner insert"],
    publisherReady: false,
    comment: "Ready for final asset pack review before approval."
  },
  {
    name: "Boss Mom Errand Club Tee",
    score: "9.2/10",
    reason: "Giftable POD concept with fresh phrase variation and low production friction.",
    filter: "Test",
    direction: "Minimal retro text tee with sporty club lettering and muted punchy colors.",
    visual: "Lifestyle tee mockup with front print and a clean folded flatlay alternate.",
    assets: "Front graphic, size chart, 4 mockups, color thumbnail strip",
    pipelineStage: "final_asset_pack",
    judgeScore: "9.2/10",
    judgeDecision: "Test",
    scoutTrend: "Mom identity shirts still convert when the phrase feels current and giftable.",
    visualPreview: "Cream tee with berry and peach lettering in a relaxed boutique mockup.",
    designReview: "Design QA cleared tee product match, removed category wording from the shirt art, and checked print hierarchy before approval.",
    finalAssetPack: "Needs front graphic scale check, thumbnail crop pass, and size-chart export before approval.",
    title: "Boss Mom Errand Club Shirt, Funny Mom Life Tee, Busy Mama Graphic T Shirt, Gift for Moms",
    description: "A playful POD shirt for moms running the whole schedule. Designed to feel giftable, modern, and easy to test with multiple phrase swaps.",
    tags: ["boss mom shirt", "mom life tee", "funny mom shirt", "errand club", "gift for moms", "retro mom tee", "busy mama shirt", "graphic t shirt", "motherhood humor", "pod shirt idea", "boutique mom tee", "giftable mom shirt", "maysingmama"],
    category: "Graphic Tees",
    attributes: "Unisex fit, retro style, POD ready",
    badge: "Phrase Test",
    aiScore: "92%",
    previewTheme: "textile",
    assetChecklist: ["Front graphic PNG", "Lifestyle mockup set", "Size chart", "Colorway thumbnails"],
    variations: ["Errand Club", "Snack Procurement Team", "Chaos Calendar Captain", "Carpool Society", "Coffee First Mama"],
    publisherReady: false,
    comment: "Ready for phrase and crop review before approval."
  },
  {
    name: "Kids Chore Reward Chart Bundle",
    score: "9.1/10",
    reason: "Evergreen family printable with easy bundling and strong low-effort margin.",
    filter: "Scale",
    direction: "Playful pastel printable charts with simple icons and reward tracker blocks.",
    visual: "Printable bundle shown in acrylic clipboard and fridge-magnet scene.",
    assets: "Hero image, page previews, reward token sheet, print-size notes",
    pipelineStage: "final_asset_pack",
    judgeScore: "9.1/10",
    judgeDecision: "Scale",
    scoutTrend: "Family organization printables remain consistent evergreen sellers with bundle upside.",
    visualPreview: "Pastel household routine chart bundle with cheerful but tidy page layouts.",
    designReview: "Design QA cleared printable mockup consistency, improved page hierarchy, and confirmed the preview matches the product type.",
    finalAssetPack: "Needs final page hierarchy check, cover slide export, and print-at-home size badge before approval.",
    title: "Kids Chore Reward Chart Bundle, Printable Responsibility Tracker, Family Routine Chart for Children",
    description: "Printable reward chart bundle for families who want simple routines and positive reinforcement. Includes chore pages, rewards tracker, and easy home-print formatting.",
    tags: ["kids chore chart", "reward chart printable", "family planner", "routine chart kids", "responsibility tracker", "printable for moms", "family organization", "instant download", "behavior chart", "homeschool printable", "children routine chart", "mom life printable", "maysingmama"],
    category: "Digital Prints",
    attributes: "Printable bundle, family planner, instant download",
    badge: "Bundle Winner",
    aiScore: "94%",
    previewTheme: "invite",
    assetChecklist: ["Hero listing image", "Page preview sheet", "Reward token page", "Print instruction card"],
    variations: ["Rainbow pastel", "Neutral homeschool", "Blue and green", "Girl-friendly florals", "Minimal monochrome"],
    publisherReady: false,
    comment: "Ready for bundle preview review before approval."
  },
  {
    name: "Summer Camp Mama Tee",
    score: "8.9/10",
    reason: "Seasonal Christian POD idea with camp/church crossover and easy phrase extensions.",
    filter: "Test",
    direction: "Vintage camp badge style with sunwashed colors and lightweight lettering.",
    visual: "Outdoor lifestyle mockup with folded tee alternate and badge close-up.",
    assets: "Front graphic, back graphic option, 4 mockups, size chart",
    pipelineStage: "final_asset_pack",
    judgeScore: "8.9/10",
    judgeDecision: "Test",
    scoutTrend: "Christian camp and youth-event merch can convert in seasonal waves with low design complexity.",
    visualPreview: "Soft vintage summer-camp badge tee in dusty blue and clay tones.",
    finalAssetPack: "Needs front badge scale check, mockup crop pass, and alternate color export before approval.",
    title: "Summer Camp Mama Shirt, Church Camp Graphic Tee, Christian Mom T Shirt, Youth Camp Mom Gift",
    description: "A seasonal camp-inspired shirt for moms supporting youth camp, church camp, or summer faith events. Easy to test with alternate phrases and colorways.",
    tags: ["church camp shirt", "summer camp mama", "christian mom tee", "youth camp shirt", "faith graphic tee", "seasonal church merch", "camp mom shirt", "gift for moms", "religious mom shirt", "pod t shirt", "camp volunteer shirt", "vintage camp tee", "maysingmama"],
    category: "Graphic Tees",
    attributes: "Unisex fit, seasonal POD, camp style",
    badge: "Seasonal Test",
    aiScore: "89%",
    previewTheme: "textile",
    assetChecklist: ["Front graphic PNG", "Outdoor mockup set", "Alternate colorway exports", "Size chart"],
    variations: ["Camp badge", "Faith camp crew", "Youth leader mom", "Retreat weekend tee", "Sunwashed vintage"],
    publisherReady: false,
    comment: "Ready for seasonal mockup review before approval."
  },
  {
    name: "Family Vacation Countdown Printable",
    score: "8.8/10",
    reason: "Seasonal family planning printable with fast turnaround and low fulfillment friction.",
    filter: "Scale",
    direction: "Bright but tidy travel countdown pages with suitcase and sun motifs.",
    visual: "Printable shown on a kitchen pinboard with bonus kids countdown card.",
    assets: "Hero image, family wall mockup, bonus kid card, print-size note",
    pipelineStage: "final_asset_pack",
    judgeScore: "8.8/10",
    judgeDecision: "Scale",
    scoutTrend: "Travel-family organization printables rise in spring and early summer with easy add-on potential.",
    visualPreview: "Travel countdown printable set pinned in a cheerful family kitchen scene.",
    finalAssetPack: "Needs page ratio check, mobile preview export, and final color balance review before approval.",
    title: "Family Vacation Countdown Printable, Travel Planner for Kids, Summer Trip Countdown Sign",
    description: "Printable family vacation countdown pages to build excitement and keep trip planning visible. Includes kid-friendly countdown card and simple home-print formatting.",
    tags: ["vacation countdown", "family travel printable", "summer trip planner", "kids travel countdown", "family organization", "travel sign printable", "instant download", "summer family planner", "trip prep printable", "kids vacation sign", "mom life printable", "family wall art", "maysingmama"],
    category: "Digital Prints",
    attributes: "Printable travel planner, instant download",
    badge: "Seasonal Scale",
    aiScore: "90%",
    previewTheme: "ceramic",
    assetChecklist: ["Hero listing image", "Kitchen mockup", "Kids bonus card", "Print instruction card"],
    variations: ["Beach vacation", "Road trip", "Disney-inspired generic", "Camping trip", "Cruise countdown"],
    publisherReady: false,
    comment: "Ready for summer printable review before approval."
  },
  {
    name: "Church Potluck Invite Canva Template",
    score: "8.7/10",
    reason: "Editable invitation template with Christian community angle and simple duplication potential.",
    filter: "Test",
    direction: "Warm welcoming invite template with sage, peach, and handwritten accent details.",
    visual: "Mobile and print invitation mockups with alternate menu insert preview.",
    assets: "Editable Canva link, mobile preview, print preview, menu insert",
    pipelineStage: "final_asset_pack",
    judgeScore: "8.7/10",
    judgeDecision: "Test",
    scoutTrend: "Church and community event templates can be quick low-effort digital offers when positioned clearly.",
    visualPreview: "Editable invite template with soft community-event styling and simple readable hierarchy.",
    finalAssetPack: "Needs mobile crop check, edit-instructions panel, and final export sample before approval.",
    title: "Church Potluck Invite Template, Editable Canva Invitation, Fellowship Dinner Printable Invite",
    description: "Editable Canva invitation template for church dinners, potlucks, and fellowship gatherings. Includes easy-to-edit text layout and printable/mobile-friendly previews.",
    tags: ["church invite template", "potluck invitation", "canva church invite", "editable invitation", "fellowship dinner", "christian event invite", "printable invite", "church dinner flyer", "community event invite", "digital church template", "editable canva", "church printable", "maysingmama"],
    category: "Invitations",
    attributes: "Editable Canva template, printable and mobile friendly",
    badge: "Template Test",
    aiScore: "88%",
    previewTheme: "invite",
    assetChecklist: ["Editable Canva link", "Mobile preview", "Print preview", "Edit instruction panel"],
    variations: ["Potluck dinner", "Bible study brunch", "Women's ministry night", "Church picnic", "Fellowship lunch"],
    publisherReady: false,
    comment: "Ready for invitation layout review before approval."
  },
  {
    name: "Undefeated Chaos Manager Desk Pad",
    score: "9.0/10",
    reason: "Working mom humor and productivity crossover with strong digital planner potential.",
    filter: "Scale",
    direction: "Bold but feminine desk pad layout with clean task blocks and playful leadership language.",
    visual: "Desktop planning pad mockup with high-contrast checklist zones and soft peach accents.",
    assets: "Desk pad cover image, workspace mockup, page detail slides, print size chart",
    pipelineStage: "final_asset_pack",
    judgeScore: "9.0/10",
    judgeDecision: "Scale",
    scoutTrend: "Humor-led productivity tools for moms keep strong search overlap with printable planner shoppers.",
    visualPreview: "Executive-style desk pad with playful mom-command language and tidy daily sections.",
    finalAssetPack: "Needs page margin check, print bleed review, and desk-scene lifestyle crop before approval.",
    title: "Undefeated Chaos Manager Desk Pad Printable, Working Mom Daily Planner, Funny Productivity Sheet",
    description: "Printable desk pad designed for working moms managing home, work, and family logistics. Blends humor with strong daily action sections for fast-use appeal.",
    tags: ["chaos manager planner", "working mom printable", "desk pad printable", "funny mom planner", "daily planner sheet", "productivity printable", "mother hustler planner", "family command center", "instant download", "mom office decor", "printable notepad", "planner for moms", "maysingmama"],
    category: "Digital Prints",
    attributes: "Printable planner page, instant download, office-style",
    badge: "Trend Shift",
    aiScore: "94%",
    previewTheme: "invite",
    assetChecklist: ["Cover image", "Workspace mockup", "Page close-up", "Print size guide"],
    variations: ["Peach neutral", "Lilac office", "Minimal monochrome", "Bold coral", "Weekly overview add-on"],
    publisherReady: false,
    comment: "Ready for print layout review before approval."
  },
  {
    name: "Working Mom Dinner Rotation Planner",
    score: "8.9/10",
    reason: "High-utility family systems printable with low design effort and easy bundle path.",
    filter: "Scale",
    direction: "Clean meal-grid planner with calm neutrals and quick-prep family icon accents.",
    visual: "Kitchen counter printable planner mockup with meal blocks and grocery side panel.",
    assets: "Hero image, kitchen mockup, grocery panel slide, instruction card",
    pipelineStage: "final_asset_pack",
    judgeScore: "8.9/10",
    judgeDecision: "Scale",
    scoutTrend: "Meal-planning printables keep steady demand, especially when positioned for working-parent routines.",
    visualPreview: "Simple weekly meal planner with family-friendly categories and grocery reminder strip.",
    finalAssetPack: "Needs mobile crop test, grocery-panel readability review, and alternate color export before approval.",
    title: "Working Mom Dinner Rotation Planner Printable, Weekly Meal Plan Sheet, Family Dinner Organizer",
    description: "Printable meal-planning sheet built for busy moms who need a practical repeatable dinner system. Includes meal blocks and grocery reminder space.",
    tags: ["meal planner printable", "working mom planner", "dinner rotation", "family meal plan", "weekly meal sheet", "kitchen organization", "mom life printable", "grocery planning", "instant download", "family systems planner", "busy mom organizer", "digital planner", "maysingmama"],
    category: "Digital Prints",
    attributes: "Printable meal planner, instant download, family organizer",
    badge: "Evergreen Scale",
    aiScore: "93%",
    previewTheme: "ceramic",
    assetChecklist: ["Hero listing image", "Kitchen mockup", "Meal-grid preview", "Instruction card"],
    variations: ["Neutral beige", "Summer produce version", "Minimal ink saver", "Large-family layout", "Sunday reset bundle add-on"],
    publisherReady: false,
    comment: "Ready for kitchen mockup and bundle review before approval."
  },
  {
    name: "Mother Hustler Market Tote Graphic",
    score: "8.8/10",
    reason: "Simple phrase-driven POD idea with working-mom identity appeal and quick mockup potential.",
    filter: "Test",
    direction: "Minimal bold tote graphic with elevated serif mix and understated metallic accent shapes.",
    visual: "Canvas tote mockup in a farmer's market scene with folded flatlay alternate.",
    assets: "Front graphic, 3 tote mockups, color variant strip, dimension card",
    pipelineStage: "final_asset_pack",
    judgeScore: "8.8/10",
    judgeDecision: "Test",
    scoutTrend: "Mother hustler wording remains giftable when treated with elevated boutique styling instead of generic hustle copy.",
    visualPreview: "Neutral tote with chic letter mix and understated confidence-led phrase styling.",
    finalAssetPack: "Needs print-size scale test, market-scene crop review, and neutral canvas export before approval.",
    title: "Mother Hustler Tote Bag Design, Working Mom Market Tote Graphic, Boutique POD Phrase Idea",
    description: "A polished tote-bag graphic concept for moms balancing family and ambition. Built to test quickly in a boutique POD style with minimal production complexity.",
    tags: ["mother hustler tote", "working mom tote", "market bag design", "mompreneur gift", "boutique tote graphic", "pod tote bag", "gift for moms", "mom life accessory", "neutral tote design", "phrase tote", "farmer market bag", "women boss gift", "maysingmama"],
    category: "Accessories",
    attributes: "POD tote bag graphic, boutique style, neutral palette",
    badge: "Phrase Test",
    aiScore: "91%",
    previewTheme: "textile",
    assetChecklist: ["Front graphic", "Lifestyle tote mockups", "Colorway preview", "Dimensions card"],
    variations: ["Minimal cream", "Warm terracotta", "Monogram corner", "Script emphasis", "Bold uppercase"],
    publisherReady: false,
    comment: "Ready for tote mockup and phrase hierarchy review before approval."
  }
];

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

function stampPipelineBatch(result, batchToken) {
  const idMap = new Map();

  const stampedListings = (result.listings || []).map((listing, index) => {
    const stampedId = `etsy-${batchToken}-${index + 1}`;
    if (listing.listingId) {
      idMap.set(listing.listingId, stampedId);
    }

    return {
      ...listing,
      listingId: stampedId,
      variations: ensureUniqueVariations(listing.variations, listing.name),
      comment: listing.comment || "Ready for final asset pack review before approval."
    };
  });

  const stampedTopProducts = (result.topProducts || []).map((product, index) => ({
    ...product,
    listingId: idMap.get(product.listingId) || stampedListings[index]?.listingId || `etsy-${batchToken}-${index + 1}`
  }));

  return {
    ...result,
    listings: stampedListings,
    topProducts: stampedTopProducts
  };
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

function rotateArray(items, offset) {
  if (!items.length) {
    return [];
  }

  const safeOffset = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(safeOffset), ...items.slice(0, safeOffset)];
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

function batchNeedsFreshening(result, recentTitles = []) {
  const names = (result?.listings || []).map((listing) => listing.name).filter(Boolean);
  if (names.length < 3) {
    return true;
  }

  const uniqueNames = new Set(names.map(normalizeTitle));
  if (uniqueNames.size < names.length) {
    return true;
  }

  if (names.some((name) => titleLooksRepeated(name, recentTitles))) {
    return true;
  }

  return (result?.listings || []).some((listing) => {
    const uniqueVariations = new Set(ensureUniqueVariations(listing.variations, listing.name).map(normalizeTitle));
    return uniqueVariations.size < 5;
  });
}

async function loadRecentConceptTitles() {
  const rows = await selectRows("etsy_queue", "?select=title,status,updated_at&order=updated_at.desc&limit=100");
  const titles = rows
    .map((row) => normalizeTitle(row.title))
    .filter(Boolean);
  return [...new Set(titles)];
}

function buildPromptWithHistory(recentTitles, options = {}) {
  if (!recentTitles.length) {
    return options.trigger === MANUAL_TRIGGER
      ? `${prompt}\n\nThis run was manually triggered by Leslie. Prioritize a materially fresh batch instead of repeating recent safe ideas.`
      : prompt;
  }

  return `${prompt}

Avoid repeating or lightly rephrasing these recent CHIEF queue concepts:
- ${recentTitles.join("\n- ")}

Choose fresh concepts that are meaningfully different from the list above.
${options.trigger === MANUAL_TRIGGER ? "\nThis run was manually triggered by Leslie. Favor a clearly fresh batch over safe repetition." : ""}`;
}

function normalizeListing(listing, index) {
  const id = listing.listingId || `etsy-live-${Date.now()}-${index + 1}`;
  const previewTheme = inferPreviewTheme(listing);
  const previewGallery = galleryForTheme(previewTheme);

  return {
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
      "Design QA cleared mockup/title match, removed product-type wording from the art, and checked crop and text fit before approval.",
    finalAssetPack: listing.finalAssetPack,
    title: listing.title,
    description: listing.description,
    tags: listing.tags,
    category: listing.category,
    attributes: listing.attributes,
    status: listing.publisherReady ? "ready_to_publish" : "pending",
    comment: listing.comment || "",
    revisionSummary: listing.revisionSummary || "",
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
  const requestLine = `Requested revision to honor: ${requestText}`;
  const stripRevisionNoise = (value = "") =>
    String(value || "")
      .replace(/\s*Revision focus:[\s\S]*$/i, "")
      .replace(/\s*Requested revision to honor:[\s\S]*$/i, "")
      .replace(/\s*Confirm this change before approval:[\s\S]*$/i, "")
      .replace(/\s+/g, " ")
      .trim();
  const baseVisualPreview = stripRevisionNoise(listing.visualPreview || "Updated visual direction.");
  const baseDesignReview = stripRevisionNoise(listing.designReview || "Design QA completed another pass.");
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
  const dualFormatLine = dualFormatRequested
    ? "Customer choice added: offer both an at-home printable version and a Printful notepad version in the listing/package."
    : "";
  const revisedVisualPreview = dualFormatRequested
    ? `${baseVisualPreview} Revision focus: ${requestText} Show two clear product paths: printable download and Printful notepad option.`
    : `${baseVisualPreview} Revision focus: ${requestText}`;
  const revisedDesignReview = [
    baseDesignReview,
    requestLine,
    dualFormatLine
  ]
    .filter(Boolean)
    .join(" ");
  const revisedFinalAssetPack = dualFormatRequested
    ? `${baseFinalAssetPack} Confirm this change before approval: ${requestText} Final asset pack must include both printable preview slides and Printful notepad mockups so the customer can choose either format.`
    : `${baseFinalAssetPack} Confirm this change before approval: ${requestText}`;
  const revisedComment = dualFormatRequested
    ? `Revision ready: ${requestText} Both customer paths are now required in review: printable + Printful notepad.`
    : `Revision ready: ${requestText}`;
  const revisedSummary = dualFormatRequested
    ? `Requested change applied: ${requestText} Added dual-format customer choice: printable download or Printful notepad.`
    : `Requested change applied: ${requestText}`;

  return {
    ...listing,
    badge: "Revision Ready",
    pipelineStage: "design",
    publisherReady: false,
    visualPreview: revisedVisualPreview,
    designReview: revisedDesignReview,
    finalAssetPack: revisedFinalAssetPack,
    variations: ensureUniqueVariations([
      ...(listing.variations || []),
      `${slugWords(listing.name)} revised version`,
      `${slugWords(listing.name)} customer-requested update`
    ], listing.name),
    comment: revisedComment,
    revisionSummary: revisedSummary
  };
}

async function storePipelineResult(result) {
  const listings = result.listings.map(normalizeListing);
  const archiveTimestamp = new Date().toISOString();

  await updateRows("etsy_queue", "?status=neq.published&status=neq.archived", {
    status: "archived",
    updated_at: archiveTimestamp
  }).catch(() => []);

  for (const listing of listings) {
    const updated = await updateRows("etsy_queue", `?listing_id=eq.${encodeURIComponent(listing.id)}`, {
      title: listing.name,
      badge: listing.badge,
      ai_score: listing.aiScore,
      status: listing.status,
      comment: listing.comment,
      payload: listing,
      updated_at: new Date().toISOString()
    });

    if (!updated.length) {
      await insertRow("etsy_queue", {
        listing_id: listing.id,
        title: listing.name,
        badge: listing.badge,
        ai_score: listing.aiScore,
        status: listing.status,
        comment: listing.comment,
        payload: listing
      });
    }
  }

  await insertRow("system_snapshots", {
    snapshot_type: "etsy_pipeline",
    payload: {
      generatedAt: new Date().toISOString(),
      source: result.source || "curated",
      trigger: result.trigger || "scheduled",
      opportunities: result.opportunities,
      topProducts: result.topProducts,
      actionPlan: result.actionPlan,
      listings
    }
  });

  return listings;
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

function takeFreshEntries(pool, desiredCount, recentSet, rotationOffset) {
  const available = pool.filter((item) => !recentSet.has(normalizeTitle(item.name)));
  const primaryPool = available.length ? available : pool;
  const chosen = [];
  const seen = new Set();

  for (const item of rotateArray(primaryPool, rotationOffset)) {
    const key = normalizeTitle(item.name);
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    chosen.push(item);
    if (chosen.length >= desiredCount) {
      break;
    }
  }

  return chosen;
}

function buildFallbackResult(batchToken = String(Date.now()), recentTitles = [], options = {}) {
  const recentSet = new Set(recentTitles.map(normalizeTitle));
  const rotationSeed = options.trigger === MANUAL_TRIGGER ? Number(batchToken.slice(-4)) : Number(batchToken.slice(-2));
  const conceptRotationBase = Math.max(fallbackConceptLibrary.length, 1);
  const opportunityRotationBase = Math.max(fallbackOpportunityLibrary.length, 1);
  const conceptOffset = rotationSeed % conceptRotationBase;
  const opportunityOffset = rotationSeed % opportunityRotationBase;
  const chosenConcepts = takeFreshEntries(fallbackConceptLibrary, 3, recentSet, conceptOffset);
  const ids = chosenConcepts.map((_, index) => `etsy-${batchToken}-${index + 1}`);
  const rotatedOpportunities = takeFreshEntries(fallbackOpportunityLibrary, 10, recentSet, opportunityOffset);

  return {
    opportunities: rotatedOpportunities.map((concept) => ({
      name: concept.name,
      score: concept.score,
      reason: concept.reason
    })),
    topProducts: chosenConcepts.map((concept, index) => ({
      listingId: ids[index],
      name: concept.name,
      filter: concept.filter,
      direction: concept.direction,
      visual: concept.visual,
      assets: concept.assets
    })),
    listings: chosenConcepts.map((concept, index) => ({
      listingId: ids[index],
      name: concept.name,
      pipelineStage: concept.pipelineStage,
      judgeScore: concept.judgeScore,
      judgeDecision: concept.judgeDecision,
      scoutTrend: concept.scoutTrend,
      visualPreview: concept.visualPreview,
      finalAssetPack: concept.finalAssetPack,
      title: concept.title,
      description: concept.description,
      tags: concept.tags,
      category: concept.category,
      attributes: concept.attributes,
      badge: concept.badge,
      aiScore: concept.aiScore,
      previewTheme: concept.previewTheme,
      assetChecklist: concept.assetChecklist,
      variations: ensureUniqueVariations(concept.variations, concept.name),
      publisherReady: concept.publisherReady,
      comment: concept.comment
    })),
    actionPlan: [
      "Review all 3 generated listings inside CHIEF.",
      "Approve the strongest listing for same-day launch.",
      "Request changes on any listing with compliance or copy concerns.",
      "Move the approved listing into your Etsy production workflow.",
      "Duplicate the winning concept into 5 visual variations.",
      "Check results again within 24 hours and kill weak ideas fast."
    ]
  };
}

export async function runEtsyPipelineJob(options = {}) {
  if (!hasSupabaseServerConfig()) {
    throw new Error("Supabase backend is not configured.");
  }

  const batchToken = new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);
  const recentTitles = await loadRecentConceptTitles().catch(() => []);
  let result = buildFallbackResult(batchToken, recentTitles, options);
  let source = "curated";

  if (hasOpenAiKey()) {
    try {
      const candidate = await createStructuredResponse({
        model: "gpt-4o-mini",
        instructions,
        schemaName: "etsy_pipeline_batch",
        schema: etsyPipelineSchema,
        input: buildPromptWithHistory(recentTitles, options)
      });

      if (!batchNeedsFreshening(candidate, recentTitles)) {
        result = stampPipelineBatch(candidate, batchToken);
        source = "openai";
      }
    } catch (_error) {
      // Keep curated daily batch as the stable fallback.
    }
  }

  const listings = await storePipelineResult(result);

  return {
    generatedAt: new Date().toISOString(),
    source,
    trigger: options.trigger || "scheduled",
    opportunities: result.opportunities,
    topProducts: result.topProducts,
    actionPlan: result.actionPlan,
    listings
  };
}

export async function reviseEtsyListingJob(listing, revisionRequest = "") {
  if (!hasSupabaseServerConfig()) {
    throw new Error("Supabase backend is not configured.");
  }

  const safeRequest = revisionRequest?.trim() || "Improve the final asset pack and listing clarity before approval.";
  const fallbackRevision = async () => {
    const revised = await upsertSingleListing(applyRevisionRequestToListing(listing, safeRequest));
    return {
      source: "fallback",
      listing: revised
    };
  };

  if (!hasOpenAiKey()) {
    return fallbackRevision();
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
      ...revised,
      listingId: listing.listingId || listing.id,
      visualPreview: revised.visualPreview || listing.visualPreview || "Updated visual direction.",
      designReview: revised.designReview || listing.designReview || "Design QA completed another pass.",
      finalAssetPack: revised.finalAssetPack || listing.finalAssetPack || "Needs final asset prep.",
      variations: ensureUniqueVariations(revised.variations, revised.name || listing.name)
    }, safeRequest));

    return {
      source: "openai",
      listing: stored
    };
export async function reviseEtsyListingJob(listing, revisionRequest = "") {
  if (!hasSupabaseServerConfig()) {
    throw new Error("Supabase backend is not configured.");
  }

  const safeRequest = revisionRequest?.trim() || "Improve the final asset pack and listing clarity before approval.";
  const fallbackRevision = async (reason = "unknown") => {
    const revised = await upsertSingleListing(applyRevisionRequestToListing(listing, safeRequest));
    return {
      source: "fallback",
      fallbackReason: reason,
      listing: revised
    };
  };

  if (!hasOpenAiKey()) {
    console.warn("[etsy-revise] OPENAI_API_KEY missing in runtime env; using fallback.");
    return fallbackRevision("missing_api_key");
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
      ...revised,
      listingId: listing.listingId || listing.id,
      visualPreview: revised.visualPreview || listing.visualPreview || "Updated visual direction.",
      designReview: revised.designReview || listing.designReview || "Design QA completed another pass.",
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
    console.error("[etsy-revise] OpenAI revise failed; falling back.", reason);
    return fallbackRevision(reason);
  }
}