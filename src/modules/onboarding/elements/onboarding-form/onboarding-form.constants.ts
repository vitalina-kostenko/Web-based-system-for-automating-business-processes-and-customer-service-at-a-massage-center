import { MAX_GOALS, type Intensity } from "@/shared/constants/wellness.constants";

// constant
export const STEPS = [
  { title: "Which city is convenient for you?", hint: "We will show masters and free time there" },
  { title: "What do you expect from a massage?", hint: `Choose up to ${MAX_GOALS} options` },
  { title: "What intensity do you like?", hint: "The master will always adjust the pressure on the spot" },
  { title: "How often do you want to come?", hint: "We will remind you to book on this schedule" },
  { title: "When is more convenient for you?", hint: "We will show this time first when you book" },
  { title: "Remind you about the next session?", hint: "Reminders will appear in the overview and the calendar" },
] as const;

// constant
export const INTENSITY_HINTS: Record<Intensity, string> = {
  soft: "Stroking, relaxation",
  medium: "Classic muscle work",
  strong: "Deep work, sports",
};
