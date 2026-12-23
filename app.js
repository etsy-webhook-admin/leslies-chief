const STORAGE_KEYS = {
  etsyListings: "chief-etsy-listings",
  contentOverrides: "chief-content-overrides"
};
const ASSET_VERSION = "2026-04-26-reset-c";
const APPROVAL_LANES = [
  {
    key: "review",
    label: "Needs Review",
    statuses: ["pending"],
    summary: "Fresh Etsy items waiting for your approval review.",
    tone: "review"
  },
  {
    key: "publish",
    label: "Ready to Publish",
    statuses: ["ready_to_publish"],
    summary: "Listings marked ready to publish wait here for your final upload step.",
    tone: "publish"
  },
  {
    key: "approved",
    label: "Approved",
    statuses: ["approved"],
    summary: "Approved listings stay here until you move them toward publish.",
    tone: "approved"
  },
  {
    key: "changes",
    label: "Needs Changes",
    statuses: ["changes_requested"],
    summary: "Listings you sent back for revision will appear here.",
    tone: "changes"
  },
  {
    key: "archive",
    label: "Published Archive",
    statuses: ["published"],
    summary: "Published Etsy items can stay here for reference and reuse.",
    tone: "archive"
  },
  {
    key: "rejected",
    label: "Rejected",
    statuses: ["rejected"],
    summary: "Rejected concepts stay here for archive and lessons learned.",
    tone: "rejected"
  }
];

const data = window.chiefData;
const baseContent = window.chiefContent;
const content = mergeDeep(structuredClone(baseContent), loadState(STORAGE_KEYS.contentOverrides, {}));

const state = {
  listings: mergeListings(loadState(STORAGE_KEYS.etsyListings, []), []),
  backendMode: "connecting",
  backendError: "",
  lastAgentRun: "",
  latestSnapshotAt: "",
  latestBatchSource: "",
  latestBatchTrigger: "",
  focusLaneKey: "",
  expandedLanes: new Set(),
  activeRequestIds: new Set(),
  previewListingId: "",
  previewImageIndex: 0
};

persistLocalAccessFromQuery();

const nodes = {
  todayFocusList: document.getElementById("todayFocusList"),
  heroGreeting: document.getElementById("heroGreeting"),
  statusSummary: document.getElementById("statusSummary"),
  ribbonStatus: document.getElementById("ribbonStatus"),
  activeAgentCount: document.getElementById("activeAgentCount"),
  automationCount: document.getElementById("automationCount"),
  timeSavedStat: document.getElementById("timeSavedStat"),
  approvalSummaryBadge: document.getElementById("approvalSummaryBadge"),
  approvalBoard: document.getElementById("approvalBoard"),
  topAgentGrid: document.getElementById("topAgentGrid"),
  decisionStrip: document.getElementById("decisionStrip"),
  kpiGrid: document.getElementById("kpiGrid"),
  highlightsGrid: document.getElementById("highlightsGrid"),
  performanceRings: document.getElementById("performanceRings"),
  dailyList: document.getElementById("dailyList"),
  agentStatusGrid: document.getElementById("agentStatusGrid"),
  opportunityList: document.getElementById("opportunityList"),
  topProducts: document.getElementById("topProducts"),
  agentGrid: document.getElementById("agentGrid"),
  roadmapList: document.getElementById("roadmapList"),
  accessLinks: document.getElementById("accessLinks"),
  weeklyList: document.getElementById("weeklyList"),
  refreshButton: document.getElementById("refreshButton"),
  resetButton: document.getElementById("resetButton"),
  runEtsyPipelineButton: document.getElementById("runEtsyPipelineButton"),
  connectionBadge: document.getElementById("connectionBadge"),
  connectionNote: document.getElementById("connectionNote"),
  agentRunSummary: document.getElementById("agentRunSummary"),
  previewModal: document.getElementById("previewModal"),
  previewTitle: document.getElementById("previewTitle"),
  previewArt: document.getElementById("previewArt"),
  previewStatus: document.getElementById("previewStatus"),
  previewStage: document.getElementById("previewStage"),
  previewScore: document.getElementById("previewScore"),
  previewGallery: document.getElementById("previewGallery"),
  previewScout: document.getElementById("previewScout"),
  previewJudge: document.getElementById("previewJudge"),
  previewBuilder: document.getElementById("previewBuilder"),
  previewDesign: document.getElementById("previewDesign"),
  previewRevision: document.getElementById("previewRevision"),
  previewFinalPack: document.getElementById("previewFinalPack"),
  previewSeoTitle: document.getElementById("previewSeoTitle"),
  previewDescription: document.getElementById("previewDescription"),
  previewTags: document.getElementById("previewTags"),
  previewPublisher: document.getElementById("previewPublisher"),
  previewAssets: document.getElementById("previewAssets"),
  previewVariations: document.getElementById("previewVariations"),
  previewNoteInput: document.getElementById("previewNoteInput"),
  previewQueueButton: document.getElementById("previewQueueButton"),
  closePreviewButton: document.getElementById("closePreviewButton")
};

renderDashboard();
nodes.refreshButton.addEventListener("click", hydrateLiveSnapshot);
nodes.resetButton.addEventListener("click", resetState);
nodes.runEtsyPipelineButton.addEventListener("click", runEtsyPipeline);
nodes.closePreviewButton.addEventListener("click", closePreviewModal);
nodes.previewQueueButton?.addEventListener("click", focusCurrentPreviewListing);
nodes.previewModal.querySelectorAll("[data-modal-action]").forEach((button) => {
  button.addEventListener("click", handleModalApprovalAction);
});
nodes.previewModal.addEventListener("click", (event) => {
  if (event.target.dataset.closePreview === "true") {
    closePreviewModal();
  }
});
hydrateLiveSnapshot();

function renderDashboard() {
  renderHero();
  renderApprovalHub();
  renderTopOperations();
  renderKpis();
  renderQuickActions();
  renderPerformance();
  renderAutomations();
  renderAgentStatus();
  renderOpportunityBoard();
  renderTopProducts();
  renderAgents();
  renderRoadmap();
  renderAccessLinks();
  renderWeekly();
  renderConnectionStatus();
}

function renderHero() {
  nodes.heroGreeting.textContent = content.overview.greeting;
  nodes.statusSummary.textContent = content.overview.statusSummary;
  const pendingApprovals = state.listings.filter((item) => item.status === "pending").length;
  nodes.ribbonStatus.textContent = `${pendingApprovals} waiting`;
  nodes.activeAgentCount.textContent = `${data.agents.length} / ${data.agents.length}`;
  nodes.automationCount.textContent = content.heroStats.automationCount;
  nodes.timeSavedStat.textContent = `${data.quickWins.length} queued`;
  nodes.todayFocusList.innerHTML = content.overview.focusToday.map((item) => `<div>${escapeHtml(item)}</div>`).join("");
}

function renderTopOperations() {
  nodes.topAgentGrid.innerHTML = data.agents
    .map((agent) => {
      const normalizedStatus = (agent.status || "Active").toLowerCase().replaceAll(" ", "-");
      return `
        <div class="top-agent-card" style="${agentAccentStyle(agent)}">
          <div style="display:flex; justify-content:space-between; gap:10px; align-items:start;">
            <div class="agent-title-lockup">
              <div class="agent-token" style="${agentAccentStyle(agent)}">${escapeHtml(agent.icon || agent.name.charAt(0))}</div>
              <div>
              <strong>${escapeHtml(agent.name)}</strong>
              <div class="agent-mini-role">${escapeHtml(agent.role)}</div>
              </div>
            </div>
            <span class="status-pill ${escapeHtml(normalizedStatus)}">${escapeHtml(agent.status || "Active")}</span>
          </div>
          <div class="metric-line">${escapeHtml(agent.highlightMetric || agent.role)}</div>
          <p>${escapeHtml(agent.highlightDetail || agent.role)}</p>
          <div class="top-agent-actions">
            <button class="small-pill" data-run-agent="${agent.id}">Run now</button>
          </div>
        </div>
      `;
    })
    .join("");

  nodes.topAgentGrid.querySelectorAll("button[data-run-agent]").forEach((button) => {
    button.addEventListener("click", handleAgentRun);
  });

  const decisionListings = getDecisionListings();

  nodes.decisionStrip.innerHTML = decisionListings
    .map((listing) => {
      const shortStatus = formatStatusShort(listing.status);
      const statusClass = statusClassForListing(listing.status);
      return `
        <button class="decision-card decision-card-button" data-open-preview="${listing.id}" aria-label="Open ${escapeHtml(listing.name)} preview">
          <span class="decision-preview${previewClasses(listing)}" style="${buildPreviewStyle(listing)}"></span>
          <div>
            <h4>${escapeHtml(listing.name)}</h4>
            <p>${escapeHtml(listing.badge || "Listing mockup")}</p>
            <p class="decision-stage">${escapeHtml(formatPipelineStage(listing.pipelineStage))}</p>
            <p style="margin-top:6px;" class="light-copy">AI screening score: ${escapeHtml(listing.aiScore ?? "Not scored")}</p>
            <div style="margin-top:8px;">
              <span class="status-pill ${statusClass}">${escapeHtml(shortStatus)}</span>
            </div>
          </div>
        </button>
      `;
    })
    .join("");

  nodes.decisionStrip.querySelectorAll("[data-open-preview]").forEach((button) => {
    button.addEventListener("click", handlePreviewOpen);
  });
}

function getDecisionListings() {
  const actionableStatuses = ["pending", "changes_requested", "ready_to_publish"];
  const actionable = state.listings
    .filter((listing) => actionableStatuses.includes(listing.status))
    .sort(compareListingsForBoard);

  if (actionable.length >= 3) {
    return actionable.slice(0, 3);
  }

  const fallback = state.listings
    .filter((listing) => !actionableStatuses.includes(listing.status) && listing.status !== "published")
    .sort(compareListingsForBoard);

  return [...actionable, ...fallback].slice(0, 3);
}

function renderApprovalHub() {
  const reviewReady = state.listings.filter((item) => ["pending", "changes_requested"].includes(item.status)).length;
  const latestLabel = state.latestSnapshotAt ? ` | ${formatGeneratedTime(state.latestSnapshotAt)}` : "";
  const sourceLabel = state.latestBatchSource ? ` | ${formatSourceLabel(state.latestBatchSource, state.latestBatchTrigger)}` : "";
  const decisionListings = getDecisionListings();
  nodes.approvalSummaryBadge.textContent = `${reviewReady} need review${sourceLabel}${latestLabel}`;
  nodes.approvalBoard.innerHTML = `
    <section class="approval-lane lane-today-batch${state.focusLaneKey === "today_batch" ? " lane-focus" : ""}" data-lane-key="today_batch">
      <div class="approval-lane-head">
        <div>
          <strong>Today's Batch</strong>
          <p class="lane-copy">These are the same live Etsy decisions shown at the top of the landing page.</p>
        </div>
        <div class="approval-lane-tools">
          <span class="soft-pill">${decisionListings.length}</span>
        </div>
      </div>
      <div class="approval-strip lane-strip">
        ${
          decisionListings.length
            ? decisionListings.map((listing) => renderApprovalCard(listing)).join("")
            : `<div class="approval-empty">Run EtsyGPT to load today's active approval batch here.</div>`
        }
      </div>
    </section>
  ` + APPROVAL_LANES
    .map((lane) => {
      const laneListings = state.listings
        .filter((listing) => lane.statuses.includes(listing.status))
        .sort(compareListingsForBoard);
      const isCollapsible = ["archive", "rejected"].includes(lane.key);
      const isExpanded = state.expandedLanes.has(lane.key) || state.focusLaneKey === lane.key;
      if (isCollapsible && !isExpanded) {
        return `
          <section class="approval-lane ${escapeHtml(`lane-${lane.tone}`)} approval-lane-collapsed" data-lane-key="${lane.key}">
            <div class="approval-lane-head">
              <div>
                <strong>${escapeHtml(lane.label)}</strong>
                <p class="lane-copy">${escapeHtml(lane.summary)}</p>
              </div>
              <div class="approval-lane-tools">
                <span class="soft-pill">${laneListings.length}</span>
                <button class="small-pill" type="button" data-toggle-lane="${lane.key}">Show</button>
              </div>
            </div>
          </section>
        `;
      }

      return `
        <section class="approval-lane ${escapeHtml(`lane-${lane.tone}`)}${state.focusLaneKey === lane.key ? " lane-focus" : ""}" data-lane-key="${lane.key}">
          <div class="approval-lane-head">
            <div>
              <strong>${escapeHtml(lane.label)}</strong>
              <p class="lane-copy">${escapeHtml(lane.summary)}</p>
            </div>
            <div class="approval-lane-tools">
              <span class="soft-pill">${laneListings.length}</span>
              ${isCollapsible ? `<button class="small-pill" type="button" data-toggle-lane="${lane.key}">Hide</button>` : ""}
            </div>
          </div>
          <div class="approval-strip lane-strip">
            ${
              laneListings.length
                ? laneListings.map((listing) => renderApprovalCard(listing)).join("")
                : `<div class="approval-empty">${escapeHtml(lane.summary)}</div>`
            }
          </div>
        </section>
      `;
    })
    .join("");

  nodes.approvalBoard.querySelectorAll("button[data-action]").forEach((button) => {
    button.addEventListener("click", handleApprovalAction);
  });

  nodes.approvalBoard.querySelectorAll("button[data-toggle-lane]").forEach((button) => {
    button.addEventListener("click", handleLaneToggle);
  });

  nodes.approvalBoard.querySelectorAll("[data-open-preview]").forEach((button) => {
    button.addEventListener("click", handlePreviewOpen);
  });

  if (state.focusLaneKey) {
    const focusLane = nodes.approvalBoard.querySelector(`[data-lane-key="${state.focusLaneKey}"]`);
    focusLane?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function renderKpis() {
  nodes.kpiGrid.innerHTML = content.kpis
    .map(
      (card) => `
        <article class="metric-card ${card.cls}">
          <p class="metric-label">${escapeHtml(card.label)}</p>
          <h3 class="metric-value">${escapeHtml(card.value)}</h3>
          <p class="metric-trend">${escapeHtml(card.trend)}</p>
        </article>
      `
    )
    .join("");
}

function renderQuickActions() {
  nodes.highlightsGrid.innerHTML = content.quickActions
    .map(
      (item) => `
        <div class="quick-action">
          <div>
            <strong>${escapeHtml(item)}</strong>
          </div>
          <span class="quick-arrow">-></span>
        </div>
      `
    )
    .join("");
}

function renderPerformance() {
  nodes.performanceRings.innerHTML = content.performance
    .map(
      (ring) => `
        <div class="ring-card">
          <div class="ring" style="--percent:${ring.percent}%; --ring-color:${ring.color}">
            <strong>${ring.percent}%</strong>
          </div>
          <p>${escapeHtml(ring.label)}</p>
          <p class="ring-note">${escapeHtml(ring.note)}</p>
        </div>
      `
    )
    .join("");
}

function renderAutomations() {
  nodes.dailyList.innerHTML = data.dailyAutomations
    .slice(0, 5)
    .map(
      (item) => `
        <div class="automation-item">
          <div class="automation-head">
            <strong>${escapeHtml(item)}</strong>
            <span class="run-pill">Running</span>
          </div>
          <p class="automation-subtext">Monitor -> summarize -> notify</p>
        </div>
      `
    )
    .join("");
}

function renderAgentStatus() {
  nodes.agentStatusGrid.innerHTML = data.agents
    .slice(0, 9)
    .map(
      (agent) => `
        <div class="status-agent" style="${agentAccentStyle(agent)}">
          <div class="status-agent-top">
            <div class="status-icon" style="${agentAccentStyle(agent)}">${escapeHtml(agent.icon || agent.name.charAt(0))}</div>
            <div>
              <strong>${escapeHtml(agent.name)}</strong>
              <p class="status-role">${escapeHtml(agent.role)}</p>
            </div>
          </div>
          <span class="run-pill">Active</span>
        </div>
      `
    )
    .join("");
}

function renderOpportunityBoard() {
  nodes.opportunityList.innerHTML = data.etsy.opportunities
    .slice(0, 6)
    .map(
      (item, index) => `
        <div class="stack-item">
          <div class="stack-head">
            <strong>${index + 1}. ${escapeHtml(item.name)}</strong>
            <span class="soft-pill">${escapeHtml(item.score)}</span>
          </div>
          <p class="light-copy">${escapeHtml(item.reason)}</p>
        </div>
      `
    )
    .join("");
}

function renderTopProducts() {
  nodes.topProducts.innerHTML = data.etsy.topProducts
    .map(
      (item) => `
        <div class="top-product">
          <div class="stack-head">
            <strong>${escapeHtml(item.name)}</strong>
            <span class="soft-pill">${escapeHtml(item.filter)}</span>
          </div>
          <p class="light-copy"><strong>Direction:</strong> ${escapeHtml(item.direction)}</p>
          <p class="light-copy"><strong>Preview:</strong> ${escapeHtml(item.visual)}</p>
        </div>
      `
    )
    .join("");
}

function renderAgents() {
  nodes.agentGrid.innerHTML = data.agents
    .map(
      (agent) => `
        <div class="agent-card" style="${agentAccentStyle(agent)}">
          <div class="agent-head">
            <div class="agent-title-lockup">
              <div class="agent-token" style="${agentAccentStyle(agent)}">${escapeHtml(agent.icon || agent.name.charAt(0))}</div>
              <strong>${escapeHtml(agent.name)}</strong>
            </div>
            <span class="agent-chip">${escapeHtml(agent.priority)}</span>
          </div>
          <p class="agent-meta">${escapeHtml(agent.role)}</p>
          <p class="light-copy">${escapeHtml(agent.summary)}</p>
          <div class="agent-actions">
            <button class="small-pill" data-run-agent="${agent.id}">Queue agent run</button>
          </div>
        </div>
      `
    )
    .join("");

  nodes.agentGrid.querySelectorAll("button[data-run-agent]").forEach((button) => {
    button.addEventListener("click", handleAgentRun);
  });

  nodes.agentRunSummary.textContent = state.lastAgentRun || "No runs queued yet";
}

function renderRoadmap() {
  nodes.roadmapList.innerHTML = data.roadmap
    .slice(0, 4)
    .map(
      (item, index) => `
        <div class="roadmap-item">
          <strong>${index + 1}. ${escapeHtml(item.title)}</strong>
          <p class="roadmap-copy">${escapeHtml(item.buildNow)}</p>
        </div>
      `
    )
    .join("");
}

function renderAccessLinks() {
  const origin = window.location.origin;
  const links = [origin];
  const localOverride = window.localStorage.getItem("chief-local-access-url");
  if (localOverride && !links.includes(localOverride)) {
    links.push(localOverride);
  }

  nodes.accessLinks.innerHTML = links
    .map(
      (link) => `
        <a class="access-link" href="${escapeHtml(link)}" target="_blank" rel="noreferrer">
          <strong>${escapeHtml(link)}</strong>
          <p class="access-caption">Open on this device or your phone</p>
        </a>
      `
    )
    .join("");
}

function renderWeekly() {
  nodes.weeklyList.innerHTML = data.weeklyAutomations
    .slice(0, 3)
    .map(
      (item) => `
        <div class="stack-item">
          <strong>${escapeHtml(item)}</strong>
        </div>
      `
    )
    .join("");
}

async function hydrateLiveSnapshot() {
  const snapshotUrls = ["/api/snapshot", "/.netlify/functions/chief-snapshot"];

  for (const url of snapshotUrls) {
    try {
      const response = await fetch(url, { headers: { accept: "application/json" } });
      if (!response.ok) {
        continue;
      }

      const snapshot = await response.json();
      applyLiveSnapshot(snapshot);
      renderDashboard();
      return;
    } catch (_error) {
      // Keep local static mode working without a backend.
    }
  }

  state.backendMode = "offline";
  state.backendError = "Live snapshot could not be reached from this device.";
  renderConnectionStatus();
}

function applyLiveSnapshot(snapshot) {
  state.backendMode = snapshot.backendMode || "mock";
  state.backendError = snapshot.backendError || "";
  state.latestSnapshotAt = snapshot.generatedAt || "";

  if (snapshot.kpis && Array.isArray(snapshot.kpis)) {
    content.kpis = snapshot.kpis;
  }

  if (snapshot.quickActions && Array.isArray(snapshot.quickActions)) {
    content.quickActions = snapshot.quickActions;
  }

  if (snapshot.agents && Array.isArray(snapshot.agents)) {
    const liveMap = new Map(snapshot.agents.map((agent) => [agent.id, agent]));
    data.agents = data.agents.map((agent) => {
      const live = liveMap.get(agent.id);
      return live ? { ...agent, ...live } : agent;
    });
  }

  if (snapshot.etsy && Array.isArray(snapshot.etsy.listings)) {
    state.listings = snapshot.etsy.listings.map((listing) => {
      const existing = state.listings.find((item) => item.id === listing.id) || {};
      const merged = { ...existing, ...listing };
      const previewTheme = inferPreviewTheme(merged);
      const previewGallery = getPreviewGallery({ ...merged, previewTheme });
      return {
        ...merged,
        previewTheme,
        previewGallery,
        previewImage: previewGallery[0] || merged.previewImage || "",
        revisionSummary: merged.revisionSummary || ""
      };
    });
    persistState(STORAGE_KEYS.etsyListings, state.listings);
  }

  if (snapshot.etsy?.opportunities && Array.isArray(snapshot.etsy.opportunities)) {
    data.etsy.opportunities = snapshot.etsy.opportunities;
  }

  if (snapshot.etsy?.topProducts && Array.isArray(snapshot.etsy.topProducts)) {
    data.etsy.topProducts = snapshot.etsy.topProducts;
  }

  state.latestBatchSource = snapshot.etsy?.source || "";
  state.latestBatchTrigger = snapshot.etsy?.trigger || "";
}

async function handleApprovalAction(event) {
  const { action, id } = event.currentTarget.dataset;
  const input = document.querySelector(`textarea[data-comment="${id}"]`);
  const comment = input ? input.value.trim() : "";
  await performApprovalAction(action, id, comment);
}

async function handleModalApprovalAction(event) {
  const action = event.currentTarget.dataset.modalAction;
  const comment = nodes.previewNoteInput ? nodes.previewNoteInput.value.trim() : "";
  await performApprovalAction(action, state.previewListingId, comment);
}

const pendingReviewIds = new Set();

async function performApprovalAction(action, id, comment = "") {
  const originalListing = state.listings.find((item) => item.id === id);
  const listing = originalListing ? structuredClone(originalListing) : null;
  if (!listing) {
    return;
  }

  const reviewFlowActions = new Set(["approve", "reject", "changes", "publish"]);

  if (action === "preview") {
    openPreviewModal(listing);
    return;
  }

  if (action === "export") {
    exportListingPackage(listing);
    state.lastAgentRun = `${listing.name} package exported`;
    renderDashboard();
    return;
  }

  if (!["approve", "reject", "changes", "publish", "archive", "comment"].includes(action) || pendingReviewIds.has(id)) return;
  pendingReviewIds.add(id);
  const previousLastAgentRun = state.lastAgentRun;
  const previousFocusLaneKey = state.focusLaneKey;
  listing.comment = comment;

  if (action === "approve") {
    listing.status = "approved";
    listing.pipelineStage = "publisher";
    listing.publisherReady = false;
    state.lastAgentRun = `${listing.name} moved to Approved`;
    state.focusLaneKey = "approved";
  }

  if (action === "reject") {
    listing.status = "rejected";
    state.lastAgentRun = `${listing.name} moved to Rejected`;
    state.focusLaneKey = "rejected";
  }

  if (action === "changes") {
    listing.status = "changes_requested";
    listing.pipelineStage = "design";
    listing.publisherReady = false;
    listing.revisionSummary = comment
      ? `Requested change submitted: ${comment}`
      : "Requested change submitted and sent back for revision.";
    state.lastAgentRun = `${listing.name} sent back for changes`;
    state.focusLaneKey = "changes";
  }

  if (action === "publish") {
    listing.status = "ready_to_publish";
    listing.publisherReady = true;
    listing.pipelineStage = "publisher";
    state.lastAgentRun = `${listing.name} moved to Ready to Publish`;
    state.focusLaneKey = "publish";
  }

  if (action === "archive") {
    listing.status = "published";
    listing.publisherReady = true;
    listing.pipelineStage = "publisher";
    listing.publishedAt = new Date().toISOString();
    state.lastAgentRun = `${listing.name} moved to Published Archive`;
    state.focusLaneKey = "archive";
  }

  if (action === "comment") {
    state.lastAgentRun = `${listing.name} note saved`;
  }

  // Persist and remove from review only after the server confirms the write.
  try {
    if (action === "changes") {
      const reviseResponse = await fetch("/api/etsy-revise", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json"
        },
        body: JSON.stringify({
          listing,
          revisionRequest: listing.comment || "Please improve the final asset pack and revise before approval."
        })
      });

      const revisePayload = await reviseResponse.json().catch(() => ({}));
      if (!reviseResponse.ok || revisePayload.ok !== true || !revisePayload.listing) {
        throw new Error(revisePayload.error || "Etsy revision failed.");
      }

        if (revisePayload?.listing && typeof revisePayload.listing === "object") {
          const mergedRevision = { ...listing, ...revisePayload.listing };
          const previewTheme = inferPreviewTheme(mergedRevision);
          const previewGallery = getPreviewGallery({ ...mergedRevision, previewTheme });
          const revisedListing = {
          ...mergedRevision,
          id: mergedRevision.id || mergedRevision.listingId || listing.id,
          listingId: mergedRevision.listingId || mergedRevision.id || listing.listingId,
          status: "pending",
          pipelineStage: "design",
          publisherReady: false,
          comment: mergedRevision.comment || `Revision prepared: ${listing.comment || "Requested changes acknowledged."}`,
          revisionSummary:
            mergedRevision.revisionSummary ||
            `Requested change applied: ${listing.comment || "Requested changes acknowledged."}`,
            previewTheme,
            previewGallery,
            previewImage: previewGallery[0] || mergedRevision.previewImage || ""
          };
          state.listings = [
            revisedListing,
            ...state.listings.filter((item) => item.id !== listing.id)
          ];
          persistState(STORAGE_KEYS.etsyListings, state.listings);
          renderDashboard();
          }
    
          state.lastAgentRun = `${listing.name}: listing text revised; artwork still needs verification`;
          state.focusLaneKey = "today_batch";
          await hydrateLiveSnapshot();
          advanceReviewFlow(listing.id);
          return;
        }

    const response = await fetch("/api/etsy-review", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json"
      },
      body: JSON.stringify({
        listingId: id,
        ...(originalListing.updatedAt ? { expectedUpdatedAt: originalListing.updatedAt } : {}),
        decision: listing.status,
        comment: listing.comment || "",
        listing
      })
    });

    const saved = await response.json().catch(() => ({}));
    if (!response.ok || saved.ok !== true || saved.backendReady !== true) {
      throw new Error(saved.error || "Live approval sync failed.");
    }
    state.listings = state.listings.map((item) => item.id === id
      ? { ...listing, ...(saved.listing || {}) } : item);
    persistState(STORAGE_KEYS.etsyListings, state.listings);
    state.backendError = "";
    renderDashboard();

      await hydrateLiveSnapshot();
      if (reviewFlowActions.has(action)) {
        advanceReviewFlow(listing.id);
      } else {
        closePreviewModal();
      }
    } catch (error) {
      state.lastAgentRun = previousLastAgentRun;
      state.focusLaneKey = previousFocusLaneKey;
      state.backendError = `Review was not confirmed. Your item remains available. ${error.message}`;
      renderConnectionStatus();
    } finally {
      pendingReviewIds.delete(id);
    }
  }

function handlePreviewOpen(event) {
  const listingId = event.currentTarget.dataset.openPreview;
  const listing = state.listings.find((item) => item.id === listingId);
  if (!listing) {
    return;
  }

  openPreviewModal(listing);
}

function focusCurrentPreviewListing() {
  const listing = state.listings.find((item) => item.id === state.previewListingId);
  if (!listing) {
    return;
  }

  state.focusLaneKey = "today_batch";
  closePreviewModal();
  renderApprovalHub();
  const card = nodes.approvalBoard.querySelector(`[data-card-id="${listing.id}"]`);
  card?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function getReviewableListings() {
  const actionableStatuses = new Set(["pending", "changes_requested", "ready_to_publish"]);
  return state.listings.filter((listing) => actionableStatuses.has(listing.status));
}

function getNextReviewableListing(currentId) {
  const reviewable = getReviewableListings();
  if (!reviewable.length) {
    return null;
  }

  const currentIndex = reviewable.findIndex((listing) => listing.id === currentId);
  if (currentIndex === -1) {
    return reviewable[0];
  }

  return reviewable[currentIndex + 1] || reviewable[currentIndex - 1] || null;
}

function advanceReviewFlow(currentId) {
  const nextListing = getNextReviewableListing(currentId);
  if (!nextListing) {
    closePreviewModal();
    state.focusLaneKey = "today_batch";
    renderApprovalHub();
    return;
  }

  openPreviewModal(nextListing);
}

function handleLaneToggle(event) {
  const laneKey = event.currentTarget.dataset.toggleLane;
  if (!laneKey) {
    return;
  }

  if (state.expandedLanes.has(laneKey)) {
    state.expandedLanes.delete(laneKey);
  } else {
    state.expandedLanes.add(laneKey);
  }

  renderApprovalHub();
}

async function handleAgentRun(event) {
  const button = event.currentTarget;
  const agentId = button.dataset.runAgent;
  if (!agentId || state.activeRequestIds.has(agentId)) {
    return;
  }

  state.activeRequestIds.add(agentId);
  button.disabled = true;
  button.textContent = "Queuing...";

  try {
    const response = await fetch("/api/agent-run", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json"
      },
      body: JSON.stringify({ agentId })
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(payload.error || "Agent run failed.");
    }

    const agent = data.agents.find((item) => item.id === agentId);
    state.lastAgentRun = `${agent ? agent.name : agentId} queued just now`;
    renderDashboard();
  } catch (error) {
    state.lastAgentRun = error.message || "Agent run could not be queued.";
    renderDashboard();
  } finally {
    state.activeRequestIds.delete(agentId);
  }
}

async function runEtsyPipeline() {
  nodes.runEtsyPipelineButton.disabled = true;
  nodes.runEtsyPipelineButton.textContent = "Generating...";
  state.backendError = "";
  renderConnectionStatus();

  try {
    const response = await fetch("/api/etsy-pipeline", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json"
      },
      body: JSON.stringify({ trigger: "manual_dashboard_run" })
    });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || "Etsy pipeline generation failed.");
      }
  
      applyLiveSnapshot({
        generatedAt: payload.generatedAt,
        backendMode: state.backendMode || "supabase",
        etsy: {
          opportunities: payload.opportunities || [],
          topProducts: payload.topProducts || [],
          source: payload.source || "",
          trigger: payload.trigger || ""
        },
        quickActions: payload.actionPlan || []
      });
      renderDashboard();
      state.lastAgentRun = `EtsyGPT generated ${payload.listings?.length || 0} approval items just now (${formatSourceLabel(payload.source, payload.trigger)})`;
      await hydrateLiveSnapshot();
  } catch (error) {
    state.backendError = error.message || "Etsy pipeline generation failed.";
    renderConnectionStatus();
  } finally {
    nodes.runEtsyPipelineButton.disabled = false;
    nodes.runEtsyPipelineButton.textContent = "Run EtsyGPT";
    renderDashboard();
  }
}

function renderConnectionStatus() {
  const mode = state.backendMode || "connecting";
  const modeLabel = formatBackendMode(mode);
  nodes.connectionBadge.textContent = `Backend: ${modeLabel}`;
  nodes.connectionBadge.className = `connection-badge ${mode}`;

  if (state.backendError) {
    nodes.connectionNote.textContent = state.backendError;
    return;
  }

  if (mode === "supabase") {
    const freshness = state.latestSnapshotAt ? ` Last Etsy batch: ${formatGeneratedTime(state.latestSnapshotAt)}.` : "";
    nodes.connectionNote.textContent = `Live Cloudflare + Supabase backend is connected.${freshness}`;
    return;
  }

  if (mode === "fallback") {
    nodes.connectionNote.textContent = "Live backend is connected, but some database data is still falling back.";
    return;
  }

  if (mode === "mock") {
    nodes.connectionNote.textContent = "Dashboard is using starter data until live tables are filled.";
    return;
  }

  if (mode === "offline") {
    nodes.connectionNote.textContent = "Could not reach the live backend from this device.";
    return;
  }

  nodes.connectionNote.textContent = "Checking Supabase and automation endpoints.";
}

function resetState() {
  localStorage.removeItem(STORAGE_KEYS.etsyListings);
  state.listings = [];
  renderDashboard();
  hydrateLiveSnapshot();
}

function renderApprovalCard(listing) {
  const statusClass = statusClassForListing(listing.status);
  const previewTheme = inferPreviewTheme(listing);
  const previewListing = { ...listing, previewTheme };
  const displayBadge = listing.revisionSummary && listing.status === "pending" ? "Revision Ready" : listing.badge;
  const revisionClass = listing.revisionSummary && listing.status === "pending" ? " revision-highlight" : "";
  return `
    <article class="approval-card ${escapeHtml(statusClass)}${revisionClass}" data-card-id="${listing.id}">
      <button class="approval-preview ${escapeHtml(previewTheme)}${previewClasses(previewListing)}" style="${buildPreviewStyle(previewListing)}" data-open-preview="${listing.id}" aria-label="Open ${escapeHtml(listing.name)} preview"></button>
      <div class="approval-meta-top">
        <span class="approval-badge${listing.revisionSummary && listing.status === "pending" ? " approval-badge-revision" : ""}">${escapeHtml(displayBadge)}</span>
        <span class="status-pill ${statusClass}">${escapeHtml(formatStatusShort(listing.status))}</span>
      </div>
      <div class="approval-stage-line">
        <span class="stage-chip">${escapeHtml(formatPipelineStage(listing.pipelineStage))}</span>
        <span class="light-copy">${escapeHtml(listing.judgeDecision || "Review")}</span>
      </div>
      <div>
        <h4 class="approval-title">${escapeHtml(listing.name)}</h4>
        <p class="approval-price">${escapeHtml(listing.category)}</p>
      </div>
      <p class="approval-helper">${escapeHtml(listing.scoutTrend || "Trend rationale loading...")}</p>
      ${listing.designReview ? `<p class="approval-note"><strong>Design:</strong> ${escapeHtml(listing.designReview)}</p>` : ""}
      ${listing.comment ? `<p class="approval-note"><strong>Your Requested Changes:</strong> ${escapeHtml(listing.comment)}</p>` : ""}
      ${listing.revisionSummary ? `<p class="approval-note approval-note-strong"><strong>Applied Update:</strong> ${escapeHtml(listing.revisionSummary)}</p>` : ""}
      <p class="approval-score">AI Score: ${escapeHtml(listing.aiScore)}</p>
      <textarea data-comment="${listing.id}" placeholder="Add review note...">${escapeHtml(listing.comment)}</textarea>
      <div class="approval-actions">
        <button class="small-pill primary" data-action="preview" data-id="${listing.id}">Preview</button>
        <button class="small-pill" data-action="changes" data-id="${listing.id}">Request Changes</button>
        <button class="small-pill primary" data-action="approve" data-id="${listing.id}">Approve</button>
        <button class="small-pill" data-action="publish" data-id="${listing.id}">Ready to Publish</button>
        <button class="small-pill" data-action="export" data-id="${listing.id}">Export Package</button>
        <button class="small-pill" data-action="archive" data-id="${listing.id}">Mark Published</button>
        <button class="small-pill" data-action="reject" data-id="${listing.id}">Reject</button>
        <button class="small-pill" data-action="comment" data-id="${listing.id}">Save Note</button>
      </div>
    </article>
  `;
}

function openPreviewModal(listing) {
  const previewTheme = inferPreviewTheme(listing);
  const previewListing = { ...listing, previewTheme };
  state.previewListingId = listing.id;
  state.previewImageIndex = 0;
  nodes.previewTitle.textContent = listing.name;
  nodes.previewStatus.textContent = formatStatusShort(listing.status);
  nodes.previewStatus.className = `soft-pill ${statusClassForListing(listing.status)}`;
  nodes.previewStage.textContent = formatPipelineStage(listing.pipelineStage);
  nodes.previewScore.textContent = `AI Score ${listing.aiScore || "N/A"}`;
  nodes.previewScout.textContent = listing.scoutTrend || "Scout insight not added yet.";
  nodes.previewJudge.textContent = `${listing.judgeDecision || "Review"}${listing.judgeScore ? ` | ${listing.judgeScore}` : ""}`;
  nodes.previewBuilder.textContent = listing.visualPreview || "Visual direction not added yet.";
  if (nodes.previewDesign) {
    nodes.previewDesign.textContent =
      listing.designReview ||
      "Design QA should confirm the mockup matches the product type, remove product-type words from the art, and catch crop or text-fit problems before approval.";
  }
  if (nodes.previewRevision) {
    nodes.previewRevision.innerHTML = listing.revisionSummary
      ? `
        <strong>Your Requested Changes:</strong> ${escapeHtml(listing.comment || "No saved change request.")}<br />
        <strong>Applied Update:</strong> ${escapeHtml(listing.revisionSummary)}
      `
      : "No requested changes have been applied to this listing yet.";
  }
  nodes.previewFinalPack.textContent =
    listing.revisionSummary
      ? `${listing.finalAssetPack || "Final Etsy image sizing, exports, and polish still need review before approval."} Revision update: ${listing.revisionSummary}`
      : listing.finalAssetPack || "Final Etsy image sizing, exports, and polish still need review before approval.";
  nodes.previewSeoTitle.textContent = listing.title || "SEO title not added yet.";
  nodes.previewDescription.textContent = listing.description || "Description not added yet.";
  nodes.previewPublisher.textContent = listing.publisherReady
    ? "This listing is packaged for manual Etsy upload now. When Etsy API access is added later, this same stage can publish automatically."
    : "This listing must pass your approval after the final asset pack is reviewed.";
  nodes.previewTags.innerHTML = (listing.tags || []).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("");
  nodes.previewAssets.innerHTML = (listing.assetChecklist || []).map((item) => `<span>${escapeHtml(item)}</span>`).join("");
  nodes.previewVariations.innerHTML = (listing.variations || []).map((item) => `<span>${escapeHtml(item)}</span>`).join("");
  if (nodes.previewNoteInput) {
    nodes.previewNoteInput.value = listing.comment || "";
  }
  renderPreviewGallery(previewListing);
  nodes.previewModal.classList.remove("hidden");
  nodes.previewModal.setAttribute("aria-hidden", "false");
}

function closePreviewModal() {
  nodes.previewModal.classList.add("hidden");
  nodes.previewModal.setAttribute("aria-hidden", "true");
}

function renderPreviewGallery(listing) {
  const gallery = getPreviewGallery(listing);
  const currentImage = gallery[state.previewImageIndex] || gallery[0] || "";
  const previewTheme = inferPreviewTheme(listing);
  const previewListing = { ...listing, previewTheme, previewImage: currentImage };
  nodes.previewArt.className = `approval-preview preview-modal-art ${previewTheme}${previewClasses(previewListing)}`.trim();
  nodes.previewArt.style.cssText = buildPreviewStyle(previewListing);
  nodes.previewGallery.innerHTML = gallery
    .map(
      (image, index) => `
        <button
          type="button"
          class="preview-thumb${index === state.previewImageIndex ? " active" : ""}"
          data-preview-index="${index}"
          style="background-image:url('${escapeHtml(versionedAssetUrl(image))}')"
          aria-label="Preview variation ${index + 1}"
        ></button>
      `
    )
    .join("");

  nodes.previewGallery.querySelectorAll("button[data-preview-index]").forEach((button) => {
    button.addEventListener("click", () => {
      state.previewImageIndex = Number(button.dataset.previewIndex || 0);
      renderPreviewGallery(listing);
    });
  });
}

nodes.previewGallery?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-preview-index]");
  if (!button) {
    return;
  }

  state.previewImageIndex = Number(button.dataset.previewIndex || 0);
  const listing = state.listings.find((item) => item.id === state.previewListingId);
  if (!listing) {
    return;
  }

  renderPreviewGallery(listing);
});

function loadState(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : structuredClone(fallback);
  } catch (_error) {
    return structuredClone(fallback);
  }
}

function mergeListings(savedListings, fallbackListings) {
  const savedMap = new Map((savedListings || []).map((listing) => [listing.id, listing]));
  const merged = (fallbackListings || []).map((listing) => ({
    ...listing,
    ...(savedMap.get(listing.id) || {})
  }));
  const existingIds = new Set(merged.map((listing) => listing.id));
  const extras = (savedListings || []).filter((listing) => !existingIds.has(listing.id));
  return [...extras, ...merged];
}

function mergeDeep(target, source) {
  if (!source || typeof source !== "object") {
    return target;
  }

  for (const [key, value] of Object.entries(source)) {
    if (Array.isArray(value)) {
      target[key] = value;
      continue;
    }

    if (value && typeof value === "object") {
      target[key] = mergeDeep(target[key] && typeof target[key] === "object" ? target[key] : {}, value);
      continue;
    }

    target[key] = value;
  }

  return target;
}

function persistState(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function formatStatusShort(status) {
  if (status === "approved") return "Approved";
  if (status === "ready_to_publish") return "Ready to Publish";
  if (status === "changes_requested") return "Changes Requested";
  if (status === "published") return "Published";
  if (status === "rejected") return "Rejected";
  return "Pending";
}

function formatBackendMode(mode) {
  if (mode === "supabase") return "Live";
  if (mode === "fallback") return "Partial";
  if (mode === "mock") return "Starter";
  if (mode === "offline") return "Offline";
  return "Connecting";
}

function formatGeneratedTime(value) {
  try {
    return new Date(value).toLocaleString([], {
      hour: "numeric",
      minute: "2-digit",
      month: "short",
      day: "numeric"
    });
  } catch (_error) {
    return value;
  }
}

function formatSourceLabel(source, trigger = "") {
  const base = source === "openai" ? "AI batch" : source === "curated" ? "curated batch" : source || "batch";
  if (trigger === "manual_dashboard_run") {
    return `${base}, manual run`;
  }

  return base;
}

function formatPipelineStage(stage) {
  if (!stage) return "Scout";
  if (stage === "design") return "Design";
  if (stage === "final_asset_pack") return "Final Asset Pack";
  return stage
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function nextRevisionStage(stage) {
  if (stage === "publisher") return "final_asset_pack";
  if (stage === "final_asset_pack") return "final_asset_pack";
  if (stage === "closer") return "final_asset_pack";
  return "builder";
}

function statusClassForListing(status) {
  if (status === "approved") return "active";
  if (status === "ready_to_publish") return "ready-to-publish";
  if (status === "changes_requested") return "changes-requested";
  if (status === "published") return "published";
  if (status === "rejected") return "rejected";
  return "pending";
}

function laneKeyForStatus(status) {
  const lane = APPROVAL_LANES.find((item) => item.statuses.includes(status));
  return lane?.key || "review";
}

function compareListingsForBoard(a, b) {
  const order = {
    pending: 0,
    ready_to_publish: 1,
    approved: 2,
    changes_requested: 3,
    published: 4,
    rejected: 5
  };

  const orderA = order[a.status] ?? 99;
  const orderB = order[b.status] ?? 99;
  if (orderA !== orderB) {
    return orderA - orderB;
  }

  const scoreA = Number.parseInt(String(a.aiScore || "").replace("%", ""), 10) || 0;
  const scoreB = Number.parseInt(String(b.aiScore || "").replace("%", ""), 10) || 0;
  if (scoreA !== scoreB) {
    return scoreB - scoreA;
  }

  return String(a.name || "").localeCompare(String(b.name || ""));
}

function buildPreviewStyle(listing) {
  const previewImage = getPreviewImage(listing);
  if (!previewImage) {
    return "";
  }

  const layers = [];
  const revisionOverlay = getRevisionOverlayImage(listing);
  if (revisionOverlay) {
    layers.push(`url('${escapeHtml(revisionOverlay)}')`);
  }

  layers.push(`url('${escapeHtml(versionedAssetUrl(previewImage))}')`);
  return `background-image:${layers.join(",")};`;
}

function previewClasses(listing) {
  return getPreviewImage(listing) ? " has-image" : "";
}

function getPreviewImage(listing) {
  const gallery = getPreviewGallery(listing);
  if (gallery.length) {
    return gallery[0];
  }

  if (listing.previewImage) {
    return listing.previewImage;
  }

  return "";
}

function getRevisionOverlayImage(listing = {}) {
  if (!listing.revisionSummary && !listing.comment) {
    return "";
  }

  const revisionText = getRevisionOverlayText(listing);
  if (!revisionText) {
    return "";
  }

  return buildRevisionOverlayDataUrl(revisionText);
}

function getRevisionOverlayText(listing = {}) {
  const raw = String(
    listing.comment ||
      listing.revisionSummary ||
      listing.designReview ||
      ""
  )
    .replace(/^Requested change submitted:\s*/i, "")
    .replace(/^Requested change applied:\s*/i, "")
    .replace(/^Revision prepared:\s*/i, "")
    .replace(/^Design QA revision applied:\s*/i, "")
    .trim();

  if (!raw) {
    return "Updated after your review";
  }

  const compact = raw
    .replace(/\s+/g, " ")
    .split(/[.!?]/)[0]
    .trim();

  if (compact.length <= 48) {
    return compact;
  }

  return `${compact.slice(0, 45).trim()}...`;
}

function buildRevisionOverlayDataUrl(text) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
      <rect x="14" y="14" width="180" height="28" rx="14" fill="rgba(255,247,231,0.92)" />
      <rect x="22" y="22" width="10" height="10" rx="5" fill="#d98b4a" />
      <text x="40" y="31" font-family="Arial, sans-serif" font-size="10" font-weight="700" letter-spacing="0.8" fill="#8f5a25">REVISION READY</text>
      <rect x="14" y="48" width="214" height="36" rx="14" fill="rgba(255,255,255,0.88)" />
      <text x="26" y="70" font-family="Arial, sans-serif" font-size="10" fill="#6f5a52">${escapeSvgText(text)}</text>
    </svg>
  `)}`;
}

function getPreviewGallery(listing) {
  if (listing.research?.version && Array.isArray(listing.previewGallery)) return listing.previewGallery;
  const curatedGallery = getCuratedMockupGallery(listing);
  if (curatedGallery.length) {
    return curatedGallery;
  }

  const theme = inferPreviewTheme(listing);
  return buildDynamicPreviewGallery(listing, theme);
}

function getCuratedMockupGallery(listing = {}) {
  const key = normalizeMockupKey(listing.name || listing.title || "");
  const galleries = {
    "christian mom prayer journal printable": [
      "./assets/mockups/christian-mom-prayer-journal-printable.png"
    ],
    "boss mom errand club tee": [
      "./assets/mockups/boss-mom-errand-club-tee.png"
    ],
    "mother hustler market tote graphic": [
      "./assets/mockups/mother-hustler-market-tote-graphic.png"
    ],
    "family vacation countdown printable": [
      "./assets/mockups/family-vacation-countdown.png"
    ],
    "church potluck invite canva template": [
      "./assets/mockups/church-potluck-invite.png"
    ],
    "undefeated chaos manager desk pad": [
      "./assets/mockups/undefeated-chaos-manager.png"
    ]
  };

  return galleries[key] || [];
}

function normalizeMockupKey(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function inferPreviewTheme(listing = {}) {
  const text = `${listing.name || ""} ${listing.title || ""} ${listing.category || ""} ${listing.attributes || ""}`.toLowerCase();

  if (
    text.includes("tote") ||
    text.includes("bag")
  ) {
    return "tote";
  }

  if (
    text.includes("tee") ||
    text.includes("shirt") ||
    text.includes("hoodie")
  ) {
    return "shirt";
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

function buildDynamicPreviewGallery(listing, theme) {
  return [0, 1, 2].map((variant) => buildMockupDataUrl(listing, theme, variant));
}

function buildMockupDataUrl(listing, theme, variant = 0) {
  const title = listing.name || listing.title || "New Etsy Listing";
  const subtitle = formatMockupSubtitle(listing);
  const palette = getThemePalette(theme, variant);
  const revisionLabel = listing.revisionSummary ? `<text x="18" y="20" font-family="Arial, sans-serif" font-size="8" font-weight="700" letter-spacing="1.4" fill="${palette.revision || palette.accent}">REVISION READY</text>` : "";
  const lines = splitTitleLines(title, theme === "shirt" ? 3 : theme === "tote" ? 3 : 3, theme === "shirt" ? 12 : theme === "tote" ? 13 : 16);
  const titleMarkup = lines
    .map(
      (line, index) =>
        `<text x="50%" y="${theme === "shirt" ? 118 + index * 16 : theme === "tote" ? 100 + index * 16 : 64 + index * 18}" text-anchor="middle" font-family="Georgia, serif" font-size="${theme === "shirt" ? 12 : theme === "tote" ? 13 : 16}" fill="${palette.text}" letter-spacing="0.6">${escapeSvgText(line)}</text>`
    )
    .join("");

  if (theme === "shirt") {
    return `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
        <defs>
          <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="${palette.bg1}" />
            <stop offset="100%" stop-color="${palette.bg2}" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" rx="24" fill="url(#bg)" />
        ${revisionLabel}
        <circle cx="270" cy="150" r="28" fill="${palette.accentSoft}" opacity="0.55" />
        <circle cx="48" cy="34" r="18" fill="${palette.accentSoft}" opacity="0.38" />
        <path d="M120 28 L200 28 L224 52 L208 156 L112 156 L96 52 Z" fill="${palette.product}" />
        <rect x="128" y="48" width="64" height="12" rx="6" fill="${palette.accent}" opacity="0.92" />
        <rect x="122" y="70" width="76" height="10" rx="5" fill="${palette.accent2}" opacity="0.82" />
        <rect x="130" y="88" width="60" height="8" rx="4" fill="${palette.accent3}" opacity="0.75" />
        ${titleMarkup}
        <text x="160" y="164" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" letter-spacing="1.6" fill="${palette.subtle}">${escapeSvgText(subtitle)}</text>
      </svg>
    `)}`;
  }

  if (theme === "tote") {
    return `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
        <defs>
          <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="${palette.bg1}" />
            <stop offset="100%" stop-color="${palette.bg2}" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" rx="24" fill="url(#bg)" />
        ${revisionLabel}
        <circle cx="38" cy="28" r="18" fill="${palette.accentSoft}" opacity="0.42" />
        <circle cx="274" cy="146" r="22" fill="${palette.accentSoft}" opacity="0.34" />
        <path d="M116 54 C118 36, 131 24, 160 24 C189 24, 202 36, 204 54" stroke="${palette.handle}" stroke-width="6" fill="none" stroke-linecap="round"/>
        <rect x="104" y="50" width="112" height="102" rx="10" fill="${palette.product}" />
        <rect x="118" y="62" width="84" height="78" rx="8" fill="${palette.paper}" />
        <rect x="130" y="128" width="60" height="5" rx="3" fill="${palette.accent3}" opacity="0.56" />
        ${titleMarkup}
        <text x="160" y="148" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" letter-spacing="1.8" fill="${palette.subtle}">${escapeSvgText(subtitle)}</text>
      </svg>
    `)}`;
  }

  if (theme === "invite") {
    return `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
        <defs>
          <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="${palette.bg1}" />
            <stop offset="100%" stop-color="${palette.bg2}" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" rx="24" fill="url(#bg)" />
        ${revisionLabel}
        <rect x="56" y="20" width="208" height="140" rx="14" fill="${palette.product}" />
        <rect x="72" y="36" width="176" height="108" rx="10" fill="${palette.paper}" />
        <circle cx="232" cy="112" r="22" fill="${palette.accentSoft}" opacity="0.72" />
        <circle cx="96" cy="118" r="18" fill="${palette.accent2}" opacity="0.24" />
        <path d="M216 118 C234 88, 262 80, 272 54" stroke="${palette.accent3}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M226 104 L240 96 L238 114 Z" fill="${palette.accent3}" />
        ${titleMarkup}
        <text x="160" y="94" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" letter-spacing="3" fill="${palette.subtle}">${escapeSvgText(subtitle)}</text>
        <rect x="104" y="112" width="112" height="28" rx="10" fill="${palette.accentSoft}" opacity="0.55" />
        <rect x="116" y="120" width="88" height="6" rx="3" fill="${palette.accent}" opacity="0.92" />
        <rect x="122" y="130" width="72" height="5" rx="3" fill="${palette.accent2}" opacity="0.86" />
      </svg>
    `)}`;
  }

  return `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="${palette.bg1}" />
          <stop offset="100%" stop-color="${palette.bg2}" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" rx="24" fill="url(#bg)" />
      ${revisionLabel}
      <rect x="64" y="18" width="136" height="146" rx="14" fill="${palette.product}" />
      <rect x="78" y="30" width="108" height="118" rx="8" fill="${palette.paper}" />
      <circle cx="238" cy="122" r="28" fill="${palette.accentSoft}" opacity="0.54" />
      <rect x="218" y="42" width="58" height="14" rx="7" fill="${palette.accent}" opacity="0.92" />
      <rect x="224" y="66" width="46" height="10" rx="5" fill="${palette.accent2}" opacity="0.78" />
      <rect x="224" y="84" width="50" height="10" rx="5" fill="${palette.accent3}" opacity="0.68" />
      ${titleMarkup}
      <text x="132" y="122" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" letter-spacing="2.4" fill="${palette.subtle}">${escapeSvgText(subtitle)}</text>
      <rect x="98" y="132" width="68" height="6" rx="3" fill="${palette.accent}" opacity="0.72" />
    </svg>
  `)}`;
}

function getThemePalette(theme, variant) {
  const palettes = {
    ceramic: [
      { bg1: "#f7f0df", bg2: "#e7ddc8", product: "#efe7d7", paper: "#fbf8f0", text: "#7c8f66", subtle: "#9d9278", accent: "#b8c69b", accent2: "#d5c59d", accent3: "#a7b98d", accentSoft: "#cfd8b8" },
      { bg1: "#f8ece3", bg2: "#ecd8d4", product: "#f7f2eb", paper: "#fffdfa", text: "#906f7c", subtle: "#b29aa2", accent: "#d7b8c3", accent2: "#e7ceb8", accent3: "#cbb2a8", accentSoft: "#f0d5d0" },
      { bg1: "#eef3e9", bg2: "#dfe8dc", product: "#f8faf6", paper: "#ffffff", text: "#6f8a74", subtle: "#8ba38e", accent: "#a9c1ad", accent2: "#d8d0b7", accent3: "#b7cdb9", accentSoft: "#dbe8d8" }
    ],
    shirt: [
      { bg1: "#f7ecdf", bg2: "#ecdccf", product: "#f8f1e9", paper: "#fffdfa", text: "#8a6254", subtle: "#af8d78", accent: "#d98652", accent2: "#d9b55b", accent3: "#8b9b6f", accentSoft: "#ead0bc", revision: "#b56c87" },
      { bg1: "#f2e8ef", bg2: "#e6d6e7", product: "#fbf7fb", paper: "#ffffff", text: "#7b5b74", subtle: "#a2869a", accent: "#cf87a3", accent2: "#d3b36e", accent3: "#9aa89a", accentSoft: "#e8d0dc", revision: "#b56c87" },
      { bg1: "#efe8de", bg2: "#dfd6ca", product: "#f7f0e7", paper: "#fffdfa", text: "#6f6257", subtle: "#988675", accent: "#c38762", accent2: "#d2b07d", accent3: "#8f9d79", accentSoft: "#e6d5c0", revision: "#b56c87" }
    ],
    tote: [
      { bg1: "#f4eadf", bg2: "#e8d7c9", product: "#e7d5bd", paper: "#f6efe7", text: "#7f5c49", subtle: "#9d7c64", accent: "#b88863", accent2: "#d5b47d", accent3: "#8ea37c", accentSoft: "#e8d8c6", handle: "#b8906e", revision: "#b56c87" },
      { bg1: "#efe5ea", bg2: "#e3d5dd", product: "#e1d1c8", paper: "#f6f0ec", text: "#775663", subtle: "#9b7c87", accent: "#c28b9d", accent2: "#d6b27a", accent3: "#92a28b", accentSoft: "#ead6dd", handle: "#aa8a82", revision: "#b56c87" },
      { bg1: "#ece9df", bg2: "#ddd7c8", product: "#dfd6c6", paper: "#f7f2e9", text: "#696154", subtle: "#8b836f", accent: "#a97f62", accent2: "#c9ad7f", accent3: "#8ca081", accentSoft: "#e3dece", handle: "#9c907b", revision: "#b56c87" }
    ],
    invite: [
      { bg1: "#f4eddc", bg2: "#e7dcc8", product: "#f6f1e6", paper: "#fffdf8", text: "#7d8f6a", subtle: "#a19178", accent: "#b7c89f", accent2: "#d6c69d", accent3: "#98b48a", accentSoft: "#dfe6d4", revision: "#b56c87" },
      { bg1: "#f7ece7", bg2: "#ead9d2", product: "#f8f3ef", paper: "#fffefb", text: "#8d726f", subtle: "#ad9491", accent: "#d9b2a8", accent2: "#c7d1b3", accent3: "#a6bf91", accentSoft: "#edd8cf", revision: "#b56c87" },
      { bg1: "#eef3ee", bg2: "#dde8df", product: "#f7fbf8", paper: "#ffffff", text: "#6d8574", subtle: "#8ea191", accent: "#abc6b4", accent2: "#d4cfae", accent3: "#93b0a0", accentSoft: "#d9e7dc", revision: "#b56c87" }
    ]
  };

  return palettes[theme]?.[variant] || palettes.ceramic[0];
}

function splitTitleLines(title, maxLines = 3, maxChars = 16) {
  const words = String(title || "")
    .replace(/[,/]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const lines = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }

    if (lines.length === maxLines - 1) {
      continue;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines.slice(0, maxLines);
}

function formatMockupSubtitle(listing) {
  if (listing.revisionSummary) {
    return "REVISION READY";
  }
  const category = String(listing.category || "").trim();
  if (category) {
    return category.toUpperCase().slice(0, 28);
  }

  return formatPipelineStage(listing.pipelineStage || "final_asset_pack").toUpperCase();
}

function escapeSvgText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function versionedAssetUrl(url) {
  if (String(url).startsWith("data:image/")) {
    return url;
  }
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${ASSET_VERSION}`;
}

function exportListingPackage(listing) {
  const packageData = buildEtsyExportPackage(listing);
  const fileName = `${slugify(listing.name || "etsy-listing")}-upload-package.json`;
  const blob = new Blob([JSON.stringify(packageData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function buildEtsyExportPackage(listing) {
  return {
    exportedAt: new Date().toISOString(),
    source: "Leslie's CHIEF",
    uploadStatus: listing.status === "published" ? "published_manually" : "ready_for_manual_upload",
    listingId: listing.id,
    pipelineStage: listing.pipelineStage || "publisher",
    name: listing.name || "",
    category: listing.category || "",
    badge: listing.badge || "",
    aiScore: listing.aiScore || "",
    title: listing.title || "",
    description: listing.description || "",
    tags: listing.tags || [],
    scoutTrend: listing.scoutTrend || "",
    judgeDecision: listing.judgeDecision || "",
    judgeScore: listing.judgeScore || "",
    visualPreview: listing.visualPreview || "",
    finalAssetPack: listing.finalAssetPack || "",
    assetChecklist: listing.assetChecklist || [],
    variations: listing.variations || [],
    previewGallery: getPreviewGallery(listing),
    reviewNotes: listing.comment || "",
    publisherChecklist: [
      "Confirm final artwork dimensions and readable text.",
      "Upload hero image plus supporting gallery images to Etsy.",
      "Paste SEO title, description, and tags into Etsy draft listing.",
      "Choose final category, attributes, pricing, and fulfillment settings.",
      "After manual upload, return to CHIEF and click Mark Published."
    ]
  };
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function agentAccentStyle(agent) {
  return agent?.accent ? `--agent-accent:${escapeHtml(agent.accent)};` : "";
}

function persistLocalAccessFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const localAccess = params.get("localAccess");
  if (!localAccess) {
    return;
  }

  localStorage.setItem("chief-local-access-url", localAccess);
  const cleanedUrl = `${window.location.origin}${window.location.pathname}${window.location.hash}`;
  window.history.replaceState({}, "", cleanedUrl);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.getRegistrations()
      .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
      .catch(() => null);

    if ("caches" in window) {
      caches.keys()
        .then((keys) => Promise.all(keys.filter((key) => key.startsWith("chief-cache")).map((key) => caches.delete(key))))
        .catch(() => null);
    }
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

