import type { Difficulty, SkillSlug } from "@/lib/skills";

/**
 * Lessons (IA 10, PRD 6.2): 60 to 90 second interactive micro-lessons, five
 * screens each: scenario, choice, reveal, apply, takeaway.
 * Rules (LE-1): one idea and under 25 words per screen. Option labels stay
 * short. `npm run check:lessons` enforces the word budget and tagging rules.
 * Tagging (IA 9.3): the first Skill is primary, up to two more are secondary.
 */
export type SortApply = {
  kind: "sort";
  instruction: string;
  /** Left and right bucket names */
  buckets: [string, string];
  /** `bucket` is 0 or 1 */
  items: { id: string; label: string; bucket: 0 | 1 }[];
};
export type PickApply = {
  kind: "pick";
  instruction: string;
  options: { id: string; label: string; feedback: string; best?: boolean }[];
};
export type SliderApply = {
  kind: "slider";
  instruction: string;
  min: number;
  max: number;
  step: number;
  start: number;
  /** The value the scenario's arithmetic gives */
  answer: number;
  prefix: string;
  below: string;
  exact: string;
  above: string;
};
export type Apply = SortApply | PickApply | SliderApply;

export type Lesson = {
  slug: string;
  title: string;
  concept: string;
  difficulty: Difficulty;
  minutes: 1 | 2;
  skills: SkillSlug[];
  /** Lucide icon key for the scenario image */
  icon: "search" | "users" | "scale" | "undo" | "layers" | "clock" | "scissors" | "list" | "radar" | "message";
  scenario: string;
  choicePrompt: string;
  options: { id: string; label: string; reveal: string }[];
  apply: Apply;
  takeaway: string;
};

export const lessons: Lesson[] = [
  {
    slug: "frame-the-problem-first",
    title: "Frame the problem first",
    concept: "Problem framing",
    difficulty: "Beginner",
    minutes: 1,
    skills: ["problem-framing"],
    icon: "search",
    scenario: "Users abandon checkout. Your manager says: add a progress bar.",
    choicePrompt: "What do you do first?",
    options: [
      { id: "build", label: "Build the progress bar", reveal: "Problem framing: you started from a solution. A progress bar may help, but you do not yet know the problem." },
      { id: "ask", label: "Ask why people leave", reveal: "Problem framing: you asked what is happening before choosing a fix. That is where good design starts." },
    ],
    apply: {
      kind: "pick",
      instruction: "Which is a problem statement, not a solution?",
      options: [
        { id: "a", label: "Add a progress bar to checkout", feedback: "That is a solution. It assumes people leave because they cannot see the steps." },
        { id: "b", label: "New buyers leave at the shipping step", best: true, feedback: "This names who, where and what happens, without assuming a fix." },
        { id: "c", label: "Redesign the payment screen", feedback: "That is also a solution. It skips what is actually going wrong." },
      ],
    },
    takeaway: "Describe the problem before the solution. Who struggles, where, and what happens?",
  },
  {
    slug: "choose-a-primary-user",
    title: "Choose a primary user",
    concept: "Choosing a primary user",
    difficulty: "Beginner",
    minutes: 1,
    skills: ["user-prioritization", "problem-framing"],
    icon: "users",
    scenario: "A booking app serves guests and hosts. You can design one side well first.",
    choicePrompt: "Who comes first?",
    options: [
      { id: "guests", label: "Guests, because there are more", reveal: "Choosing a primary user: you picked guests for their numbers. Also ask who the product cannot work without." },
      { id: "hosts", label: "Hosts, because they supply listings", reveal: "Choosing a primary user: you picked hosts because the product depends on them. Dependence is a strong reason." },
    ],
    apply: {
      kind: "pick",
      instruction: "Which reason best justifies a primary user?",
      options: [
        { id: "a", label: "They give the loudest feedback", feedback: "Loud is not the same as important. Volume rarely tracks value or need." },
        { id: "b", label: "The business depends on them most", best: true, feedback: "A strong reason, ideally backed by data on who creates the value." },
        { id: "c", label: "They are easiest to design for", feedback: "Ease is a tiebreaker, not a reason to put someone first." },
      ],
    },
    takeaway: "Pick one user first and say why. A clear reason beats serving everyone equally.",
  },
  {
    slug: "every-choice-gives-something-up",
    title: "Every choice gives something up",
    concept: "Tradeoffs",
    difficulty: "Beginner",
    minutes: 1,
    skills: ["tradeoffs"],
    icon: "scale",
    scenario: "A team can ship the redesign in two weeks, or polish it for six.",
    choicePrompt: "Which would you choose?",
    options: [
      { id: "ship", label: "Ship in two weeks", reveal: "Tradeoff: you optimized for speed and gave up polish. Neither is free. Naming both is the skill." },
      { id: "polish", label: "Polish for six weeks", reveal: "Tradeoff: you optimized for quality and gave up four weeks of learning. Naming both is the skill." },
    ],
    apply: {
      kind: "sort",
      instruction: "Shipping in two weeks. Sort each one.",
      buckets: ["Optimized for", "Gave up"],
      items: [
        { id: "a", label: "Early feedback", bucket: 0 },
        { id: "b", label: "A polished first look", bucket: 1 },
        { id: "c", label: "Learning sooner", bucket: 0 },
        { id: "d", label: "Handling every edge case", bucket: 1 },
        { id: "e", label: "Finished animations", bucket: 1 },
      ],
    },
    takeaway: "Every choice optimizes for something and gives something up. Say both out loud.",
  },
  {
    slug: "reversible-or-irreversible",
    title: "Reversible or irreversible?",
    concept: "Reversible vs irreversible decisions",
    difficulty: "Intermediate",
    minutes: 1,
    skills: ["tradeoffs", "scoping"],
    icon: "undo",
    scenario: "Two decisions are due: a button label and a database schema.",
    choicePrompt: "Which deserves more debate?",
    options: [
      { id: "label", label: "The button label", reveal: "Reversible vs irreversible: a label is easy to change later, so it deserves less debate than you gave it." },
      { id: "schema", label: "The database schema", reveal: "Reversible vs irreversible: a schema is costly to undo, so spending time there is wise." },
    ],
    apply: {
      kind: "sort",
      instruction: "Sort each decision by how easy it is to undo.",
      buckets: ["Easy to undo", "Hard to undo"],
      items: [
        { id: "a", label: "Button color", bucket: 0 },
        { id: "b", label: "Public pricing", bucket: 1 },
        { id: "c", label: "Onboarding copy", bucket: 0 },
        { id: "d", label: "The core data model", bucket: 1 },
        { id: "e", label: "A launch date announced to customers", bucket: 1 },
      ],
    },
    takeaway: "Move fast on reversible decisions. Slow down on the ones you cannot undo.",
  },
  {
    slug: "usable-buildable-worth-it",
    title: "Usable, buildable, worth it",
    concept: "Usability, feasibility and viability",
    difficulty: "Intermediate",
    minutes: 1,
    skills: ["feasibility", "business-viability"],
    icon: "layers",
    scenario: "Designers love a feature. Engineers say six months. Finance asks what it earns.",
    choicePrompt: "Which concern do you raise first?",
    options: [
      { id: "use", label: "Can people use it?", reveal: "Usability: can people use it? One of three lenses. Feasibility and viability matter equally." },
      { id: "build", label: "Can we build it?", reveal: "Feasibility: can we build it? One of three lenses. Usability and viability matter equally." },
      { id: "worth", label: "Is it worth it?", reveal: "Viability: is it worth it to the business? One of three lenses, beside usability and feasibility." },
    ],
    apply: {
      kind: "pick",
      instruction: "\"It takes six months to build.\" Which lens is this?",
      options: [
        { id: "a", label: "Usability", feedback: "That is about whether people can use it, not whether we can build it." },
        { id: "b", label: "Feasibility", best: true, feedback: "This is about what we can build, with this team, in this time." },
        { id: "c", label: "Viability", feedback: "That is about business value. Build effort is a feasibility concern." },
      ],
    },
    takeaway: "Good ideas pass three lenses: people can use it, we can build it, it is worth it.",
  },
  {
    slug: "the-cost-of-delay",
    title: "The cost of delay",
    concept: "Cost of delay",
    difficulty: "Intermediate",
    minutes: 1,
    skills: ["business-viability", "tradeoffs"],
    icon: "clock",
    scenario: "A feature will earn $1,000 a week once live. Polishing delays launch four weeks.",
    choicePrompt: "What would you do?",
    options: [
      { id: "now", label: "Launch now, polish later", reveal: "Cost of delay: you avoided losing weekly earnings. Every week of delay has a price, even if nobody sees it." },
      { id: "wait", label: "Delay launch to polish", reveal: "Cost of delay: waiting has a price, even when it is invisible. Make sure the polish is worth it." },
    ],
    apply: {
      kind: "slider",
      instruction: "Drag to the revenue the four-week delay costs.",
      min: 0,
      max: 8000,
      step: 1000,
      start: 2000,
      answer: 4000,
      prefix: "$",
      below: "Count every week of delay. Four weeks at $1,000 a week is more than that.",
      exact: "Four weeks at $1,000 a week is $4,000. That is the number to weigh against the polish.",
      above: "That is more than the delay costs. Four weeks at $1,000 a week is $4,000.",
    },
    takeaway: "Waiting is a choice with a price. Estimate the cost of delay before you polish.",
  },
  {
    slug: "scope-an-mvp",
    title: "Scope an MVP",
    concept: "Scoping an MVP",
    difficulty: "Beginner",
    minutes: 1,
    skills: ["scoping"],
    icon: "scissors",
    scenario: "You have four weeks to ship a note-taking app. Everything feels essential.",
    choicePrompt: "Where do you start?",
    options: [
      { id: "list", label: "List every feature first", reveal: "Scoping an MVP: listing is fine, but scope starts when you cut. Decide the one job first." },
      { id: "job", label: "Name the one job it must do", reveal: "Scoping an MVP: you started from the one job the product must do. Everything else earns its place." },
    ],
    apply: {
      kind: "sort",
      instruction: "The one job: capture a note fast. Sort each feature.",
      buckets: ["In v1", "Later"],
      items: [
        { id: "a", label: "Create a note in one tap", bucket: 0 },
        { id: "b", label: "Save notes automatically", bucket: 0 },
        { id: "c", label: "Shared folders", bucket: 1 },
        { id: "d", label: "Rich text themes", bucket: 1 },
        { id: "e", label: "Sync across devices", bucket: 1 },
      ],
    },
    takeaway: "An MVP does one job well. Cut what does not serve it, then add back.",
  },
  {
    slug: "prioritize-with-a-because",
    title: "Prioritize with a because",
    concept: "Prioritization",
    difficulty: "Intermediate",
    minutes: 1,
    skills: ["scoping", "user-prioritization"],
    icon: "list",
    scenario: "Three requests arrive: faster search, dark mode, a new onboarding. One fits this month.",
    choicePrompt: "How do you decide?",
    options: [
      { id: "like", label: "Pick the one I like most", reveal: "Prioritization: a ranking needs a reason. Taste is a start, but a stated goal makes it defensible." },
      { id: "goal", label: "Pick by the goal we chase", reveal: "Prioritization: you ranked by a goal. That makes the order explainable, and easy to change when the goal changes." },
    ],
    apply: {
      kind: "pick",
      instruction: "The goal is first-week retention. Which reason is strongest?",
      options: [
        { id: "a", label: "Onboarding, because week one is where people leave", best: true, feedback: "It ties the choice to the goal and to where the problem is." },
        { id: "b", label: "Dark mode, because many people asked", feedback: "Requests are a signal, but they do not connect to the retention goal." },
        { id: "c", label: "Search, because it is quick to build", feedback: "Speed to build is a factor, not a reason. It says nothing about the goal." },
      ],
    },
    takeaway: "Rank by a stated goal, then give a because. That makes priorities defensible.",
  },
  {
    slug: "run-a-pre-mortem",
    title: "Run a pre-mortem",
    concept: "Pre-mortem",
    difficulty: "Advanced",
    minutes: 1,
    skills: ["systems-thinking", "tradeoffs"],
    icon: "radar",
    scenario: "Launch is near. Imagine it is six months later and the launch failed.",
    choicePrompt: "What do you do with that thought?",
    options: [
      { id: "dismiss", label: "Dismiss it and stay positive", reveal: "Pre-mortem: staying positive hides risks. Teams that imagine failure early find problems while they are cheap to fix." },
      { id: "write", label: "Write down how it failed", reveal: "Pre-mortem: you imagined failure in advance. That surfaces risks while they are still cheap to fix." },
    ],
    apply: {
      kind: "pick",
      instruction: "Which is a useful pre-mortem question?",
      options: [
        { id: "a", label: "What would have to be true for this to fail?", best: true, feedback: "It invites specific causes you can act on before launch." },
        { id: "b", label: "Who will we blame if it fails?", feedback: "Blame looks backward at people, not forward at causes you can fix." },
        { id: "c", label: "How do we prove it will succeed?", feedback: "That seeks confirmation. A pre-mortem looks for what could go wrong." },
      ],
    },
    takeaway: "Before launch, imagine the failure and list its causes. Then fix what you can.",
  },
  {
    slug: "lead-with-the-decision",
    title: "Lead with the decision",
    concept: "Communication",
    difficulty: "Beginner",
    minutes: 1,
    skills: ["communication"],
    icon: "message",
    scenario: "You present a design to executives. You have two minutes.",
    choicePrompt: "How do you open?",
    options: [
      { id: "process", label: "Walk through my process", reveal: "Communication: starting with process makes busy listeners wait for the point. Lead with what you decided." },
      { id: "decision", label: "State the decision first", reveal: "Communication: you led with the decision. Busy listeners get the point first, and the reasoning after." },
    ],
    apply: {
      kind: "pick",
      instruction: "Which opening leads with the decision?",
      options: [
        { id: "a", label: "First, some background on our research.", feedback: "Background first makes the listener wait. Say what you decided, then why." },
        { id: "b", label: "We should simplify checkout to two steps. Here is why.", best: true, feedback: "The decision comes first, and the reasoning follows." },
        { id: "c", label: "There are many ways to look at checkout.", feedback: "That keeps every option open and never says what you recommend." },
      ],
    },
    takeaway: "Lead with the decision, then the reasons. Busy people read the first line.",
  },
  {
    slug: "ask-before-you-design",
    title: "Ask before you design",
    concept: "Clarifying questions",
    difficulty: "Beginner",
    minutes: 1,
    skills: ["problem-framing", "communication"],
    icon: "message",
    scenario: "An interviewer gives you a one-line prompt and thirty minutes.",
    choicePrompt: "What do you do first?",
    options: [
      { id: "sketch", label: "Start sketching right away", reveal: "Clarifying questions: sketching first means designing for a problem you have guessed. Questions come before ideas." },
      { id: "ask", label: "Ask who, what and why", reveal: "Clarifying questions: you asked about the user, the goal and the reason. That turns a vague prompt into a problem." },
    ],
    apply: {
      kind: "pick",
      instruction: "Which is the strongest clarifying question?",
      options: [
        { id: "a", label: "What color should the button be?", feedback: "That is a detail for later. It does not shape what you design." },
        { id: "b", label: "Who struggles most, and how do we know?", best: true, feedback: "It points to the user and the evidence, and both shape the whole answer." },
        { id: "c", label: "Can I just start designing?", feedback: "That skips the question and assumes the prompt is complete." },
      ],
    },
    takeaway: "Ask about the user, the goal and the limits before you design anything.",
  },
  {
    slug: "look-past-the-first-effect",
    title: "Look past the first effect",
    concept: "Second-order effects",
    difficulty: "Intermediate",
    minutes: 1,
    skills: ["systems-thinking", "tradeoffs"],
    icon: "layers",
    scenario: "A marketplace limits each seller to ten listings to raise quality.",
    choicePrompt: "What is the likely result?",
    options: [
      { id: "once", label: "Quality rises, nothing else changes", reveal: "Second-order effects: a rule rarely changes one thing. People adapt, and the adaptation is often the larger result." },
      { id: "adapt", label: "Sellers adapt in unplanned ways", reveal: "Second-order effects: you looked past the first result. What people do next is often the real outcome." },
    ],
    apply: {
      kind: "sort",
      instruction: "The ten-listing cap. Sort each result.",
      buckets: ["Intended effect", "Side effect"],
      items: [
        { id: "a", label: "Fewer low-quality listings", bucket: 0 },
        { id: "b", label: "Sellers open extra accounts", bucket: 1 },
        { id: "c", label: "Better search results", bucket: 0 },
        { id: "d", label: "Small dealers leave", bucket: 1 },
        { id: "e", label: "Less variety in the catalog", bucket: 1 },
      ],
    },
    takeaway: "After the first effect, ask what people will do next. That is where designs surprise us.",
  },
  {
    slug: "name-the-number",
    title: "Name the number",
    concept: "Success measures",
    difficulty: "Intermediate",
    minutes: 1,
    skills: ["business-viability", "problem-framing"],
    icon: "radar",
    scenario: "You redesign onboarding. Your manager asks how you will know it worked.",
    choicePrompt: "What do you answer?",
    options: [
      { id: "like", label: "People will like it more", reveal: "Success measures: liking is hard to check. A useful measure is a number you can compare before and after." },
      { id: "number", label: "Share who finish setup in a week", reveal: "Success measures: you named a number tied to the goal. That lets everyone see whether the change worked." },
    ],
    apply: {
      kind: "pick",
      instruction: "Which is the best success measure for onboarding?",
      options: [
        { id: "a", label: "More screens viewed per visit", feedback: "Views can rise when people are lost. They do not show the goal was reached." },
        { id: "b", label: "Share reaching first value within a week", best: true, feedback: "It ties to the goal, can be counted, and can be compared with before." },
        { id: "c", label: "Positive comments in meetings", feedback: "Comments are a signal, but they are hard to count or compare." },
      ],
    },
    takeaway: "Pick a measure tied to the goal, and say what you will compare it against.",
  },
  {
    slug: "check-the-capacity",
    title: "Check the capacity",
    concept: "Feasibility and capacity",
    difficulty: "Beginner",
    minutes: 1,
    skills: ["feasibility", "scoping"],
    icon: "clock",
    scenario: "Your design needs 24 engineer-weeks. Three engineers have six weeks.",
    choicePrompt: "What do you check first?",
    options: [
      { id: "design", label: "Whether the design is strong enough", reveal: "Feasibility: a strong design still has to fit the time and people available. Check capacity before you commit." },
      { id: "capacity", label: "Whether the work fits the capacity", reveal: "Feasibility: you compared the work with what the team can deliver. That is the first honest check." },
    ],
    apply: {
      kind: "slider",
      instruction: "Drag to the engineer-weeks three engineers have in six weeks.",
      min: 0,
      max: 30,
      step: 3,
      start: 9,
      answer: 18,
      prefix: "",
      below: "Multiply the engineers by the weeks. Three engineers for six weeks is more than that.",
      exact: "Three engineers times six weeks is 18 engineer-weeks. The design needs 24, so something must be cut.",
      above: "That is more than the team has. Three engineers times six weeks is 18.",
    },
    takeaway: "Compare the work with the team's capacity before promising a date. Cut or stage the gap.",
  },
  {
    slug: "buyer-and-user",
    title: "The buyer is not the user",
    concept: "Buyer and user",
    difficulty: "Intermediate",
    minutes: 1,
    skills: ["user-prioritization", "business-viability"],
    icon: "users",
    scenario: "A work tool is bought by managers but used every day by their teams.",
    choicePrompt: "Who do you design for first?",
    options: [
      { id: "buyer", label: "The managers who pay", reveal: "Buyer and user: the buyer signs the contract, but daily users decide whether the tool lives in real work." },
      { id: "user", label: "The team who uses it daily", reveal: "Buyer and user: daily use drives renewals. The buyer still has to see the value to keep paying." },
    ],
    apply: {
      kind: "sort",
      instruction: "Sort each need by who it matters to most.",
      buckets: ["Buyer", "User"],
      items: [
        { id: "a", label: "Reports for leadership", bucket: 0 },
        { id: "b", label: "Fast daily entry", bucket: 1 },
        { id: "c", label: "Cost and security review", bucket: 0 },
        { id: "d", label: "Fewer clicks per task", bucket: 1 },
        { id: "e", label: "Proof of value at renewal", bucket: 0 },
      ],
    },
    takeaway: "Name the buyer and the user. Serve daily users first, and give buyers proof of value.",
  },
  {
    slug: "label-the-why",
    title: "Label the why",
    concept: "Communication",
    difficulty: "Beginner",
    minutes: 1,
    skills: ["communication"],
    icon: "message",
    scenario: "You sketch a screen for a reviewer who is not in the room.",
    choicePrompt: "How do you label it?",
    options: [
      { id: "names", label: "Name each part only", reveal: "Communication: names show what is on the screen. Reviewers also need the reason each part is there." },
      { id: "why", label: "Say why each part exists", reveal: "Communication: you added the reason. A sketch that carries its reasoning works without you in the room." },
    ],
    apply: {
      kind: "sort",
      instruction: "Sort each label by what it tells the reviewer.",
      buckets: ["Says what it is", "Says why it is there"],
      items: [
        { id: "a", label: "Search field", bucket: 0 },
        { id: "b", label: "Lets new buyers find items fast", bucket: 1 },
        { id: "c", label: "Price summary", bucket: 0 },
        { id: "d", label: "Shows total cost before committing", bucket: 1 },
        { id: "e", label: "Back button", bucket: 0 },
      ],
    },
    takeaway: "Label what each part is and why it is there. Your sketch should speak for you.",
  },
];

export function getLesson(slug: string) {
  return lessons.find((l) => l.slug === slug);
}

export const primarySkill = (l: Lesson) => l.skills[0];
export const lessonsForSkill = (skill: SkillSlug) => lessons.filter((l) => l.skills.includes(skill));
