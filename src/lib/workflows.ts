import type { DataSource } from "@/lib/schemas/types";
import type { WorkflowCadence, WorkflowStepDef } from "./workflows/types";

export interface Workflow {
  slug: string;
  title: string;
  description: string;
  icon: string;
  status: "coming-soon" | "active";
  cadence: WorkflowCadence;
  dataSources: DataSource[];
  steps: WorkflowStepDef[];
}

export const workflows: Workflow[] = [
  {
    slug: "creative-assets",
    title: "Creative Asset Triage",
    description: "Review photos and videos from Drive. New, Rejected, Saved, Used. Update when you’re ready.",
    icon: "image",
    status: "active",
    cadence: { frequency: "on-demand", dueRule: { type: "on-demand" } },
    dataSources: [],
    steps: [{ id: "assets", label: "Review assets", description: "Review and organize Drive assets", type: "view" }],
  },
  {
    slug: "creative-pipeline",
    title: "Creative Ideation",
    description:
      "Unfinished workspace for paid-ad concepts and briefs. Kept separate from asset triage.",
    icon: "palette",
    status: "coming-soon",
    cadence: { frequency: "on-demand", dueRule: { type: "on-demand" } },
    dataSources: ["meta_ads"],
    steps: [
      {
        id: "inputs",
        label: "Inputs",
        description: "What the agent read this cycle",
        type: "view",
      },
      {
        id: "briefs",
        label: "Briefs",
        description: "12 generated concept briefs",
        type: "view",
      },
      {
        id: "push",
        label: "Ship to Meta",
        description: "Push approved briefs to Meta Ads Manager",
        type: "action",
      },
      {
        id: "monitor",
        label: "Monitor",
        description: "Outcomes and metric trend",
        type: "view",
      },
    ],
  },
  {
    slug: "seo-ranking-analysis",
    title: "SEO Ranking Analysis",
    description:
      "Keyword rank tracking, visibility scoring, tier distribution, biggest movers, and GSC quick wins (striking distance + CTR optimization).",
    icon: "trending-up",
    status: "active",
    cadence: { frequency: "monthly", dueRule: { type: "day-of-month", day: 3 } },
    dataSources: ["google_sheets", "google_search_console"],
    steps: [
      {
        id: "fetch",
        label: "Fetch Data",
        description: "Pull keyword rankings from Google Sheets",
        type: "fetch",
        dataSources: ["google_sheets"],
      },
      {
        id: "analyze",
        label: "Initial Analysis",
        description: "Visibility scoring, tier distribution, rank changes",
        type: "analyze",
      },
      {
        id: "recommend",
        label: "Recommendations",
        description: "SEO priorities and content opportunities",
        type: "recommend",
      },
    ],
  },
  {
    slug: "email-marketing-review",
    title: "Email Marketing Review",
    description:
      "Email campaign performance, open/click rates, list health, and segmentation analysis.",
    icon: "mail",
    status: "coming-soon",
    cadence: { frequency: "monthly", dueRule: { type: "day-of-month", day: 3 } },
    dataSources: [],
    steps: [
      {
        id: "fetch",
        label: "Fetch Data",
        description: "Pull email campaign metrics",
        type: "fetch",
      },
      {
        id: "analyze",
        label: "Initial Analysis",
        description: "Open rates, click rates, list growth, segmentation",
        type: "analyze",
      },
      {
        id: "recommend",
        label: "Recommendations",
        description: "Email optimization and audience targeting actions",
        type: "recommend",
      },
    ],
  },
  {
    slug: "flyer-event-planning",
    title: "Flyer/Event Planning",
    description:
      "Monthly event calendar, flyer design briefs, venue partnerships, and promotional collateral planning.",
    icon: "image",
    status: "coming-soon",
    cadence: { frequency: "monthly", dueRule: { type: "nth-weekday", n: 1, weekday: 1 } },
    dataSources: [],
    steps: [
      {
        id: "fetch",
        label: "Fetch Data",
        description: "Pull upcoming events and venue schedules",
        type: "fetch",
      },
      {
        id: "analyze",
        label: "Initial Analysis",
        description: "Event calendar review, past flyer performance",
        type: "analyze",
      },
      {
        id: "recommend",
        label: "Recommendations",
        description: "Flyer briefs and event promotion plan",
        type: "recommend",
      },
    ],
  },
  {
    slug: "meta-ads-analysis",
    title: "Meta Ads Analysis",
    description:
      "Campaign performance diagnostics, creative fatigue detection, audience insights, and prioritized action items.",
    icon: "megaphone",
    status: "active",
    cadence: { frequency: "monthly", dueRule: { type: "day-of-month", day: 10 } },
    dataSources: ["meta_ads"],
    steps: [
      {
        id: "fetch",
        label: "Fetch Data",
        description: "Pull campaign data from Meta Ads API",
        type: "fetch",
        dataSources: ["meta_ads"],
      },
      {
        id: "analyze",
        label: "Initial Analysis",
        description:
          "Campaign performance, creative metrics, audience efficiency",
        type: "analyze",
      },
      {
        id: "recommend",
        label: "Recommendations",
        description: "Prioritized action items for Meta campaigns",
        type: "recommend",
      },
    ],
  },
  {
    slug: "google-ads-analysis",
    title: "Google Ads Analysis",
    description:
      "Campaign performance by segment (Brand/Non-Brand/Competitor/PMax), CPA/ROAS decision metrics, ground truth comparison, and MoM/YoY trends.",
    icon: "search",
    status: "active",
    cadence: { frequency: "monthly", dueRule: { type: "day-of-month", day: 10 } },
    dataSources: ["google_ads", "bigquery"],
    steps: [
      {
        id: "fetch",
        label: "Fetch Data",
        description: "Pull campaign data from Google Ads API + BigQuery",
        type: "fetch",
        dataSources: ["google_ads", "bigquery"],
      },
      {
        id: "analyze",
        label: "Initial Analysis",
        description: "Spend summaries, search terms, geographic performance",
        type: "analyze",
      },
      {
        id: "recommend",
        label: "Recommendations",
        description: "Prioritized action items for Google campaigns",
        type: "recommend",
      },
    ],
  },
  {
    slug: "monthly-analytics-review",
    title: "Monthly Analytics Review",
    description:
      "Unified monthly report combining all sources: revenue, customers, CAC, payment analysis, and promo codes.",
    icon: "calendar",
    status: "active",
    cadence: { frequency: "monthly", dueRule: { type: "day-of-month", day: 10 } },
    dataSources: ["bigquery", "quickbooks_gl"],
    steps: [
      {
        id: "fetch",
        label: "Fetch Data",
        description:
          "Pull sales orders from BigQuery, ad spend from QuickBooks GL, CardPointe settlements",
        type: "fetch",
        dataSources: ["bigquery", "quickbooks_gl"],
      },
      {
        id: "analyze",
        label: "Initial Analysis",
        description:
          "Revenue breakdown, payment analysis, customer segmentation, promo codes, CAC",
        type: "analyze",
      },
      {
        id: "recommend",
        label: "Recommendations",
        description:
          "Budget, pricing, retention, operations, and customer-care action items",
        type: "recommend",
      },
    ],
  },
  {
    slug: "promo-code-analysis",
    title: "Promo Code Analysis",
    description:
      "Campaign ROI analysis for a specific promo code: usage, revenue, new customers, and effectiveness. Enter a code and optional campaign cost.",
    icon: "ticket",
    status: "active",
    cadence: { frequency: "on-demand", dueRule: { type: "on-demand" } },
    dataSources: ["bigquery"],
    steps: [
      {
        id: "fetch",
        label: "Fetch Promo Data",
        description: "Pull all orders with this promo code from BigQuery",
        type: "fetch",
        dataSources: ["bigquery"],
      },
      {
        id: "analyze",
        label: "AI Analysis",
        description: "Campaign effectiveness assessment and ROI verdict",
        type: "analyze",
      },
    ],
  },
  {
    slug: "customer-interviews",
    title: "Customer Interviews",
    description:
      "Run JTBD switch interviews against a customer segment. Plan with /plan-customer-interviews in Claude Code, dashboard handles delivery and AI-driven conversations, analyze with /analyze-customer-interviews when threshold hits.",
    icon: "megaphone",
    status: "active",
    cadence: { frequency: "on-demand", dueRule: { type: "on-demand" } },
    dataSources: ["bigquery"],
    steps: [
      {
        id: "plan",
        label: "Plan",
        description: "Pick segment, draft questions, set reward + threshold (in Claude Code)",
        type: "view",
      },
      {
        id: "collect",
        label: "Collect",
        description: "Customers complete the AI-driven interview",
        type: "view",
      },
      {
        id: "analyze",
        label: "Analyze",
        description: "Forces coding + timeline + codes (in Claude Code)",
        type: "view",
      },
    ],
  },
];

export function getWorkflowBySlug(slug: string): Workflow | undefined {
  return workflows.find((w) => w.slug === slug);
}

export function formatSlugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
