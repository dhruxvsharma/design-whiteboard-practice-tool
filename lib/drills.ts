import type { Difficulty, SkillSlug } from "@/lib/skills";

/** Tradeoff chips (IA section 9.2). Extendable. */
export const chips = ["Speed", "Control", "Trust", "Simplicity", "Cost"] as const;
export type Chip = (typeof chips)[number];

export type DrillOption = {
  id: string;
  label: string;
  detail: string;
  /** Position on the Speed vs Control axis: -1 is Speed, +1 is Control */
  axis: number;
};

export type DrillReasoning = {
  optionId: string;
  reasoning: string;
  optimizes: string;
  givesUp: string;
};

export type Drill = {
  slug: string;
  skills: SkillSlug[]; // primary first
  difficulty: Difficulty;
  minutes: number;
  scenario: string;
  options: DrillOption[];
  /** Sample distribution until real answers exist. Sums to 100. */
  peers: Record<string, number>;
  junior: DrillReasoning;
  senior: DrillReasoning;
};

/**
 * Seed Drills for the prototype. Peer numbers and the junior and senior
 * reasoning are sample content, labeled as such in the interface.
 */
export const drills: Drill[] = [
  {
    slug: "reuse-or-rebuild-address-form",
    skills: ["tradeoffs", "feasibility"],
    difficulty: "Beginner",
    minutes: 3,
    scenario:
      "A new checkout needs a shipping step. Engineering offers two paths: reuse the existing address form this week, or build a new address picker with autocomplete in four weeks.",
    options: [
      {
        id: "reuse",
        label: "Reuse the existing form",
        detail: "Ship this week with the form people already know.",
        axis: -0.8,
      },
      {
        id: "reuse-measure",
        label: "Reuse it, then measure",
        detail: "Ship now, track address errors, build the picker only if the data asks for it.",
        axis: -0.3,
      },
      {
        id: "build",
        label: "Build the new picker",
        detail: "Hold the launch four weeks for the better experience.",
        axis: 0.8,
      },
    ],
    peers: { reuse: 31, "reuse-measure": 22, build: 47 },
    junior: {
      optionId: "build",
      reasoning:
        "Autocomplete is clearly the better experience, so I would hold the launch until it is ready.",
      optimizes: "the quality of the shipping step",
      givesUp: "four weeks of learning from real customers",
    },
    senior: {
      optionId: "reuse-measure",
      reasoning:
        "The form is easy to change later, and the launch date is not. Ship it, watch address errors, and let the numbers decide whether the picker is worth four weeks.",
      optimizes: "speed and the option to change course",
      givesUp: "a polished first impression",
    },
  },
  {
    slug: "link-or-roles-for-sharing",
    skills: ["scoping", "user-prioritization"],
    difficulty: "Intermediate",
    minutes: 4,
    scenario:
      "A notes app is adding sharing. Teams are asking for roles and permissions. Solo users are asking for a simple link. You can fully build one this quarter.",
    options: [
      {
        id: "link",
        label: "Simple link sharing",
        detail: "Anyone with the link can view. Quick to build and easy to explain.",
        axis: -0.7,
      },
      {
        id: "invite",
        label: "Invite by email only",
        detail: "Named people get access. No roles yet.",
        axis: 0.1,
      },
      {
        id: "roles",
        label: "Roles and permissions",
        detail: "Viewer, commenter and editor, set per person.",
        axis: 0.85,
      },
    ],
    peers: { link: 38, invite: 41, roles: 21 },
    junior: {
      optionId: "roles",
      reasoning:
        "Teams pay more, so the feature they asked for should come first and cover every case.",
      optimizes: "completeness for teams",
      givesUp: "the simple path most people need first",
    },
    senior: {
      optionId: "invite",
      reasoning:
        "Named access covers the real risk of sharing by accident, and it gives teams a foundation. Roles can be added on top without redoing it.",
      optimizes: "trust and a base to build on",
      givesUp: "the instant convenience of a link",
    },
  },
  {
    slug: "cursors-or-presence",
    skills: ["feasibility", "scoping"],
    difficulty: "Beginner",
    minutes: 3,
    scenario:
      "Your design relies on live collaboration cursors. Engineering estimates six weeks. The launch is in three.",
    options: [
      {
        id: "presence",
        label: "Cut cursors, ship presence avatars",
        detail: "Show who is in the file. Add cursors after launch.",
        axis: -0.6,
      },
      {
        id: "desktop",
        label: "Cursors on desktop only",
        detail: "Narrow the platform to fit the schedule.",
        axis: 0.2,
      },
      {
        id: "move",
        label: "Move the launch",
        detail: "Keep the full design and push the date three weeks.",
        axis: 0.9,
      },
    ],
    peers: { presence: 54, desktop: 29, move: 17 },
    junior: {
      optionId: "move",
      reasoning:
        "The design is only right with cursors, so I would ask for more time.",
      optimizes: "fidelity to the design",
      givesUp: "the launch date and the team's trust in the plan",
    },
    senior: {
      optionId: "presence",
      reasoning:
        "Presence delivers the core promise, knowing who is here, at a fraction of the cost. Cursors become a follow-up instead of a blocker.",
      optimizes: "speed and a dependable date",
      givesUp: "the richest version of the experience",
    },
  },
  {
    slug: "short-signup-or-more-data",
    skills: ["user-prioritization", "business-viability"],
    difficulty: "Intermediate",
    minutes: 4,
    scenario:
      "Marketing wants eight fields at sign-up to personalize emails. Design wants three. Sign-up completion has been flat for a quarter.",
    options: [
      {
        id: "short",
        label: "Three fields only",
        detail: "Name, email and password. Ask for the rest later.",
        axis: -0.7,
      },
      {
        id: "progressive",
        label: "Three now, ask the rest in context",
        detail: "Collect details when each one becomes useful.",
        axis: -0.1,
      },
      {
        id: "full",
        label: "All eight fields up front",
        detail: "Marketing gets full data on day one.",
        axis: 0.8,
      },
    ],
    peers: { "short": 24, "progressive": 52, "full": 24 },
    junior: {
      optionId: "full",
      reasoning:
        "Marketing needs the data, so I would include all eight fields and keep everyone aligned.",
      optimizes: "completeness of data for marketing",
      givesUp: "new sign-ups who give up on a long form",
    },
    senior: {
      optionId: "progressive",
      reasoning:
        "Each field is cheapest to ask when it has a clear use. Asking later keeps sign-up short and still collects the data.",
      optimizes: "sign-up completion and honest data",
      givesUp: "the full dataset on day one",
    },
  },
  {
    slug: "tour-or-fix-the-empty-state",
    skills: ["problem-framing", "scoping"],
    difficulty: "Beginner",
    minutes: 3,
    scenario:
      "New users open the app and see a blank screen. Product proposes a five-step product tour. You have two weeks.",
    options: [
      {
        id: "tour",
        label: "Build the five-step tour",
        detail: "Explain every feature before people begin.",
        axis: 0.6,
      },
      {
        id: "empty",
        label: "Redesign the empty state",
        detail: "Show one clear first action where the blank screen is.",
        axis: -0.5,
      },
      {
        id: "research",
        label: "Watch five new users first",
        detail: "Spend three days finding out where they stall.",
        axis: 0.1,
      },
    ],
    peers: { "tour": 36, "empty": 41, "research": 23 },
    junior: {
      optionId: "tour",
      reasoning:
        "A tour explains everything, so new users will know what to do.",
      optimizes: "complete explanation of the product",
      givesUp: "time to learn whether a tour is the problem",
    },
    senior: {
      optionId: "research",
      reasoning:
        "I do not yet know why people stall. Five sessions cost three days, and they decide between a tour, a better empty state, or something else.",
      optimizes: "a fix aimed at the real cause",
      givesUp: "a visible change in the first week",
    },
  },
  {
    slug: "error-message-or-date-picker",
    skills: ["problem-framing", "feasibility"],
    difficulty: "Intermediate",
    minutes: 4,
    scenario:
      "Many people enter dates in an unexpected format and see an error. Engineering offers a clearer message in a day, or a new date picker in three weeks.",
    options: [
      {
        id: "message",
        label: "Rewrite the error message",
        detail: "Say exactly which format is expected, with an example.",
        axis: -0.8,
      },
      {
        id: "hint",
        label: "Add a format hint and auto-format",
        detail: "Show the format in the field and fix it as people type.",
        axis: -0.2,
      },
      {
        id: "picker",
        label: "Build the date picker",
        detail: "Remove typing from the flow entirely.",
        axis: 0.8,
      },
    ],
    peers: { "message": 18, "hint": 47, "picker": 35 },
    junior: {
      optionId: "picker",
      reasoning:
        "A picker removes the problem completely, so it is the best fix.",
      optimizes: "removing the error entirely",
      givesUp: "three weeks and the chance to test a smaller fix",
    },
    senior: {
      optionId: "hint",
      reasoning:
        "The error comes from not knowing the format. Showing it before people type solves most of it, and a picker can wait for the data.",
      optimizes: "a fast fix at the cause",
      givesUp: "the full removal of typing",
    },
  },
  {
    slug: "notification-default",
    skills: ["business-viability", "tradeoffs"],
    difficulty: "Intermediate",
    minutes: 4,
    scenario:
      "Push notifications lift weekly use, but many people turn them off in the first week. You choose how the app asks for permission.",
    options: [
      {
        id: "ask-now",
        label: "Ask at first launch",
        detail: "Maximum reach, before people know the app.",
        axis: -0.7,
      },
      {
        id: "ask-later",
        label: "Ask after the first useful moment",
        detail: "Explain what notifications will do, once value is clear.",
        axis: 0.0,
      },
      {
        id: "never",
        label: "Never ask, use email only",
        detail: "Avoid the permission prompt altogether.",
        axis: 0.7,
      },
    ],
    peers: { "ask-now": 22, "ask-later": 61, "never": 17 },
    junior: {
      optionId: "ask-now",
      reasoning:
        "Asking early gets the most people to allow notifications, which raises use.",
      optimizes: "the number of people who allow notifications",
      givesUp: "trust from people who have not seen the app yet",
    },
    senior: {
      optionId: "ask-later",
      reasoning:
        "The prompt is easiest to accept after people know what they will receive. A smaller group who opted in knowingly usually keeps notifications on.",
      optimizes: "trust and notifications people keep",
      givesUp: "reach on day one",
    },
  },
  {
    slug: "confirm-or-undo-delete",
    skills: ["tradeoffs", "systems-thinking"],
    difficulty: "Beginner",
    minutes: 3,
    scenario:
      "People sometimes delete projects by accident. Support gets several requests a day to restore them. Engineering offers three options.",
    options: [
      {
        id: "confirm",
        label: "Add a confirmation dialog",
        detail: "Ask are you sure before every delete.",
        axis: -0.5,
      },
      {
        id: "undo",
        label: "Show an undo message",
        detail: "Delete right away and offer undo for ten seconds.",
        axis: -0.1,
      },
      {
        id: "trash",
        label: "Keep deleted projects for 30 days",
        detail: "Add a recoverable trash that holds items.",
        axis: 0.8,
      },
    ],
    peers: { "confirm": 44, "undo": 33, "trash": 23 },
    junior: {
      optionId: "confirm",
      reasoning:
        "A dialog makes people stop and think, so accidents will drop.",
      optimizes: "a pause before every delete",
      givesUp: "speed for the people who delete on purpose",
    },
    senior: {
      optionId: "trash",
      reasoning:
        "People click through dialogs and miss ten-second messages. A recoverable trash fixes the real cost, which is losing work, whatever caused it.",
      optimizes: "the ability to recover from any mistake",
      givesUp: "simplicity, and storage for deleted items",
    },
  },
  {
    slug: "two-plans-or-three",
    skills: ["business-viability", "communication"],
    difficulty: "Intermediate",
    minutes: 4,
    scenario:
      "The pricing page lists three plans, and most visitors leave without choosing. The team debates cutting to two plans or keeping three with clearer copy.",
    options: [
      {
        id: "two",
        label: "Cut to two plans",
        detail: "Make the choice simple and drop the middle plan.",
        axis: -0.6,
      },
      {
        id: "three",
        label: "Keep three, rewrite the copy",
        detail: "Keep the ladder and say who each plan is for.",
        axis: 0.0,
      },
      {
        id: "test",
        label: "Test both before deciding",
        detail: "Run each version for three weeks.",
        axis: 0.6,
      },
    ],
    peers: { "two": 33, "three": 29, "test": 38 },
    junior: {
      optionId: "two",
      reasoning:
        "Fewer plans make the choice easier, so I would remove one.",
      optimizes: "an easier decision",
      givesUp: "revenue from the middle plan",
    },
    senior: {
      optionId: "test",
      reasoning:
        "Both ideas are reasonable, and the pricing page is easy to change back. A test shows which one raises sign-ups without lowering revenue.",
      optimizes: "evidence on both sign-ups and revenue",
      givesUp: "three weeks of a known problem",
    },
  },
  {
    slug: "shared-component-or-leave-it",
    skills: ["systems-thinking", "scoping"],
    difficulty: "Advanced",
    minutes: 5,
    scenario:
      "Two product teams each built their own date picker. They look and behave differently. A shared component would take a quarter and slow both teams.",
    options: [
      {
        id: "document",
        label: "Leave both, document the difference",
        detail: "Add guidance, and do nothing else.",
        axis: -0.8,
      },
      {
        id: "pick",
        label: "Pick one and migrate gradually",
        detail: "Choose the stronger picker and move teams over time.",
        axis: 0.1,
      },
      {
        id: "build",
        label: "Build a shared component now",
        detail: "Spend the quarter on one version for everyone.",
        axis: 0.9,
      },
    ],
    peers: { "document": 14, "pick": 49, "build": 37 },
    junior: {
      optionId: "build",
      reasoning:
        "One shared component is cleaner and removes the inconsistency for good.",
      optimizes: "consistency across products",
      givesUp: "a quarter of both teams' roadmap",
    },
    senior: {
      optionId: "pick",
      reasoning:
        "Starting from the stronger picker gives most of the consistency at a fraction of the cost. Teams migrate when it fits their plans.",
      optimizes: "consistency without stopping both roadmaps",
      givesUp: "a single clean break",
    },
  },
  {
    slug: "show-the-confidence",
    skills: ["communication", "tradeoffs"],
    difficulty: "Advanced",
    minutes: 5,
    scenario:
      "An AI feature suggests answers and is sometimes unsure. The team debates how, or whether, to show that uncertainty.",
    options: [
      {
        id: "percent",
        label: "Show a confidence percentage",
        detail: "Put a number next to every suggestion.",
        axis: 0.5,
      },
      {
        id: "labels",
        label: "Show high or low labels",
        detail: "Use a simple label only when confidence is low.",
        axis: 0.0,
      },
      {
        id: "hide",
        label: "Hide it, review low-confidence cases quietly",
        detail: "Keep the interface clean and route doubtful cases to review.",
        axis: -0.6,
      },
    ],
    peers: { "percent": 28, "labels": 58, "hide": 14 },
    junior: {
      optionId: "percent",
      reasoning:
        "A number is precise, so people can judge for themselves how much to trust the answer.",
      optimizes: "precision",
      givesUp: "simplicity, since most people read a percentage poorly",
    },
    senior: {
      optionId: "labels",
      reasoning:
        "People rarely know what 73% means. A label that appears only when it matters tells them when to check, without adding noise.",
      optimizes: "a signal people can act on",
      givesUp: "exact detail for expert users",
    },
  },
  {
    slug: "research-first-or-build",
    skills: ["problem-framing", "feasibility"],
    difficulty: "Beginner",
    minutes: 3,
    scenario:
      "A stakeholder asks for a new reports page. You have a six-week window. Nobody has talked to users about it.",
    options: [
      {
        id: "build",
        label: "Start building now",
        detail: "Use the window and adjust after launch.",
        axis: -0.7,
      },
      {
        id: "quick",
        label: "Five interviews, then build",
        detail: "Spend three days listening, then scope.",
        axis: -0.1,
      },
      {
        id: "full",
        label: "A full research phase",
        detail: "Take three weeks for interviews and a survey first.",
        axis: 0.8,
      },
    ],
    peers: { "build": 27, "quick": 55, "full": 18 },
    junior: {
      optionId: "full",
      reasoning:
        "I would do thorough research so the page is right the first time.",
      optimizes: "confidence in the direction",
      givesUp: "half the window, and the chance to ship early",
    },
    senior: {
      optionId: "quick",
      reasoning:
        "Three days of interviews usually show whether the request is real and what the page is for. That keeps most of the window for building.",
      optimizes: "a direction with evidence and time to build",
      givesUp: "depth of research",
    },
  },
  {
    slug: "power-users-or-new-users",
    skills: ["user-prioritization", "business-viability"],
    difficulty: "Intermediate",
    minutes: 4,
    scenario:
      "A dashboard serves analysts who use it daily and managers who check it weekly. You can redesign it for one group this quarter.",
    options: [
      {
        id: "analysts",
        label: "Design for analysts",
        detail: "Dense views, filters and shortcuts for daily work.",
        axis: 0.7,
      },
      {
        id: "managers",
        label: "Design for managers",
        detail: "A clear summary, with detail one click away.",
        axis: -0.4,
      },
      {
        id: "layered",
        label: "A summary layer over the detail",
        detail: "Keep the analyst view and add a manager summary on top.",
        axis: 0.2,
      },
    ],
    peers: { "analysts": 31, "managers": 22, "layered": 47 },
    junior: {
      optionId: "managers",
      reasoning:
        "Managers decide about renewals, so their needs should come first.",
      optimizes: "the buyer's view of value",
      givesUp: "the daily experience of the people who use it most",
    },
    senior: {
      optionId: "layered",
      reasoning:
        "Analysts keep their tools, and managers get the quick answer they need. It costs more than one view, but it protects both renewals and daily use.",
      optimizes: "two groups served in one product",
      givesUp: "the simplicity of a single view",
    },
  },
  {
    slug: "migrate-all-or-opt-in",
    skills: ["systems-thinking", "feasibility"],
    difficulty: "Advanced",
    minutes: 5,
    scenario:
      "A redesigned editor is ready. Thousands of customers rely on the old one, and some have custom workflows. Leadership wants it live this quarter.",
    options: [
      {
        id: "all",
        label: "Switch everyone at once",
        detail: "One launch date, one version to support.",
        axis: -0.8,
      },
      {
        id: "optin",
        label: "Opt-in beta, switch later",
        detail: "Let customers move when ready, and set a switch date.",
        axis: 0.3,
      },
      {
        id: "new",
        label: "New customers only",
        detail: "Existing customers keep the old editor for now.",
        axis: 0.8,
      },
    ],
    peers: { "all": 12, "optin": 63, "new": 25 },
    junior: {
      optionId: "all",
      reasoning:
        "One version is simpler to support, so I would switch everyone on launch day.",
      optimizes: "a single version to maintain",
      givesUp: "customers with workflows that may break",
    },
    senior: {
      optionId: "optin",
      reasoning:
        "An opt-in beta shows which workflows break while the old editor is still there. A switch date stops it from dragging on forever.",
      optimizes: "a safe path with a deadline",
      givesUp: "the simplicity of one version",
    },
  },
  {
    slug: "one-option-or-three",
    skills: ["communication", "user-prioritization"],
    difficulty: "Beginner",
    minutes: 3,
    scenario:
      "You present a design to stakeholders after two weeks of exploration. You can show one recommendation, three options, or the whole exploration.",
    options: [
      {
        id: "one",
        label: "One recommendation",
        detail: "State the choice and the reasons.",
        axis: -0.6,
      },
      {
        id: "three",
        label: "Three options and a pick",
        detail: "Show alternatives and say which you recommend.",
        axis: 0.0,
      },
      {
        id: "all",
        label: "The whole exploration",
        detail: "Walk through everything you tried.",
        axis: 0.7,
      },
    ],
    peers: { "one": 26, "three": 62, "all": 12 },
    junior: {
      optionId: "all",
      reasoning:
        "Showing everything proves how much work went into the decision.",
      optimizes: "a record of the work",
      givesUp: "stakeholders' attention and a clear decision",
    },
    senior: {
      optionId: "three",
      reasoning:
        "Options show you considered alternatives, and a clear pick keeps the meeting moving. It invites a decision instead of a debate about process.",
      optimizes: "a decision made in the meeting",
      givesUp: "the full story of the exploration",
    },
  },
];

export function getDrill(slug: string) {
  return drills.find((d) => d.slug === slug);
}

export function nextDrill(slug: string) {
  const i = drills.findIndex((d) => d.slug === slug);
  return drills[(i + 1) % drills.length];
}
