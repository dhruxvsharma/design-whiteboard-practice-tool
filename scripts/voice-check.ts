/** Checks for the voice rules: npm run check:voice */
import { chooseVoice, englishVoices, focusOn, shouldSpeak, speechErrorMessage, splitTranscript, type VoiceInfo } from "../lib/speech-logic";

let failed = 0;
const ok = (name: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  " + detail}`);
  if (!cond) failed++;
};

// When to read aloud
ok("'voice' reads aloud only questions that were spoken", shouldSpeak("voice", true) && !shouldSpeak("voice", false));
ok("'always' reads aloud typed questions too", shouldSpeak("always", false) && shouldSpeak("always", true));
ok("'off' never reads aloud", !shouldSpeak("off", true) && !shouldSpeak("off", false));

// Errors
for (const c of ["not-allowed", "service-not-allowed", "no-speech", "audio-capture", "network", "something-new"]) {
  ok(`error '${c}' has a plain message with a way forward`, speechErrorMessage(c).length > 20);
}
ok("a deliberate stop shows no error", speechErrorMessage("aborted") === "");
ok("permission errors tell the learner they can type instead", /type your question/.test(speechErrorMessage("not-allowed")));
ok("error messages do not blame the learner", !/\b(you failed|your fault|wrong)\b/i.test(["not-allowed", "no-speech", "network"].map(speechErrorMessage).join(" ")));

// Transcripts
const t = splitTranscript([{ transcript: "Who are the users ", isFinal: true }, { transcript: "and how many", isFinal: false }]);
ok("final and interim text are separated", t.finalText === "Who are the users" && t.interimText === "and how many");
ok("an empty result is empty", splitTranscript([]).finalText === "" && splitTranscript([]).interimText === "");
ok("several final parts are joined in order", splitTranscript([{ transcript: "What is ", isFinal: true }, { transcript: "the budget", isFinal: true }]).finalText === "What is the budget");

// Voices
const voices: VoiceInfo[] = [
  { name: "Anna", lang: "de-DE", voiceURI: "anna" },
  { name: "Daniel", lang: "en-GB", voiceURI: "daniel" },
  { name: "Samantha", lang: "en-US", voiceURI: "samantha", default: true },
  { name: "Alex", lang: "en_US", voiceURI: "alex" },
];
ok("only English voices are offered", englishVoices(voices).map((v) => v.name).join() === "Daniel,Samantha,Alex");
ok("the saved voice is used when it exists", chooseVoice(voices, "daniel")?.name === "Daniel");
ok("a missing saved voice falls back to the default English voice", chooseVoice(voices, "gone")?.name === "Samantha");
ok("with no default it takes the first English voice", chooseVoice(voices.map((v) => ({ ...v, default: false })))?.name === "Daniel");
ok("no English voice means no choice", chooseVoice([{ name: "Anna", lang: "de-DE", voiceURI: "anna" }]) === undefined);
ok("a saved non-English voice is ignored", chooseVoice(voices, "anna")?.name === "Samantha");

// Focus mode
ok("focus mode is on by default when the canvas is showing", focusOn(undefined, true));
ok("a saved choice of off is respected", !focusOn(false, true));
ok("a saved choice of on is respected", focusOn(true, true));
ok("there is no focus mode when the canvas is not showing", !focusOn(true, false) && !focusOn(undefined, false));

process.exit(failed ? 1 : 0);
