import type { Level } from "@/lib/challenges";

/**
 * Perspectives (IA 10): one expert's solution to a Challenge at one Level.
 *
 * PLACEHOLDER CONTENT. Every answer below was written by AI so the Perspectives
 * and Compare pages can be built and tested. They are not real designers'
 * answers. `ai: true` drives the visible AI label (PRD PE-4). Real recruited
 * designers (PE-3) replace these, and `ai` becomes false only for answers a
 * named human wrote.
 */
export const levels: Level[] = ["Junior", "Mid", "Senior", "Lead"];

export type Perspective = {
  level: Level;
  /** Domain label shown next to the Level (PE-3). */
  domain: string;
  /** Visible AI label (PE-4). True for every placeholder. */
  ai: boolean;
  framing: string;
  questions: string[];
  priorities: string[];
  cuts: string[];
  tradeoff: { optimizes: string; givesUp: string; note: string };
  success: string[];
  refuses: string[];
  /** Shares of the round, summing to 100 */
  timeSplit: { label: string; pct: number }[];
  /** Position on the Speed (-1) to Control (+1) axis of the Tradeoff Map */
  axis: number;
};

export type PerspectiveSet = {
  /** What changes in reasoning from Junior to Lead (PE-2) */
  shifts: string[];
  perspectives: Record<Level, Perspective>;
};

const split = (a: number, b: number, c: number, d: number) => [
  { label: "Clarify", pct: a },
  { label: "Explore", pct: b },
  { label: "Sketch", pct: c },
  { label: "Write-up", pct: d },
];

export const perspectiveSets: Record<string, PerspectiveSet> = {
  "split-the-restaurant-bill": {
    shifts: [
      "Junior designs the splitting screen. Mid designs for repayment. Senior designs the moment of asking. Lead decides what the feature is for.",
      "Questions move from what exists, to what to measure, to why people behave this way, to what it costs and who owns it.",
      "Cuts get more deliberate. Junior cuts details, Senior cuts whole capabilities, Lead cuts whatever does not serve the strategy.",
    ],
    perspectives: {
      Junior: {
        level: "Junior", domain: "Consumer payments (placeholder)", ai: true,
        framing: "Make splitting a bill faster for the person who paid.",
        questions: ["Who usually pays at the table?", "Do friends already have the app?", "Can we scan the receipt?"],
        priorities: ["Itemized splitting by tapping dishes", "Send requests to everyone at once"],
        cuts: ["Tip and tax proportions", "People without the app"],
        tradeoff: { optimizes: "an accurate itemized split", givesUp: "speed to ship in six weeks", note: "I would build the full itemized flow because it feels fairest to everyone at the table." },
        success: ["People use the split screen"],
        refuses: [],
        timeSplit: split(10, 15, 45, 30),
        axis: 0.7,
      },
      Mid: {
        level: "Mid", domain: "Consumer payments (placeholder)", ai: true,
        framing: "Get group bills repaid, not just split.",
        questions: ["What does the company measure?", "How do groups split today?", "What about guests without the app?"],
        priorities: ["Even split with one-tap requests as the default", "Items as an optional path"],
        cuts: ["Receipt scanning in v1, since items come out right only about 85% of the time", "Tip logic beyond proportional"],
        tradeoff: { optimizes: "repayment within 24 hours", givesUp: "exact itemization for the half who split by items", note: "Even split covers half of groups and ships fastest, so it earns the default." },
        success: ["Share of group bills repaid within 24 hours", "Time from bill to first request"],
        refuses: ["A scanner that mislabels items in front of friends"],
        timeSplit: split(20, 15, 35, 30),
        axis: -0.4,
      },
      Senior: {
        level: "Senior", domain: "Consumer payments (placeholder)", ai: true,
        framing: "The product is the awkward moment of asking, not the arithmetic.",
        questions: ["What stops people from sending requests?", "Where does this happen, and on which device?", "What does an instant transfer cost us?"],
        priorities: ["Make the organizer's ask feel automatic and social", "Let guests pay by link without installing"],
        cuts: ["Itemization beyond tapping shared dishes", "Receipt scanning"],
        tradeoff: { optimizes: "removing the social cost of asking", givesUp: "a complete splitting tool that competes with dedicated apps", note: "We win on repayment, not on being the best calculator." },
        success: ["24-hour repayment share", "Share of requests sent by organizers", "Guest link completion"],
        refuses: ["Any flow where the organizer types an amount for each friend"],
        timeSplit: split(25, 15, 30, 30),
        axis: -0.5,
      },
      Lead: {
        level: "Lead", domain: "Consumer payments (placeholder)", ai: true,
        framing: "Decide whether group bills are a feature or a way to bring in new users, then fund it accordingly.",
        questions: ["How do guests who install the app convert?", "What does an instant transfer cost against what repayment is worth?", "Which team owns receipts?"],
        priorities: ["The guest link as an acquisition path", "An agreed fee policy for instant transfers", "A measurement plan before launch"],
        cuts: ["Everything not on the shortest path to a paid-back bill"],
        tradeoff: { optimizes: "repayment and new-user acquisition", givesUp: "short-term margin on transfer fees", note: "The fee is the price of a growth channel, so I would get it agreed before design starts." },
        success: ["24-hour repayment share", "Guest-to-user conversion", "Fee cost per repaid bill"],
        refuses: ["Shipping before the instant transfer cost is agreed"],
        timeSplit: split(30, 20, 20, 30),
        axis: 0.1,
      },
    },
  },

  "bulk-expense-approval": {
    shifts: [
      "Junior speeds up the clicks. Mid separates the safe reports from the risky ones. Senior designs confidence. Lead designs a control the company can defend.",
      "Questions move from how many reports there are, to how good the flags are, to what an audit finding costs, to who owns the model behind the flags.",
      "The tradeoff moves from speed versus attention, to speed versus confidence, to speed versus defensibility.",
    ],
    perspectives: {
      Junior: {
        level: "Junior", domain: "B2B finance tools (placeholder)", ai: true,
        framing: "Let approvers select many reports and approve them at once.",
        questions: ["How many reports does an approver see?", "Can they approve straight from a list?", "Is there a mobile app?"],
        priorities: ["Checkbox select with an Approve all button", "Sorting by date"],
        cuts: ["Policy rules", "Delegation"],
        tradeoff: { optimizes: "fewer clicks per report", givesUp: "attention on the risky reports", note: "Fewer clicks is the clearest way to save the 11 hours." },
        success: ["Time per approval"],
        refuses: [],
        timeSplit: split(10, 10, 50, 30),
        axis: -0.8,
      },
      Mid: {
        level: "Mid", domain: "B2B finance tools (placeholder)", ai: true,
        framing: "Cut time on the 85% that are fine and protect attention for the 15% that are not.",
        questions: ["How reliable are the flags?", "How often are unflagged reports approved unchanged?", "What must the audit trail record?"],
        priorities: ["A bulk lane for unflagged reports with a clear summary", "Flagged reports reviewed one at a time with the reason shown"],
        cuts: ["Mobile", "Changes to delegation"],
        tradeoff: { optimizes: "median approval time", givesUp: "a full look at each unflagged report", note: "92% of unflagged reports pass unchanged, so a summary view is a fair price." },
        success: ["Median approval time", "Share of caught policy exceptions stays the same"],
        refuses: ["Approving flagged reports in bulk"],
        timeSplit: split(20, 15, 35, 30),
        axis: -0.3,
      },
      Senior: {
        level: "Senior", domain: "B2B finance tools (placeholder)", ai: true,
        framing: "The real fear is missing something, so the design has to make confidence cheap.",
        questions: ["What does an audit finding cost?", "How good are the flags in practice?", "How does the $5,000 second-approver rule interact with bulk?"],
        priorities: ["Sampling checks inside the bulk lane", "An audit record that writes itself", "Exceptions surfaced with evidence"],
        cuts: ["A custom rules builder"],
        tradeoff: { optimizes: "approver confidence and a clean audit trail", givesUp: "the fastest possible bulk approve", note: "A slightly slower bulk lane that approvers trust gets used. A faster one they distrust does not." },
        success: ["Time to approve", "Exceptions caught", "Approver confidence rating"],
        refuses: ["A one-click approve-all with no record of what was reviewed"],
        timeSplit: split(25, 15, 30, 30),
        axis: 0.4,
      },
      Lead: {
        level: "Lead", domain: "B2B finance tools (placeholder)", ai: true,
        framing: "Treat approval as a control the company must be able to defend, then make it fast inside that.",
        questions: ["Who owns the model behind the flags?", "What do auditors need to see?", "How does this affect the nightly accounting export?"],
        priorities: ["Agree the control standard with finance leadership first", "Treat flag quality as a dependency", "Roll out the bulk lane with measurement"],
        cuts: ["New approval hierarchies"],
        tradeoff: { optimizes: "a defensible control", givesUp: "speed to ship within one quarter", note: "If the flags are weak, the bulk lane amplifies the weakness. Fixing that comes first." },
        success: ["Exceptions caught before and after", "Audit findings", "Median approval time"],
        refuses: ["Launching bulk approval before flag quality is measured"],
        timeSplit: split(30, 20, 20, 30),
        axis: 0.8,
      },
    },
  },

  "seller-first-month-churn": {
    shifts: [
      "Junior shortens the listing form. Mid aims at the first sale. Senior treats the cold start as a two-sided problem. Lead chooses which sellers the strategy is for.",
      "Scope grows from one screen, to a first-week journey, to the seller and buyer sides together, to how two teams plan.",
      "Cuts move from features to whole segments: a Lead decides who the next two quarters are not for.",
    ],
    perspectives: {
      Junior: {
        level: "Junior", domain: "Marketplaces (placeholder)", ai: true,
        framing: "Make listing creation shorter so new sellers do not give up.",
        questions: ["Why do sellers leave?", "How long does a listing take?", "Could we add templates?"],
        priorities: ["A faster listing form", "Photo tips"],
        cuts: ["The buyer side"],
        tradeoff: { optimizes: "ease of listing", givesUp: "listing quality", note: "A shorter form removes the most obvious friction." },
        success: ["Listings per new seller"],
        refuses: [],
        timeSplit: split(10, 15, 45, 30),
        axis: -0.6,
      },
      Mid: {
        level: "Mid", domain: "Marketplaces (placeholder)", ai: true,
        framing: "Most churned sellers never made a sale, so help them reach a first sale, not just a listing.",
        questions: ["What share of churned sellers never sold?", "What do new sellers contact support about?", "What predicts staying?"],
        priorities: ["A first-week goal of three listings", "A shipping price helper", "A payments setup walkthrough"],
        cuts: ["Seller analytics"],
        tradeoff: { optimizes: "first-sale rate", givesUp: "full control of listing details for hobbyists", note: "Three listings in week one is the strongest signal we have, so the journey points there." },
        success: ["Share of new sellers with a first sale in 30 days", "Three-listing rate in week one"],
        refuses: ["Onboarding steps that do not move a seller toward a sale"],
        timeSplit: split(20, 15, 35, 30),
        axis: -0.2,
      },
      Senior: {
        level: "Senior", domain: "Marketplaces (placeholder)", ai: true,
        framing: "The cold start is a two-sided problem: sellers wait for buyers who barely see them.",
        questions: ["How does search ranking treat new listings?", "What do buyers think of brand-new sellers?", "What did the seller interviews say about expectations?"],
        priorities: ["Work with search on a visibility window for new listings", "Set honest expectations in onboarding", "Treat hobbyists and businesses differently"],
        cuts: ["Seller community features"],
        tradeoff: { optimizes: "time to first sale", givesUp: "ranking fairness for established sellers", note: "A visibility window costs established sellers a little and gives new ones a fair first look." },
        success: ["Time to first sale", "30-day seller retention", "Buyer conversion on new listings"],
        refuses: ["Promising sales the marketplace cannot deliver"],
        timeSplit: split(25, 15, 30, 30),
        axis: 0.3,
      },
      Lead: {
        level: "Lead", domain: "Marketplaces (placeholder)", ai: true,
        framing: "Choose which seller segment the next two quarters are for, and sequence the two teams around it.",
        questions: ["Which segment drives the revenue?", "How do the seller tools team and the search team plan?", "What is a retained seller worth against the $40 acquisition cost?"],
        priorities: ["Small businesses as the first segment", "One shared metric across seller tools and search", "A research plan for hobbyists"],
        cuts: ["Features for resellers"],
        tradeoff: { optimizes: "retention of the segment that drives revenue", givesUp: "growth in hobbyist listings", note: "Trying to fix everything for everyone is how both teams end up shipping separate fixes that do not add up." },
        success: ["Retained small-business sellers at 90 days", "Revenue per new seller", "Shared metric adopted by both teams"],
        refuses: ["Two parallel roadmaps with different goals"],
        timeSplit: split(30, 20, 20, 30),
        axis: 0.7,
      },
    },
  },

  "failed-payment-recovery": {
    shifts: [
      "Junior writes a better message. Mid designs the whole recovery window. Senior designs for the feeling of being accused. Lead decides how recovery fits with billing, support and the retry rules.",
      "Questions move from which channels exist, to how fast people respond, to why people fail to act, to who owns the retry schedule.",
      "Cuts move from small details, to whole channels, to whole workstreams that belong to another team.",
    ],
    perspectives: {
      Junior: {
        level: "Junior", domain: "Fintech billing (placeholder)", ai: true,
        framing: "Tell customers clearly that their payment failed and let them fix it.",
        questions: ["Which channels can we use?", "How many taps does updating a card take?", "What does the email say today?"],
        priorities: ["A clear email with a bold Update card button", "A banner inside the app"],
        cuts: ["Push notifications", "Saved-card list"],
        tradeoff: { optimizes: "a clear message on every channel", givesUp: "time to test which message works", note: "I would write one clear message and send it everywhere, since people need to notice it first." },
        success: ["Number of updated cards"],
        refuses: [],
        timeSplit: split(10, 15, 45, 30),
        axis: 0.5,
      },
      Mid: {
        level: "Mid", domain: "Fintech billing (placeholder)", ai: true,
        framing: "Recover as many failed renewals as possible in the first 24 hours, when customers are most likely to stay.",
        questions: ["How fast do customers respond after a failure?", "What are the main causes of failure?", "What happens to access after day 7?"],
        priorities: ["A day-0 message with a one-tap path to update the card", "A different message for expired cards than for declined ones"],
        cuts: ["A saved-card list in v1", "Anything that changes the retry schedule"],
        tradeoff: { optimizes: "recovery inside 24 hours", givesUp: "a single simple message for everyone", note: "Expired cards are 40% of failures and are the easiest to fix, so they earn their own path." },
        success: ["Share of failed renewals recovered within 7 days", "Share recovered within 24 hours"],
        refuses: ["Cutting access before the 7-day grace period ends"],
        timeSplit: split(20, 15, 35, 30),
        axis: -0.4,
      },
      Senior: {
        level: "Senior", domain: "Fintech billing (placeholder)", ai: true,
        framing: "The product is the moment a customer feels accused. Fixing the card matters less than keeping their trust.",
        questions: ["What do customers say when support hears from them?", "Why do customers not act on the first email?", "Which cause can we explain to the customer, and which can we not?"],
        priorities: ["Wording that blames no one, with the cause stated when we know it", "The shortest path to a fix from every message"],
        cuts: ["Countdown pressure about losing access", "Separate flows for every failure cause"],
        tradeoff: { optimizes: "trust during an awkward moment", givesUp: "the urgency that drives quick action", note: "A calm message recovers fewer people on day 1 and keeps more of them for months." },
        success: ["7-day recovery share", "Support contacts per failed payment", "Subscription still active at 90 days"],
        refuses: ["Any message that says the customer's payment was declined without saying what to do"],
        timeSplit: split(25, 15, 30, 30),
        axis: -0.2,
      },
      Lead: {
        level: "Lead", domain: "Fintech billing (placeholder)", ai: true,
        framing: "Treat failed payments as a recovery system shared by billing, support and design, and agree who owns each part.",
        questions: ["Who owns the retry schedule, and can it move?", "What does a recovered customer earn against what a failed payment costs?", "Which signals could tell us a failure is likely before it happens?"],
        priorities: ["A shared recovery metric agreed with the billing team", "Messages tuned to the cause once the first version is measured", "A plan for expiring cards before they fail"],
        cuts: ["Anything that needs billing changes before the first measurement"],
        tradeoff: { optimizes: "a recovery system that improves over time", givesUp: "a quick standalone fix", note: "The quick fix is possible, but the larger gain sits in the retry timing that design does not own." },
        success: ["Recovered revenue per failed renewal", "Share of expiring cards updated before they fail"],
        refuses: ["Launching without a shared metric with the billing team"],
        timeSplit: split(30, 20, 20, 30),
        axis: 0.2,
      },
    },
  },

  "first-investment-onboarding": {
    shifts: [
      "Junior simplifies the steps. Mid focuses on the people who stall. Senior designs for confidence. Lead decides what a good first investment means for the company and the customer.",
      "Questions move from how many people drop off, to who they are, to what they fear, to what the company earns and what rules apply.",
      "The tradeoff moves from speed versus completeness, to speed versus confidence, to growth versus the customer's long-term outcome.",
    ],
    perspectives: {
      Junior: {
        level: "Junior", domain: "Fintech investing (placeholder)", ai: true,
        framing: "Make sign-up shorter so more people reach the buy screen.",
        questions: ["How many steps does sign-up have?", "Where do people leave?", "Is there a tutorial?"],
        priorities: ["Fewer fields in sign-up", "A prominent Buy button on the home screen"],
        cuts: ["The tutorial", "Goal setting"],
        tradeoff: { optimizes: "fewer steps to the buy screen", givesUp: "support for people who do not know what to pick", note: "Shorter sign-up is the clearest way to reduce drop-off." },
        success: ["Sign-up completion rate"],
        refuses: [],
        timeSplit: split(10, 15, 45, 30),
        axis: -0.7,
      },
      Mid: {
        level: "Mid", domain: "Fintech investing (placeholder)", ai: true,
        framing: "Help the nervous, curious majority make a small first investment.",
        questions: ["Where in the funnel does the drop happen?", "Which groups of new customers are there?", "What do customers say stops them?"],
        priorities: ["A guided first buy of $1 to $10 with neutral choices", "Funding by debit card up to $500 so there is no multi-day wait"],
        cuts: ["Single-stock browsing in the first session", "The five-screen tutorial"],
        tradeoff: { optimizes: "a small first step that builds confidence", givesUp: "larger first deposits and some card fee margin", note: "A $5 first buy is worth little today and starts the habit that makes later deposits likely." },
        success: ["First investment within 14 days", "Active at 90 days"],
        refuses: ["A flow that hides disclosures to look shorter"],
        timeSplit: split(20, 15, 35, 30),
        axis: -0.3,
      },
      Senior: {
        level: "Senior", domain: "Fintech investing (placeholder)", ai: true,
        framing: "The barrier is fear of losing money and not knowing what to pick, so the work is building confidence.",
        questions: ["What exactly do interviewed customers fear?", "What can we say without triggering recommendation rules?", "How does the wait for funding change behavior?"],
        priorities: ["Neutral sorting tools that narrow choices by goal and time horizon", "Showing what a small loss or gain looks like before the first buy"],
        cuts: ["Personalized suggestions that need compliance review", "A new tutorial format"],
        tradeoff: { optimizes: "confidence at the first buy", givesUp: "a faster, more directive path", note: "People who feel in control stay longer, so I accept a slower first session." },
        success: ["First investment within 14 days", "Active at 90 days", "Customers who say they understand what they bought"],
        refuses: ["Wording that sounds like advice before compliance approves it"],
        timeSplit: split(25, 15, 30, 30),
        axis: 0.2,
      },
      Lead: {
        level: "Lead", domain: "Fintech investing (placeholder)", ai: true,
        framing: "Decide what a good first investment means for both the customer and the company, and design the journey around that.",
        questions: ["Which outcome do we want at 90 days, and who benefits?", "What do compliance rules allow us to say?", "What does funding speed cost against what activation earns?"],
        priorities: ["An agreed definition of a healthy first investment", "A neutral guided path that compliance has reviewed up front", "A plan to measure customer outcomes, not only activation"],
        cuts: ["Tactics that raise activation by pushing customers toward higher-fee products"],
        tradeoff: { optimizes: "long-term trust and funded balances", givesUp: "short-term activation from pushier tactics", note: "Revenue depends on customers staying, so activation at any cost works against the business." },
        success: ["Active funded accounts at 90 days", "Customer-reported understanding", "Compliance issues raised"],
        refuses: ["Optimizing the funnel without a customer outcome measure"],
        timeSplit: split(30, 20, 20, 30),
        axis: 0.5,
      },
    },
  },

  "meal-kit-skip-a-week": {
    shifts: [
      "Junior adds a skip button. Mid designs a skip that works within the packing deadline. Senior treats skipping as a retention tool. Lead decides how skipping fits the economics and operations.",
      "Questions move from where the button goes, to what the cutoff is, to why people cancel instead of skipping, to what a late skip costs.",
      "The tradeoff moves from simplicity versus control, to flexibility versus waste, to retention versus short-term revenue.",
    ],
    perspectives: {
      Junior: {
        level: "Junior", domain: "Consumer subscriptions (placeholder)", ai: true,
        framing: "Let customers skip a delivery from the app.",
        questions: ["Where do customers manage their order?", "Is there a cutoff?", "Do they use the app or the web?"],
        priorities: ["A Skip this week button on the order screen", "A confirmation message"],
        cuts: ["Pause for several weeks", "Reminder changes"],
        tradeoff: { optimizes: "a simple way to skip", givesUp: "clarity about the cutoff and the cost of late skips", note: "A single button is easy to understand, and I would add the details later." },
        success: ["Number of skips"],
        refuses: [],
        timeSplit: split(10, 15, 45, 30),
        axis: -0.7,
      },
      Mid: {
        level: "Mid", domain: "Consumer subscriptions (placeholder)", ai: true,
        framing: "Keep customers subscribed by letting them skip before the packing deadline.",
        questions: ["What is the cutoff for changes?", "Why do people cancel instead of skipping?", "How many skips can operations handle?"],
        priorities: ["Skip and pause up to four weeks in a row", "Skip offered in the reminder email, eight days before delivery"],
        cuts: ["Skips after the five-day cutoff", "Per-recipe controls"],
        tradeoff: { optimizes: "retention through flexibility", givesUp: "some weekly revenue from customers who would have kept the box", note: "A skipper who stays for months is worth more than the one box they would have received." },
        success: ["Subscribed after 90 days", "Skips per customer", "Late-skip waste cost"],
        refuses: ["Letting people skip after the box is packed with no explanation"],
        timeSplit: split(20, 15, 35, 30),
        axis: 0.0,
      },
      Senior: {
        level: "Senior", domain: "Consumer subscriptions (placeholder)", ai: true,
        framing: "Cancelling feels guilty and skipping is hard to find, so the product should make the kinder choice the easier one.",
        questions: ["What does the cancel flow look like today?", "What did the pilot change in retention?", "What does a late skip cost, and who pays?"],
        priorities: ["Offering skip at the moment of cancelling and in the reminder email", "A clear cutoff shown on the order screen"],
        cuts: ["A pause longer than four weeks", "Discounts as a retention tool"],
        tradeoff: { optimizes: "retention without guilt", givesUp: "weekly revenue certainty", note: "The pilot showed skippers stay about twice as often, so I accept a predictable dip." },
        success: ["Subscribed after 90 days", "Cancellations that were preceded by a skip offer", "Late-skip waste cost"],
        refuses: ["Hiding the skip option to protect weekly revenue"],
        timeSplit: split(25, 15, 30, 30),
        axis: -0.1,
      },
      Lead: {
        level: "Lead", domain: "Consumer subscriptions (placeholder)", ai: true,
        framing: "Agree with finance and operations that skipping is a retention investment, and set its limits before design starts.",
        questions: ["What margin do we give up per skip, and what do we gain at 90 days?", "What can operations absorb?", "Who owns the late-skip waste cost?"],
        priorities: ["A shared target for 90-day retention", "A limit on consecutive skips operations has agreed to", "A plan to measure the pilot result at full scale"],
        cuts: ["Any skip feature without an agreed owner for the waste cost"],
        tradeoff: { optimizes: "long-term subscribers", givesUp: "predictable weekly revenue and some waste cost", note: "The pilot is promising, but I would confirm it at scale before treating it as certain." },
        success: ["90-day retention", "Revenue per subscriber over six months", "Waste cost per skip"],
        refuses: ["Launching without finance agreeing how skips are counted"],
        timeSplit: split(30, 20, 20, 30),
        axis: 0.3,
      },
    },
  },

  "buyer-trust-first-order": {
    shifts: [
      "Junior adds trust signals to the listing. Mid works on the buyer's biggest worry. Senior designs where trust comes from on both sides. Lead decides who carries the risk and what it costs.",
      "Questions move from what a trust badge looks like, to what buyers worry about, to why the existing protection goes unseen, to what refunds cost.",
      "The tradeoff moves from more signals versus clutter, to conversion versus seller effort, to growth versus risk carried by the marketplace.",
    ],
    perspectives: {
      Junior: {
        level: "Junior", domain: "Marketplaces (placeholder)", ai: true,
        framing: "Show buyers that new sellers can be trusted.",
        questions: ["What do reviews look like today?", "Can sellers verify themselves?", "Where would a badge go?"],
        priorities: ["A Verified seller badge on listings", "A trust section on the listing page"],
        cuts: ["Seller profiles", "Messaging changes"],
        tradeoff: { optimizes: "a visible trust signal", givesUp: "evidence that the signal changes behavior", note: "A badge is quick to add and buyers know what it means." },
        success: ["Badge impressions"],
        refuses: [],
        timeSplit: split(10, 15, 45, 30),
        axis: -0.3,
      },
      Mid: {
        level: "Mid", domain: "Marketplaces (placeholder)", ai: true,
        framing: "Remove the worry that an item is not as described, since that is what the survey says stops first orders.",
        questions: ["What do first-time buyers worry about most?", "What protection already exists?", "What lifts conversion on listings?"],
        priorities: ["Making buyer protection visible at the point of purchase", "Nudging sellers toward six or more photos"],
        cuts: ["Insurance", "A new seller rating system"],
        tradeoff: { optimizes: "buyer confidence at the moment of purchase", givesUp: "extra effort asked of sellers", note: "Only 20% of buyers know about the refund promise, so showing it costs little and helps most." },
        success: ["First-time buyer conversion", "Refund rate"],
        refuses: ["Hiding sellers with no reviews, which would shrink supply"],
        timeSplit: split(20, 15, 35, 30),
        axis: -0.2,
      },
      Senior: {
        level: "Senior", domain: "Marketplaces (placeholder)", ai: true,
        framing: "Trust has to come from evidence a new seller can produce, because reviews take time they do not have.",
        questions: ["What evidence can a seller offer on day one?", "How do buyers use messaging before buying?", "What do sellers think of the payment hold?"],
        priorities: ["Photo and detail guidance that makes listings easier to judge", "A fast seller reply as a visible signal", "Buyer protection shown beside the price"],
        cuts: ["A badge that sellers can earn without doing anything", "Reviews imported from other sites"],
        tradeoff: { optimizes: "trust built from evidence on the listing", givesUp: "a quick badge that is easy to display", note: "Evidence is harder for sellers to fake than a badge, and it improves listing quality." },
        success: ["First-time buyer conversion", "Refund rate", "Share of new listings with six or more photos"],
        refuses: ["A trust signal that can be gained without any verifiable action"],
        timeSplit: split(25, 15, 30, 30),
        axis: 0.0,
      },
      Lead: {
        level: "Lead", domain: "Marketplaces (placeholder)", ai: true,
        framing: "Decide how much of the first-order risk the marketplace carries, and design the product around that decision.",
        questions: ["What do refunds cost compared with what converted buyers earn?", "Which team owns seller verification?", "How do we stop sellers gaming any signal?"],
        priorities: ["An agreed risk budget for first-time buyers", "Verification that sellers have a reason to complete", "A measurement plan that checks conversion and refunds together"],
        cuts: ["Features that raise conversion by shifting risk to buyers or sellers"],
        tradeoff: { optimizes: "sustainable first-time conversion", givesUp: "the fastest short-term lift", note: "Refunds cost about 2% of sales, so I would price trust into the plan rather than hide it." },
        success: ["First-time buyer conversion", "Refund cost as a share of sales", "Repeat purchase rate"],
        refuses: ["Launching a trust signal without a plan to watch for gaming"],
        timeSplit: split(30, 20, 20, 30),
        axis: 0.4,
      },
    },
  },

  "permissions-for-enterprise": {
    shifts: [
      "Junior adds more roles. Mid adds roles without touching small teams. Senior designs layers so the default stays simple. Lead decides what the company will build and what it will refuse.",
      "Questions move from which roles to add, to what small teams will see, to what admins actually want, to what the migration costs and who owns it.",
      "The tradeoff moves from power versus simplicity, to enterprise revenue versus the default experience, to deal pressure versus architecture and risk.",
    ],
    perspectives: {
      Junior: {
        level: "Junior", domain: "B2B collaboration tools (placeholder)", ai: true,
        framing: "Add the roles enterprise customers ask for.",
        questions: ["Which roles do they want?", "Where are roles set today?", "Is there an audit log?"],
        priorities: ["A role editor with custom permissions", "Per-project role settings"],
        cuts: ["The audit log", "Guest restrictions"],
        tradeoff: { optimizes: "full control for enterprise admins", givesUp: "a simple settings page for small teams", note: "The customers asked for these roles, so I would build what they described." },
        success: ["Enterprise deals closed"],
        refuses: [],
        timeSplit: split(10, 15, 45, 30),
        axis: 0.8,
      },
      Mid: {
        level: "Mid", domain: "B2B collaboration tools (placeholder)", ai: true,
        framing: "Give enterprise admins custom roles without changing what small teams see.",
        questions: ["How many workspaces are small?", "What do enterprise admins ask for first?", "How long does each option take to build?"],
        priorities: ["Custom roles at the workspace level, shipped in one quarter", "An audit log for access"],
        cuts: ["Per-project roles in this phase", "Approval before external sharing"],
        tradeoff: { optimizes: "closing the two deals this quarter", givesUp: "per-project control that some enterprises will want", note: "Workspace-level roles take about one quarter and cover the audit and role asks that the deals depend on." },
        success: ["Enterprise deals closed", "Time for small teams to share a first project"],
        refuses: ["Adding settings to the default page that only enterprise admins need"],
        timeSplit: split(20, 15, 35, 30),
        axis: 0.3,
      },
      Senior: {
        level: "Senior", domain: "B2B collaboration tools (placeholder)", ai: true,
        framing: "Enterprises asked for features, but what admins described was safe defaults and proof of who accessed what.",
        questions: ["What do admins do when they ask for per-project roles?", "Which request could a simpler control meet?", "How does a permissions change reach existing workspaces?"],
        priorities: ["Safe defaults that most workspaces never change", "An advanced layer that only appears for workspaces that need it", "An audit log that answers who accessed what"],
        cuts: ["A fully custom role editor in phase one", "Per-project roles until the data migration is scoped"],
        tradeoff: { optimizes: "a simple default with power available on demand", givesUp: "building everything enterprises listed", note: "Layering lets two audiences share one product without either paying for the other." },
        success: ["Enterprise deals closed", "Time for small teams to share a first project", "Support tickets about who can see what"],
        refuses: ["Putting enterprise controls in the main settings page for everyone"],
        timeSplit: split(25, 15, 30, 30),
        axis: 0.1,
      },
      Lead: {
        level: "Lead", domain: "B2B collaboration tools (placeholder)", ai: true,
        framing: "Decide which enterprise needs the company will meet, and align both engineering teams and the sales plan behind that choice.",
        questions: ["What does the migration cost against the revenue it unlocks?", "Who owns the security review and its timeline?", "Which asks can we defer without losing the deals?"],
        priorities: ["A joint plan for the platform and collaboration teams", "A staged path from workspace roles to per-project roles", "An early security review"],
        cuts: ["Any request that needs the migration before the plan is agreed"],
        tradeoff: { optimizes: "a defensible path for enterprise needs", givesUp: "promising everything to close these two deals", note: "Deal pressure is real, but a rushed access model creates a security risk that outlasts the quarter." },
        success: ["Enterprise deals closed", "Security review passed on first attempt", "No rise in small-team setup time"],
        refuses: ["Committing dates to customers before the migration is scoped"],
        timeSplit: split(30, 20, 20, 30),
        axis: 0.5,
      },
    },
  },
};

export function getPerspectives(slug: string) {
  return perspectiveSets[slug];
}
