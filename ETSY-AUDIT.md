# Mr. Etsy | Opportunity review
December 22, 2026 · Staged for integration

## Decision

Hold deployment. This branch extends the historical CHIEF repair branch b64e4da. The live CHIEF 3.0 UI differs from app.js here. Its sync showed 14 approved designs waiting for Printful and no new designs ready. The December 17 frontend archive offers copy preparation and lacks the complete application, including etsyQuality.js. Confirm the deployed source revision and port these changes to that revision before rollout. No changes to production, seller listings, ads, or existing approvals were made.

## Why change the generator

The historical schema required ten opportunities and three listings. Curated fallback scores survived generation failure. No search evidence or cost ledger was required. Missing review text could claim a design passed. The preview code could substitute stock or generated art. The replacement can return zero proposals. It ranks qualified topics by searches per listing, checks competing solutions, keeps creative concepts separate and inserts reviewed products only as pending. It does not automatically publish.

## Two research decisions

**Hold a generic basketball rotation planner.** [An Etsy spreadsheet](https://www.etsy.com/listing/1606255588/basketball-rotation-youth-5v5) already offers balanced playing time. [Other tools](https://app.thehoopsgeek.com/features/rotation-maker) compete beyond Etsy. Test a narrower problem with volunteer coaches. Can a substitute coach recover from a late arrival using a paper backup that preserves completed shifts? Check odd rosters, injuries, local minimums and situations where equal minutes are impossible.

**Research a slushie rental quote and refill planner first.** [Rental flyers](https://www.etsy.com/listing/1733311994/slushie-machine-rentals-flyer) and [equipment ROI tools](https://www.etsy.com/listing/4553871049/) address adjacent needs. This limited search establishes neither demand nor scarcity. Compare “party rental calculator”, “slushie rental” and “drink calculator” against the exact job. Keep distinct queries separate. Check non-Etsy substitutes. Reject if operators prefer a free calculator or broad traffic has little rental intent.

Prototype three linked outputs. A quote compares one, two and three machines. A prep sheet converts expected servings into batches using actual usable fill and cup size. A customer handoff card shows what is included without revealing costs. Never infer throughput from tank capacity. Flag missing recovery times, short events, negative inputs, inconsistent units and jobs beyond capacity. Recheck against completed, de-identified rentals before making performance claims.

**Design review plan.** Show the filled-in quote first. Crop to a small phone tile and ask an unfamiliar operator to identify the product and file format. Then show the input cells, refill schedule, customer handoff and software requirements. Use labels alongside color and verify monochrome printing. Require independent completion of a sample quote without coaching. No actual product or gallery has passed these tests yet.

**Marketing experiment.** After owner approval, lead with “Slushie Machine Rental Calculator and Event Quote Spreadsheet” if that matches the built file. Start with organic Etsy discovery. In week two compare the quote-led cover with a refill-led cover while holding price and copy steady. Compare similar traffic periods and account for seasonality. At day 30 review visits, orders, refunds, support minutes and contribution per visit. Treat low traffic as inconclusive. Revisit the keyword if exposure is weak, the offer if visits fail to convert, and costs if sales lose money. No ad spend proposed.

## Evidence contract and assumptions

Set ETSY_RESEARCH_JSON server-side to a JSON array. See fixture() and final() in tests/etsy-research.test.mjs for field names. Test records are synthetic and must never be used in production. Dashboard input cannot supply these records. Missing evidence returns a research hold. There is no automatic data collection. A trusted operator or importer must validate the source, timestamps, costs and test records. The program checks their structure, not their authenticity.

1. Capture a dated [Etsy Marketplace Insights](https://help.etsy.com/hc/en-us/articles/35122361353239) observation per query. Record the prior 30 days of searches and listings, evidence reference, buyer, problem, unmet need and type. Sample the first ten or more distinct relevant organic listing IDs in order. Record what each actually solves. Do not confuse listings with sellers or searches with orders.
2. Trial criteria are at least 500 searches, at least one search per listing, no more than 20% direct solutions and evidence within 14 days. These are provisional filters, not Etsy benchmarks. Backtest against shop outcomes. Review at most three qualifying topics per invocation. Check the most recent 100 queue titles for similarity.
3. Enter integer USD cents, an explicit cost basis, checked timestamp, whole discount percentage and maximum orders allowed to recover setup. Count design time in setup and variable labor in labor. Include seller shipping expense, customer shipping revenue, support, returns reserve, ads, other costs and tax collected. Use explicit zero where appropriate. The one-unit US model applies [listing, transaction and processing fees](https://www.etsy.com/sell) and stress tests an additional [15% offsite ad charge](https://help.etsy.com/hc/en-us/articles/360000338367) conservatively including tax. Confirm actual seller terms and prevent double counting. Require at least 25% stressed contribution margin and recovery within the supplied order limit. This excludes income taxes and unallocated overhead. No sales forecast is implied.
4. Without final, the AI drafts three different approaches. Build the selected prototype and recost the actual design. Supply final with immutable version-specific image URLs, buyer copy, named reviewer and test evidence. Recheck rights, delivery, buyer task, edge case, phone crop, print or functional proof, copy accuracy and marketing. Change version whenever copy or assets change. Only use nonprivate images cleared for model review. The model critiques the actual gallery. A pass only requests owner review.

## Verification before release

Run npm test with Node 24. Network services are mocked. Validate authenticated access, rate limits, model compatibility, image loading, production schema including nullable ai_score, preview behavior and concurrent reruns in isolated staging. Queue insertion and snapshot storage are separate writes. Reconcile after partial failures before retry. Confirm revision and publishing endpoints enforce fresh review separately. This code controls new proposals only. Do not deploy the historical web root over CHIEF 3.0.
