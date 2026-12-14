// Robot voice recipes: the exact settings of the robot voice tool for a sound people ask for. The tool's
// presets and the recipe cards on /robot-voice-generator/ both read this list, and scripts/render-robot.ts
// renders each recipe through the real eSpeak NG engine and the real effect code into public/robot/<slug>.mp3,
// so every clip you hear on the page is what the tool makes with those settings.
import type { RobotEffects } from "../core/audio/effects";

export interface RobotRecipe {
  slug: string;
  name: string;
  /** One line: what it sounds like and what it suits. */
  use: string;
  voice: string;
  /** Speaking speed in words per minute (eSpeak NG). */
  rate: number;
  /** eSpeak NG pitch, 0 to 99. */
  pitch: number;
  fx: Partial<RobotEffects>;
}

export const RECIPE_TEXT =
  "Greetings, human. I am a robot, and I am listening.";

export const RECIPES: RobotRecipe[] = [
  {
    slug: "clean",
    name: "Clean",
    use: "The plain eSpeak NG voice with no effect. A starting point, and good for a computer-assistant read-out.",
    voice: "en-us",
    rate: 175,
    pitch: 50,
    fx: {},
  },
  {
    slug: "dalek",
    name: "Dalek-style ring",
    use: "A low, buzzing, shouted-at-you voice made with a 30 Hz ring modulation. Suits a villain or a threatening announcer.",
    voice: "en-us",
    rate: 150,
    pitch: 30,
    fx: { ringHz: 30 },
  },
  {
    slug: "old-computer",
    name: "Old computer",
    use: "Crunchy, grainy speech from a 5-bit crusher and sample hold. Suits retro games and 1980s computer scenes.",
    voice: "en-us",
    rate: 160,
    pitch: 40,
    fx: { bits: 5, hold: 6 },
  },
  {
    slug: "cave",
    name: "Cave robot",
    use: "A slow, low voice with a long echo, as if it were speaking in a big metal room.",
    voice: "en-us",
    rate: 150,
    pitch: 35,
    fx: { echoSec: 0.18, echoFeedback: 0.55 },
  },
  {
    slug: "walkie",
    name: "Radio operator",
    use: "A mild crush with a quick speaking rate, like a voice heard over a poor radio link.",
    voice: "en-us",
    rate: 190,
    pitch: 45,
    fx: { bits: 7, hold: 3 },
  },
  {
    slug: "tin-can",
    name: "Tin-can droid",
    use: "A high, thin voice with a fast ring modulation and a short echo. Suits a small, nervous helper robot.",
    voice: "en-us",
    rate: 170,
    pitch: 75,
    fx: { ringHz: 60, echoSec: 0.06, echoFeedback: 0.4 },
  },
];
