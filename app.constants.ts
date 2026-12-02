// Team colors for team 1 (red-400) and team 2 (blue-400)
export const TEAM_COLORS = [
  "#f87171", // Tailwind red-400
  "#60a5fa", // Tailwind blue-400
];
export const PASTEL_COLORS = [
  "#FFB3C6",
  "#FCF6BD",
  "#D0F4DE",
  "#A9DEF9",
  "#E4C1F9",
];

export const LEVELS = ["Beginner", "Intermediate", "Advanced", "Pro"];
export const LEVEL_VALUE: Record<string, number> = {
  Beginner: 0,
  Intermediate: 1,
  Advanced: 2,
  Pro: 3,
};
export const SUGGESTION_PRIORITY_THRESHOLD_MINUTES = 15;
// export const LEVELS = ["Bobo", "Pina-M", "Humble-giro"];
export const PLAYER_STATUS = {
  WAITING: "Waiting",
  QUEUED: "Queued",
  PLAYING: "Playing",
};

export const DEFAULT_TEAM = [
  { name: "Team 1", players: [] },
  { name: "Team 2", players: [] },
];

export const PLAYER_FILTER_OPTIONS = [
  { label: "All", value: "all" },
  { label: "Idle", value: "idle" },
  { label: "Queued", value: PLAYER_STATUS.QUEUED },
  { label: "Playing", value: PLAYER_STATUS.PLAYING },
  { label: "Waiting", value: PLAYER_STATUS.WAITING },
];

export type PlayerLevel = "Beginner" | "Intermediate" | "Advanced" | "Pro";
export type PlayerStatus = "Waiting" | "Queued" | "Playing";

export const COURT_PREFIX = "Court";
export const QUEUE_PREFIX = "Queue";
export const DEFAULT_PLAYER_STATUS = PLAYER_STATUS.WAITING;

// GitHub repository used for the App Version / Update tiles in Settings.
// Releases must be publicly readable (public repo) for the app to fetch them.
export const GITHUB_OWNER = "renanvillamor";
export const GITHUB_REPO = "queue-master";
