export function buildMockSnapshot() {
  const now = new Date().toISOString();

  return {
    generatedAt: now,
    kpis: [
      { cls: "revenue", label: "Revenue (30d)", value: "$24,560", trend: "+ 18.2% vs last 30 days" },
      { cls: "orders", label: "Orders (30d)", value: "326", trend: "+ 15.7% vs last 30 days" },
      { cls: "health", label: "Etsy Shop Health", value: "94%", trend: "Excellent" },
      { cls: "tasks", label: "Tasks Automated", value: "128", trend: "+ 34% vs last 7 days" }
    ],
    agents: [
      { id: "slush", status: "Needs attention", highlightMetric: "2 open leads", highlightDetail: "One weekend date is still open and one HOA callback is due." },
      { id: "yellow", status: "Active", highlightMetric: "3 low-stock items", highlightDetail: "Sparkling water and protein bars should be restocked soon." },
      { id: "atlas", status: "Active", highlightMetric: "5 follow-ups due", highlightDetail: "Account visit follow-ups are stacked in Sacramento." },
      { id: "mama", status: "Stable", highlightMetric: "4 home tasks", highlightDetail: "Family admin review is ready for the week." },
      { id: "flex", status: "Stable", highlightMetric: "3 habits active", highlightDetail: "Movement and meal prep prompts are queued." },
      { id: "dreamer", status: "Queued", highlightMetric: "2 boards waiting", highlightDetail: "Home and travel inspiration are saved for later." },
      { id: "penny", status: "Needs attention", highlightMetric: "Cash review due", highlightDetail: "Business cash flow snapshot is not updated this week." },
      { id: "faith", status: "Stable", highlightMetric: "1 reflection prompt", highlightDetail: "A daily encouragement card is ready to show." },
      { id: "bbs", status: "Stable", highlightMetric: "2 training logs", highlightDetail: "Track command consistency and triggers this week." },
      { id: "wifey", status: "Private", highlightMetric: "1 date idea queued", highlightDetail: "Private relationship support item is ready." }
    ],
    etsy: {
      listings: []
    },
    quickActions: [
      "Run Slushie Booking Push",
      "Review Etsy Approvals",
      "Send Atlas Follow-Ups",
      "Check Vending Restock Plan",
      "Update Cash Snapshot"
    ]
  };
}
