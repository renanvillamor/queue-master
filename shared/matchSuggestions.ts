/**
 * Pure, platform-agnostic match-suggestion logic.
 * No React Native / native-module imports — safe to use in Jest node environment.
 */
import {
  LEVELS,
  LEVEL_VALUE,
  SUGGESTION_PRIORITY_THRESHOLD_MINUTES as PRIORITY_THRESHOLD,
} from "@/app.constants";
import { Player } from "@/models/Player";
import { Team } from "@/models/Team";

export interface GeneratedMatchResult {
  teams: Team[];
  meta: {
    score: number;
    components: Record<string, number>;
    rationale?: string;
  };
}

/** Minimal shape required from pairStats entries (store's PairStat is a superset). */
export interface PairStatRecord {
  teamCount: number;
}

export const SUGGESTION_PRIORITY_THRESHOLD_MINUTES = PRIORITY_THRESHOLD;

// Stable lexicographic pair key — identical to the one used in useMatchStore.
function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

// Generic k-combinations of an array.
function combinationsOf<T>(arr: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [first, ...rest] = arr;
  return [
    ...combinationsOf(rest, k - 1).map((c) => [first, ...c]),
    ...combinationsOf(rest, k),
  ];
}

/**
 * Total past teammate pair count across both teams.
 * Lower = more novel pairing.
 */
function countPastTeammatePairs(
  teamA: Player[],
  teamB: Player[],
  pairStats: Record<string, PairStatRecord>,
): number {
  let total = 0;
  const addPairs = (team: Player[]) => {
    for (let i = 0; i < team.length - 1; i++) {
      for (let j = i + 1; j < team.length; j++) {
        total += pairStats[pairKey(team[i].id, team[j].id)]?.teamCount ?? 0;
      }
    }
  };
  addPairs(teamA);
  addPairs(teamB);
  return total;
}

function getPriorityCount(players: Player[]): number {
  return players.filter((p) => minutesSinceLastPlayed(p) > PRIORITY_THRESHOLD)
    .length;
}

/**
 * From `pool`, find the best quartet + team split that:
 *   1. Maximises the number of priority players in the quartet.
 *   2. Among equal priority, minimises total past teammate pairings.
 *
 * Only the top-10 (by priority sort) are considered per round to keep
 * runtime bounded — C(10,4) × 3 = 630 evaluations at most.
 */
function bestSameLevelSplit(
  pool: Player[],
  pairStats: Record<string, PairStatRecord>,
): { teamA: Player[]; teamB: Player[]; quartet: Player[] } | null {
  const candidates = pool.slice(0, Math.min(pool.length, 10));
  const quartets = combinationsOf(candidates, 4);

  let bestPriority = -1;
  let bestPairs = Infinity;
  let best: { teamA: Player[]; teamB: Player[]; quartet: Player[] } | null =
    null;

  for (const quartet of quartets) {
    const [A, B, C, D] = quartet;
    const priCount = getPriorityCount(quartet);
    const splits: [Player[], Player[]][] = [
      [
        [A, B],
        [C, D],
      ],
      [
        [A, C],
        [B, D],
      ],
      [
        [A, D],
        [B, C],
      ],
    ];
    for (const [teamA, teamB] of splits) {
      const pairCount = countPastTeammatePairs(teamA, teamB, pairStats);
      if (
        priCount > bestPriority ||
        (priCount === bestPriority && pairCount < bestPairs)
      ) {
        bestPriority = priCount;
        bestPairs = pairCount;
        best = { teamA, teamB, quartet };
      }
    }
  }

  return best;
}

/**
 * From the low-level and high-level pools, find the best balanced split
 * ([low, high] vs [low, high]) that minimises past teammate pairings.
 * Considers top-4 candidates from each level pool.
 */
function bestAdjacentSplit(
  poolLow: Player[],
  poolHigh: Player[],
  pairStats: Record<string, PairStatRecord>,
): {
  teamA: Player[];
  teamB: Player[];
  usedLow: Player[];
  usedHigh: Player[];
} | null {
  const lowCandidates = poolLow.slice(0, Math.min(poolLow.length, 4));
  const highCandidates = poolHigh.slice(0, Math.min(poolHigh.length, 4));
  const lowPairs = combinationsOf(lowCandidates, 2);
  const highPairs = combinationsOf(highCandidates, 2);

  let bestPriority = -1;
  let bestPairs = Infinity;
  let best: {
    teamA: Player[];
    teamB: Player[];
    usedLow: Player[];
    usedHigh: Player[];
  } | null = null;

  for (const [pL0, pL1] of lowPairs) {
    for (const [pH0, pH1] of highPairs) {
      const priCount = getPriorityCount([pL0, pL1, pH0, pH1]);
      // Two balanced splits; each team must contain one player from each level.
      const splits: [Player[], Player[]][] = [
        [
          [pL0, pH0],
          [pL1, pH1],
        ],
        [
          [pL0, pH1],
          [pL1, pH0],
        ],
      ];
      for (const [teamA, teamB] of splits) {
        const pairCount = countPastTeammatePairs(teamA, teamB, pairStats);
        if (
          priCount > bestPriority ||
          (priCount === bestPriority && pairCount < bestPairs)
        ) {
          bestPriority = priCount;
          bestPairs = pairCount;
          best = { teamA, teamB, usedLow: [pL0, pL1], usedHigh: [pH0, pH1] };
        }
      }
    }
  }

  return best;
}

function buildResult(
  teamA: Player[],
  teamB: Player[],
  rationale: string,
): GeneratedMatchResult {
  return {
    teams: [
      { name: "Team 1", players: teamA },
      { name: "Team 2", players: teamB },
    ],
    meta: { score: 1, components: {}, rationale },
  };
}

/**
 * Returns minutes since the player last played.
 * Players who have never played return Infinity (highest priority).
 */
export function minutesSinceLastPlayed(player: Player): number {
  if (!player.lastPlayed) return Infinity;
  return (Date.now() - new Date(player.lastPlayed).getTime()) / 60000;
}

/**
 * Returns true when the two players may be placed in the same match.
 * Rule: no player may be grouped with someone more than one level away.
 */
export function isCompatibleLevel(a: Player, b: Player): boolean {
  return (
    Math.abs((LEVEL_VALUE[a.level] ?? 0) - (LEVEL_VALUE[b.level] ?? 0)) <= 1
  );
}

/**
 * Pure function implementing the structured suggestion algorithm:
 *
 * 1. Only considers the players passed in (caller filters: Waiting, non-idle,
 *    not already in an active queue).
 * 2. Players idle > 15 min (or never played) are prioritised.
 * 3. Same-level quartets are formed first.
 * 4. Remaining players form adjacent-level balanced quartets — each team
 *    receives one player from each level (e.g. [B,I] vs [B,I]).
 * 5. Players more than one level apart are never grouped together.
 * 6. Within constraints above, past teammate pairs are minimised.
 *    Players who have played together before are placed on opposite teams
 *    whenever an alternative split exists.
 *
 * @param pairStats  Pass the store's `pairStats` map to enable anti-repeat
 *                   logic. Defaults to `{}` (no history = all splits equal).
 */
export function generateStructuredSuggestions(
  players: Player[],
  pairStats: Record<string, PairStatRecord> = {},
): GeneratedMatchResult[] {
  if (players.length < 4) return [];

  // Sort by priority: never-played > >15 min > recently played;
  // within the same tier, longer wait = higher priority.
  const sorted = [...players].sort((a, b) => {
    const mA = minutesSinceLastPlayed(a);
    const mB = minutesSinceLastPlayed(b);
    const priA = mA > PRIORITY_THRESHOLD;
    const priB = mB > PRIORITY_THRESHOLD;
    if (priA && !priB) return -1;
    if (!priA && priB) return 1;
    if (mA === Infinity && mB === Infinity) return 0;
    if (mA === Infinity) return -1;
    if (mB === Infinity) return 1;
    return mB - mA;
  });

  // Bucket by level (preserving priority order within each bucket).
  const byLevel: Record<string, Player[]> = {};
  for (const p of sorted) {
    const lvl = p.level ?? "Beginner";
    byLevel[lvl] = byLevel[lvl] ?? [];
    byLevel[lvl].push(p);
  }

  const used = new Set<string>();
  const results: GeneratedMatchResult[] = [];

  // Same-level quartets — interleaved across levels by priority so higher-wait
  // players in any level are not starved by a lower-priority Beginner pool.
  while (true) {
    let bestResult: ReturnType<typeof bestSameLevelSplit> | null = null;
    let bestLevel: string | null = null;
    let bestPriority = -1;
    let bestPairCount = Infinity;

    for (const level of LEVELS) {
      const available = (byLevel[level] ?? []).filter((p) => !used.has(p.id));
      if (available.length < 4) continue;
      const candidate = bestSameLevelSplit(available, pairStats);
      if (!candidate) continue;
      const priCount = getPriorityCount(candidate.quartet);
      const pairCount = countPastTeammatePairs(
        candidate.teamA,
        candidate.teamB,
        pairStats,
      );
      if (
        priCount > bestPriority ||
        (priCount === bestPriority && pairCount < bestPairCount)
      ) {
        bestPriority = priCount;
        bestPairCount = pairCount;
        bestResult = candidate;
        bestLevel = level;
      }
    }

    if (!bestResult || !bestLevel) break;
    bestResult.quartet.forEach((p) => used.add(p.id));
    results.push(
      buildResult(
        bestResult.teamA,
        bestResult.teamB,
        `same-level:${bestLevel}`,
      ),
    );
  }

  // Adjacent-level balanced quartets.
  const adjacentBands: [string, string][] = [
    ["Beginner", "Intermediate"],
    ["Intermediate", "Advanced"],
    ["Advanced", "Pro"],
  ];

  for (const [levelLow, levelHigh] of adjacentBands) {
    while (true) {
      const poolLow = (byLevel[levelLow] ?? []).filter((p) => !used.has(p.id));
      const poolHigh = (byLevel[levelHigh] ?? []).filter(
        (p) => !used.has(p.id),
      );
      if (poolLow.length < 2 || poolHigh.length < 2) break;
      const result = bestAdjacentSplit(poolLow, poolHigh, pairStats);
      if (!result) break;
      result.usedLow.forEach((p) => used.add(p.id));
      result.usedHigh.forEach((p) => used.add(p.id));
      results.push(
        buildResult(
          result.teamA,
          result.teamB,
          `mixed:${levelLow}+${levelHigh}`,
        ),
      );
    }
  }

  return results;
}
