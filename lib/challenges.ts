import type { Difficulty, SkillSlug } from "@/lib/skills";

/**
 * Public Challenge data (IA 10). Safe to ship to the browser.
 * The Brief facts the Interviewer answers from live in lib/briefs.ts and
 * never leave the server.
 */
export type Mode = "interview" | "practice";
export type Level = "Junior" | "Mid" | "Senior" | "Lead";
export type Track = "Consumer" | "B2B" | "Fintech" | "Marketplace";

export type Challenge = {
  slug: string;
  title: string;
  /** The prompt shown in stage 1 */
  prompt: string;
  /** Visible constraints. Further facts come only from asking. */
  constraints: string[];
  roundType: "Whiteboard";
  track: Track;
  difficulty: Difficulty;
  /** WB-7: the Level this prompt is written for */
  targetLevel: Level;
  minutes: number;
  skills: SkillSlug[];
  /** Stage 6 follow-ups (text for now, voice is WB-9) */
  followUps: string[];
  /**
   * Public context shown in stage 1: who you are and what is going on.
   * Keep it to what a candidate would be told up front. The facts the
   * Interviewer holds back live in lib/briefs.ts and never ship to the browser.
   */
  background?: string[];
  /** What colleagues say, in their own words. Shown in stage 1. */
  voices?: { who: string; says: string }[];
};

export const challenges: Challenge[] = [
  {
    slug: "split-the-restaurant-bill",
    title: "Split the restaurant bill",
    prompt:
      "Your payments app lets friends send each other money. Group dinners keep ending with one person paying and then chasing everyone else. Design how a group could split a bill inside the app.",
    constraints: [
      "Six weeks, one designer, three engineers.",
      "It has to work with the existing peer payments.",
    ],
    roundType: "Whiteboard",
    track: "Consumer",
    difficulty: "Beginner",
    targetLevel: "Junior",
    minutes: 30,
    skills: ["problem-framing", "user-prioritization", "scoping"],
    followUps: [
      "Why not split everything evenly by default?",
      "The timeline drops to three weeks. What do you cut first?",
    ],
    background: [
      "You are the designer on the payments team at a consumer app where people send money to friends. It is popular with people in their twenties and thirties, who use it for rent, tickets and coffee.",
      "Group dinners are the awkward exception. One person usually pays the whole bill, then spends days nudging friends to pay them back. The team believes there is a gap here, but has not decided what to build.",
    ],
    voices: [
      { who: "Product manager", says: "I want something small that works with what we already have, and I want to know it gets people repaid, not just that it gets tapped." },
      { who: "Support lead", says: "People write in embarrassed to ask friends for money. A few say they have stopped suggesting group dinners." },
      { who: "Engineering lead", says: "I would rather build on the peer payments we have than start a new money flow from scratch." },
    ],
  },
  {
    slug: "bulk-expense-approval",
    title: "Approve expense reports in bulk",
    prompt:
      "Finance managers at mid-size companies approve hundreds of expense reports a month. They say it takes too long and they are afraid of missing something. Design a better approval experience.",
    constraints: [
      "Two quarters, one designer, one PM, five engineers.",
      "The existing audit trail must stay intact.",
    ],
    roundType: "Whiteboard",
    track: "B2B",
    difficulty: "Intermediate",
    targetLevel: "Mid",
    minutes: 40,
    skills: ["user-prioritization", "tradeoffs", "feasibility"],
    followUps: [
      "Why not auto-approve everything the system does not flag?",
      "How would you know the new flow is not letting violations through?",
    ],
    background: [
      "You are a designer at a company that sells expense software to mid-size businesses. Finance managers use the product to approve the reports that employees submit.",
      "Managers tell your team the work feels endless and risky. They face hundreds of reports a month and fear that one careless approval will come back as an audit problem.",
    ],
    voices: [
      { who: "Customer success lead", says: "Managers either read every line and lose their evenings, or skim and worry about what they missed." },
      { who: "Product manager", says: "Leadership wants approvals faster. Nobody will accept more risk to get there." },
      { who: "Engineering lead", says: "The audit trail is not up for debate. We can add to it, but we cannot change how it records." },
    ],
  },
  {
    slug: "seller-first-month-churn",
    title: "Sellers leave after their first month",
    prompt:
      "A handmade-goods marketplace is losing sellers: four in ten stop listing within 30 days of joining. Leadership wants a design strategy for the next two quarters, not a single screen.",
    constraints: [
      "Three designers across the seller and buyer sides.",
      "No changes to fees this year.",
    ],
    roundType: "Whiteboard",
    track: "Marketplace",
    difficulty: "Advanced",
    targetLevel: "Senior",
    minutes: 45,
    skills: ["business-viability", "systems-thinking", "problem-framing"],
    followUps: [
      "Which part of your strategy would you drop if leadership wanted results in one quarter?",
      "How would you decide between helping hobbyists and small businesses?",
    ],
    background: [
      "You are on the design team at an online marketplace for handmade goods. Buyers love the products, and sellers are the supply that keeps the catalog fresh.",
      "Leadership has noticed that many new sellers disappear within a month. They want a strategy for the next two quarters that your three designers and several other teams can act on, not a single redesign.",
    ],
    voices: [
      { who: "VP of marketplace", says: "I need a plan I can take to the board, with clear bets and a clear order." },
      { who: "Seller support lead", says: "New sellers tell us they expected sales sooner, and many get stuck on setup before they ever sell." },
      { who: "Head of buyer experience", says: "Buyers do not want to gamble on a brand-new shop, and I will not trade away their trust for seller growth." },
    ],
  },
  {
    slug: "failed-payment-recovery",
    title: "Recover a failed card payment",
    prompt:
      "A subscription app's card payments fail on renewal for about one customer in ten, and most of those customers never come back. Design what happens from the moment a payment fails.",
    constraints: [
      "Four weeks, one designer, two engineers.",
      "Billing logic and retry rules belong to another team.",
    ],
    roundType: "Whiteboard",
    track: "Fintech",
    difficulty: "Beginner",
    targetLevel: "Junior",
    minutes: 30,
    skills: ["problem-framing", "communication", "scoping"],
    followUps: [
      "Why not retry the card quietly and say nothing?",
      "You can ship only one message. Which channel do you pick, and why?",
    ],
    background: [
      "You are the designer on the billing and accounts team at a subscription app with several hundred thousand paying customers. Most customers pay by card each month.",
      "Some renewals fail, and today's experience is thin: one email, then silence. Your team has four weeks and two engineers to improve what happens after a failure.",
    ],
    voices: [
      { who: "Support lead", says: "Customers write in upset, saying nobody warned them. A few think they were charged and still lost access." },
      { who: "Product manager", says: "Every recovered renewal is revenue we keep, so I care about speed, and about not annoying people." },
      { who: "Billing engineer", says: "Retries and billing rules belong to my team, so please design around them." },
    ],
  },
  {
    slug: "first-investment-onboarding",
    title: "Get new investors to a first investment",
    prompt:
      "A brokerage app signs up many new investors, but six in ten never buy anything. Design the path from sign-up to a first investment.",
    constraints: [
      "Two quarters, two designers, one PM, six engineers.",
      "Regulatory disclosures cannot be shortened or hidden.",
    ],
    roundType: "Whiteboard",
    track: "Fintech",
    difficulty: "Intermediate",
    targetLevel: "Mid",
    minutes: 40,
    skills: ["user-prioritization", "tradeoffs", "business-viability"],
    followUps: [
      "Why not recommend the same starter portfolio to everyone?",
      "How would you tell a good first investment for the customer from a good one for the company?",
    ],
    background: [
      "You are on the design team at a mobile investing app that has grown quickly among first-time investors. Opening an account is easy, and many people do it out of curiosity.",
      "Fewer than half ever buy anything. Leadership wants a path from sign-up to a first investment that new customers feel good about, within the rules that apply to financial products.",
    ],
    voices: [
      { who: "Growth lead", says: "We pay to acquire every sign-up. A customer who never invests is money gone." },
      { who: "Compliance partner", says: "I will review anything that sounds like advice, and the disclosures stay as written." },
      { who: "Researcher", says: "People tell me they are afraid of picking badly and losing money. They rarely complain about screens." },
    ],
  },
  {
    slug: "meal-kit-skip-a-week",
    title: "Let people skip a week without cancelling",
    prompt:
      "A meal-kit subscription loses customers who say they simply could not use every box. Right now the only way to skip a delivery is to contact support. Design how customers skip or pause.",
    constraints: [
      "Five weeks, one designer, three engineers.",
      "Boxes are packed five days before delivery.",
    ],
    roundType: "Whiteboard",
    track: "Consumer",
    difficulty: "Beginner",
    targetLevel: "Junior",
    minutes: 30,
    skills: ["problem-framing", "business-viability", "scoping"],
    followUps: [
      "Why not allow unlimited skips?",
      "Finance asks you to hide the skip option. What do you say?",
    ],
    background: [
      "You design for a meal-kit company that delivers weekly boxes to households. Customers choose recipes, and the company packs each box a few days before it ships.",
      "Some customers leave not because they dislike the food, but because they could not keep up with weekly boxes. Today the only way to skip is to contact support, and your team wants something better.",
    ],
    voices: [
      { who: "Finance partner", says: "Every skipped box is revenue we do not see that week, so I need to understand the cost." },
      { who: "Operations lead", says: "A box that is already packed and then skipped is waste. The timing matters a lot to me." },
      { who: "Support lead", says: "Customers feel guilty cancelling, and many tell us they simply could not find a way to skip." },
    ],
  },
  {
    slug: "buyer-trust-first-order",
    title: "First-time buyers hesitate on unknown sellers",
    prompt:
      "A second-hand furniture marketplace has plenty of visitors, but first-time buyers rarely complete a purchase from a seller with no reviews. Design how the product builds trust for that first order.",
    constraints: [
      "Two quarters, two designers, one PM, five engineers.",
      "The marketplace holds no inventory and cannot inspect items.",
    ],
    roundType: "Whiteboard",
    track: "Marketplace",
    difficulty: "Intermediate",
    targetLevel: "Mid",
    minutes: 40,
    skills: ["user-prioritization", "business-viability", "communication"],
    followUps: [
      "Why not hide sellers with no reviews until they have some?",
      "A trust badge lifts conversion, but sellers start gaming it. What do you do?",
    ],
    background: [
      "You are a designer at a marketplace for second-hand furniture. Buyers browse thousands of listings from individuals and small dealers, then arrange delivery or pickup.",
      "Experienced buyers purchase happily. First-time buyers, especially when a seller has no reviews, hesitate and often leave. Your team wants a plan that makes the first order feel safe without scaring sellers away.",
    ],
    voices: [
      { who: "Marketplace product manager", says: "New sellers are our supply, so I do not want to punish them for being new." },
      { who: "Trust and safety lead", says: "Buyers fear receiving something different from the photos. I want fewer claims, not more." },
      { who: "Seller community manager", says: "Occasional sellers get frustrated when we add steps, and some leave quietly." },
    ],
  },
  {
    slug: "permissions-for-enterprise",
    title: "Permissions enterprises need, small teams can live with",
    prompt:
      "A project-management tool has three simple roles. Enterprise buyers now demand granular permissions, and two large deals depend on it. Small teams already say the product feels complicated. Set a design strategy for the next two quarters.",
    constraints: [
      "Two designers, one PM, eight engineers across two teams.",
      "Existing workspaces and their sharing must keep working.",
    ],
    roundType: "Whiteboard",
    track: "B2B",
    difficulty: "Advanced",
    targetLevel: "Senior",
    minutes: 45,
    skills: ["user-prioritization", "systems-thinking", "feasibility", "business-viability"],
    followUps: [
      "Which enterprise request would you refuse, and what would you tell that customer?",
      "How would you keep the default experience from getting more complicated?",
    ],
    background: [
      "You are a designer at a company that makes a project-management tool used by teams of all sizes. Most customers are small teams who value simple setup.",
      "Large customers now ask for finer control over who can see and do what. Two big deals are waiting on an answer, while small teams already say settings feel crowded. Your plan covers the next two quarters.",
    ],
    voices: [
      { who: "Head of sales", says: "These two enterprise deals are real and they are waiting. I need an answer I can take to them." },
      { who: "Support lead", says: "Small teams already write in confused about who can see what." },
      { who: "Platform engineering lead", says: "Changing how access works is risky, and anything that touches it needs careful review." },
    ],
  },
];

export function getChallenge(slug: string) {
  return challenges.find((c) => c.slug === slug);
}

/** Stage names (IA 8.3). The stage lives in the URL as ?stage=1..6 */
export const stages = [
  { n: 1, name: "Brief" },
  { n: 2, name: "Clarify" },
  { n: 3, name: "Assumptions" },
  { n: 4, name: "Sketch" },
  { n: 5, name: "Write-up" },
  { n: 6, name: "Submit" },
] as const;

/** Practice mode hints, shown one at a time (WB-1). */
export const hints: Record<number, string[]> = {
  1: [
    "Restate the problem in one sentence before you ask anything.",
    "Notice what the brief does not say. Those gaps are your questions.",
  ],
  2: [
    "Ask about the user, the goal, the constraints and how success is measured.",
    "If the interviewer cannot answer, state an assumption instead of waiting.",
  ],
  3: [
    "Pick one primary user and say why that person comes first.",
    "For each assumption, say how you would check it.",
  ],
  4: [
    "Sketch the key moment, not every screen.",
    "Label what each part is for. The labels carry your reasoning.",
  ],
  5: [
    "Lead with what you prioritized and why.",
    "Name what your choice costs. Every choice gives something up.",
    "Say what you cut on purpose, and how you would test your riskiest assumption.",
  ],
  6: [
    "Check that your write-up answers the question you restated in stage 1.",
  ],
};
