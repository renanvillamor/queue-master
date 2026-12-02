import { Match } from "@/models/Match";
import { Player } from "@/models/Player";
import { Team } from "@/models/Team";
import {
  GeneratedMatchResult,
  generateStructuredSuggestions,
  isCompatibleLevel,
  minutesSinceLastPlayed,
  PairStatRecord,
  SUGGESTION_PRIORITY_THRESHOLD_MINUTES,
} from "@/shared/matchSuggestions";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { v4 as uuidv4 } from "uuid";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export {
  generateStructuredSuggestions,
  isCompatibleLevel,
  minutesSinceLastPlayed,
  SUGGESTION_PRIORITY_THRESHOLD_MINUTES,
};
export type { GeneratedMatchResult, PairStatRecord };

// --- Pairing / History Tracking Types ---
interface PairStat {
  teamCount: number; // times players have been teammates
  opposedCount: number; // times players have been opponents
  lastTeammateMatchIndex?: number; // most recent match index they were teammates
  lastOpposedMatchIndex?: number; // most recent match index they were opponents
}

interface MatchStore {
  matches: Match[];
  pairStats: Record<string, PairStat>; // key: playerId|playerId (sorted)
  matchIndexCounter: number; // monotonically increasing index for recency calculations
  addMatch: (
    courtId: string,
    teams: Team[],
    shuttleUsed: number,
    winnerTeamIndex?: number,
  ) => void;
  resetMatches: () => void;
  getTotalShuttleUsed: () => number;
  generateNextMatch: (players: Player[]) => GeneratedMatchResult | null; // pure generation (does not persist)
  generateMatchSuggestions: (
    players: Player[],
    limit?: number,
  ) => GeneratedMatchResult[]; // multiple suggestions
  generateDisjointMatchSuggestions: (
    players: Player[],
  ) => GeneratedMatchResult[]; // disjoint sets of players (one per 4 players)
  generateStructuredSuggestions: (players: Player[]) => GeneratedMatchResult[]; // new level-aware structured suggestions
}

// Helper: stable pair key
const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

// Map player level strings to numeric ranking for distance calculations.
// Adjust order if LEVELS order changes.
const LEVEL_VALUE: Record<string, number> = {
  Beginner: 0,
  Intermediate: 1,
  Advanced: 2,
  Pro: 3,
};

// Weight tuning constants (can be externalized / made configurable later)
const DEFAULT_WEIGHTS = {
  teamLevel: 0.35,
  unplayed: 0.3,
  recent: 0.25,
  redundancy: 0.15,
  balance: 0.25,
  opponentDiversity: 0.25,
  mixingBonus: 0.4, // additional bonus when duplicate levels are evenly split
  idlePriority: 0.3, // prioritize players idle longest
  // encourage under-played players (fewer total matches) to be scheduled
  underplayedPriority: 0.25,
  // when there are enough beginners overall, reward all-beginner quartets
  beginnerGroup: 0.3,
};

// Saturation thresholds influence when redundancy penalties max out.
const TEAM_SATURATION_THRESHOLD = 6; // after 6 times together consider saturated
const OPPOSE_SATURATION_THRESHOLD = 10; // after 10 opponent encounters saturated
const RECENT_WINDOW = 5; // matches window for recent teammate penalty

// --- Combination Utility ---
function combinationsOfFour<T>(arr: T[]): T[][] {
  const result: T[][] = [];
  const n = arr.length;
  for (let i = 0; i < n - 3; i++) {
    for (let j = i + 1; j < n - 2; j++) {
      for (let k = j + 1; k < n - 1; k++) {
        for (let l = k + 1; l < n; l++) {
          result.push([arr[i], arr[j], arr[k], arr[l]]);
        }
      }
    }
  }
  return result;
}

// Evaluate teammate pair score
function computeTeamPairScore(
  p1: Player,
  p2: Player,
  ctx: {
    pairStats: Record<string, PairStat>;
    currentMatchIndex: number;
    maxLevelDiff: number;
    weights: typeof DEFAULT_WEIGHTS;
  },
): { score: number; components: Record<string, number> } {
  const key = pairKey(p1.id!, p2.id!);
  const stats = ctx.pairStats[key];
  const levelDiff = Math.abs(
    (LEVEL_VALUE[p1.level] ?? 0) - (LEVEL_VALUE[p2.level] ?? 0),
  );
  const normLevelDiff =
    ctx.maxLevelDiff === 0 ? 0 : levelDiff / ctx.maxLevelDiff;
  const teamLevelScore = 1 - normLevelDiff; // higher is better

  let recentPenalty = 0;
  if (stats?.lastTeammateMatchIndex !== undefined) {
    const diff = ctx.currentMatchIndex - stats.lastTeammateMatchIndex;
    if (diff <= RECENT_WINDOW && diff > 0) {
      // inverse decay (most recent gets strongest penalty)
      recentPenalty = 1 / diff; // 1, 1/2, 1/3...
    }
  }

  const teamCount = stats?.teamCount ?? 0;
  const redundancyPenalty = Math.min(teamCount / TEAM_SATURATION_THRESHOLD, 1);
  const coverageBoost = teamCount === 0 ? 1 : 0; // will be scaled by weight later

  const score =
    ctx.weights.teamLevel * teamLevelScore +
    ctx.weights.unplayed * coverageBoost -
    ctx.weights.recent * recentPenalty -
    ctx.weights.redundancy * redundancyPenalty;

  return {
    score,
    components: {
      teamLevelScore,
      coverageBoost,
      recentPenalty,
      redundancyPenalty,
    },
  };
}

function evaluateMatchSplit(
  teamA: Player[],
  teamB: Player[],
  ctx: {
    pairStats: Record<string, PairStat>;
    currentMatchIndex: number;
    maxLevelDiff: number;
    weights: typeof DEFAULT_WEIGHTS;
    idleMap: Record<string, number>; // minutes idle per player
    maxIdle: number; // maximum idle minutes among eligible players
    // total counts of players per level among all eligible players
    levelCounts: Record<string, number>;
    // total matches played per player among all eligible players
    matchesMap: Record<string, number>;
    maxMatches: number; // maximum matches played among eligible players
  },
): { score: number; components: Record<string, number> } {
  const pairA = computeTeamPairScore(teamA[0], teamA[1], ctx);
  const pairB = computeTeamPairScore(teamB[0], teamB[1], ctx);

  const avgLevelA =
    (LEVEL_VALUE[teamA[0].level] + LEVEL_VALUE[teamA[1].level]) / 2;
  const avgLevelB =
    (LEVEL_VALUE[teamB[0].level] + LEVEL_VALUE[teamB[1].level]) / 2;
  const teamLevelDiff = Math.abs(avgLevelA - avgLevelB);
  const balanceScore =
    1 - (ctx.maxLevelDiff === 0 ? 0 : teamLevelDiff / ctx.maxLevelDiff);

  // Opponent diversity (lower opponent pair counts => higher diversity)
  let opposeSum = 0;
  let opposePairs = 0;
  for (const a of teamA) {
    for (const b of teamB) {
      const key = pairKey(a.id!, b.id!);
      opposeSum += ctx.pairStats[key]?.opposedCount ?? 0;
      opposePairs++;
    }
  }
  const avgOpposed = opposeSum / (opposePairs || 1);
  const opponentDiversityScore =
    1 - Math.min(avgOpposed / OPPOSE_SATURATION_THRESHOLD, 1);
  // Dynamic mixing bonus: if quartet consists of exactly two distinct levels each appearing twice,
  // reward splits that distribute levels evenly (each team contains both levels).
  let mixingBonusApplied = 0;
  const quartetLevels = [...teamA, ...teamB].map((p) => LEVEL_VALUE[p.level]);
  const levelCounts: Record<number, number> = {};
  quartetLevels.forEach((lv) => (levelCounts[lv] = (levelCounts[lv] || 0) + 1));
  const distinctLevels = Object.keys(levelCounts).length;
  const countsSorted = Object.values(levelCounts).sort();
  const isTwoByTwo =
    distinctLevels === 2 &&
    countsSorted.length === 2 &&
    countsSorted[0] === 2 &&
    countsSorted[1] === 2;
  if (isTwoByTwo) {
    const teamALevelSet = new Set(teamA.map((p) => LEVEL_VALUE[p.level]));
    const teamBLevelSet = new Set(teamB.map((p) => LEVEL_VALUE[p.level]));
    if (teamALevelSet.size === 2 && teamBLevelSet.size === 2) {
      mixingBonusApplied = ctx.weights.mixingBonus; // full bonus
    }
  }

  // Idle priority: average normalized idle time of all four players
  const quartetPlayers = [...teamA, ...teamB];
  let idleAvgNorm = 0;
  if (ctx.maxIdle > 0) {
    idleAvgNorm =
      quartetPlayers.reduce(
        (sum, p) => sum + (ctx.idleMap[p.id!] / ctx.maxIdle || 0),
        0,
      ) / quartetPlayers.length;
  }

  // Under-played priority: favor quartets whose players have, on average,
  // fewer total matches compared to the most active players.
  let underplayedScore = 0;
  if (ctx.maxMatches > 0) {
    const totalMatches = quartetPlayers.reduce(
      (sum, p) => sum + (ctx.matchesMap[p.id!] ?? 0),
      0,
    );
    const avgMatches = totalMatches / quartetPlayers.length;
    const normAvgMatches = Math.min(avgMatches / ctx.maxMatches, 1);
    underplayedScore = 1 - normAvgMatches; // higher when avgMatches is lower
  }

  // Beginner grouping: if there are enough beginners overall, reward
  // quartets that are composed entirely of beginners so they can play
  // together instead of being mixed with higher levels.
  let beginnerGroupBonus = 0;
  const totalBeginners = ctx.levelCounts["Beginner"] ?? 0;
  if (totalBeginners >= 4) {
    const allBeginners = quartetPlayers.every((p) => p.level === "Beginner");
    if (allBeginners) {
      beginnerGroupBonus = ctx.weights.beginnerGroup;
    }
  }

  const score =
    (pairA.score + pairB.score) / 2 +
    ctx.weights.balance * balanceScore +
    ctx.weights.opponentDiversity * opponentDiversityScore +
    mixingBonusApplied +
    ctx.weights.idlePriority * idleAvgNorm +
    ctx.weights.underplayedPriority * underplayedScore +
    beginnerGroupBonus;

  return {
    score,
    components: {
      pairAScore: pairA.score,
      pairBScore: pairB.score,
      balanceScore,
      opponentDiversityScore,
      ...pairA.components, // include last computed pair components for transparency
      mixingBonusApplied,
      idleAvgNorm,
      underplayedScore,
      beginnerGroupBonus,
    },
  };
}

export const useMatchStore = create<MatchStore>()(
  persist(
    (set, get) => ({
      matches: [],
      pairStats: {},
      matchIndexCounter: 0,
      addMatch: (courtId, teams, shuttleUsed, winnerTeamIndex) =>
        set((state) => {
          const newMatchIndex = state.matchIndexCounter;
          const newMatch: Match = {
            id: uuidv4(),
            courtId,
            teams,
            shuttleUsed,
            completedAt: new Date(),
            winnerTeamIndex,
          };

          // Update pair stats immutably
          const updatedPairStats: Record<string, PairStat> = {
            ...state.pairStats,
          };
          if (teams.length === 2) {
            const team1 = teams[0].players;
            const team2 = teams[1].players;
            // teammate pairs (teams are always size 2 in this app)
            if (team1.length === 2) {
              const key = pairKey(team1[0].id!, team1[1].id!);
              const existing = updatedPairStats[key] || {
                teamCount: 0,
                opposedCount: 0,
              };
              updatedPairStats[key] = {
                ...existing,
                teamCount: existing.teamCount + 1,
                lastTeammateMatchIndex: newMatchIndex,
              };
            }
            if (team2.length === 2) {
              const key = pairKey(team2[0].id!, team2[1].id!);
              const existing = updatedPairStats[key] || {
                teamCount: 0,
                opposedCount: 0,
              };
              updatedPairStats[key] = {
                ...existing,
                teamCount: existing.teamCount + 1,
                lastTeammateMatchIndex: newMatchIndex,
              };
            }
            // opponent pairs (cross product)
            for (const a of team1) {
              for (const b of team2) {
                const key = pairKey(a.id!, b.id!);
                const existing = updatedPairStats[key] || {
                  teamCount: 0,
                  opposedCount: 0,
                };
                updatedPairStats[key] = {
                  ...existing,
                  opposedCount: existing.opposedCount + 1,
                  lastOpposedMatchIndex: newMatchIndex,
                };
              }
            }
          }

          return {
            matches: [...state.matches, newMatch],
            pairStats: updatedPairStats,
            matchIndexCounter: newMatchIndex + 1,
          };
        }),
      resetMatches: () => set({ matches: [] }),
      getTotalShuttleUsed: () => {
        return get().matches.reduce(
          (sum, match) => sum + (match.shuttleUsed ?? 0),
          0,
        );
      },
      generateNextMatch: (players: Player[]): GeneratedMatchResult | null => {
        // Need at least 4 players
        const eligible = players.filter((p) => !!p.id);
        if (eligible.length < 4) return null;

        const currentMatchIndex = get().matchIndexCounter; // for recency
        // compute max level diff for normalization among eligible players
        let minLevel = Infinity;
        let maxLevel = -Infinity;
        eligible.forEach((p) => {
          const v = LEVEL_VALUE[p.level] ?? 0;
          if (v < minLevel) minLevel = v;
          if (v > maxLevel) maxLevel = v;
        });
        const maxLevelDiff = maxLevel - minLevel;

        // Idle map
        const now = Date.now();
        const idleMap: Record<string, number> = {};
        let maxIdle = 0;
        eligible.forEach((p) => {
          let idle = p.lastPlayed
            ? (now - new Date(p.lastPlayed).getTime()) / 60000
            : Number.MAX_SAFE_INTEGER;
          idleMap[p.id!] = idle;
          if (idle !== Number.MAX_SAFE_INTEGER && idle > maxIdle)
            maxIdle = idle;
        });
        // Normalize players with no lastPlayed to maxIdle + 60 buffer
        let usedSentinel = false;
        Object.keys(idleMap).forEach((id) => {
          if (idleMap[id] === Number.MAX_SAFE_INTEGER) {
            usedSentinel = true;
          }
        });
        if (usedSentinel) {
          const replacement = maxIdle + 60;
          Object.keys(idleMap).forEach((id) => {
            if (idleMap[id] === Number.MAX_SAFE_INTEGER)
              idleMap[id] = replacement;
          });
          maxIdle = replacement;
        }
        if (maxIdle === 0) maxIdle = 1; // avoid divide by zero

        // Matches map and max matches for under-played prioritization
        const matchesMap: Record<string, number> = {};
        let maxMatches = 0;
        eligible.forEach((p) => {
          const m = p.matches ?? 0;
          matchesMap[p.id!] = m;
          if (m > maxMatches) maxMatches = m;
        });

        // Level counts across all eligible players
        const levelCounts: Record<string, number> = {};
        eligible.forEach((p) => {
          levelCounts[p.level] = (levelCounts[p.level] || 0) + 1;
        });

        const ctx = {
          pairStats: get().pairStats,
          currentMatchIndex,
          maxLevelDiff,
          weights: DEFAULT_WEIGHTS,
          idleMap,
          maxIdle,
          levelCounts,
          matchesMap,
          maxMatches,
        };

        // Enumerate quartets
        const quartets = combinationsOfFour(eligible);
        let best: {
          score: number;
          teams: Team[];
          components: Record<string, number>;
        } | null = null;

        for (const q of quartets) {
          const [A, B, C, D] = q;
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
          for (const [teamAPlayers, teamBPlayers] of splits) {
            // Basic constraint: avoid exact teammate repetition from immediately last match (hard filter)
            const keyAB = pairKey(teamAPlayers[0].id!, teamAPlayers[1].id!);
            const keyCD = pairKey(teamBPlayers[0].id!, teamBPlayers[1].id!);
            const ps = get().pairStats;
            const lastTeammateIndexAB = ps[keyAB]?.lastTeammateMatchIndex;
            const lastTeammateIndexCD = ps[keyCD]?.lastTeammateMatchIndex;
            if (
              (lastTeammateIndexAB !== undefined &&
                currentMatchIndex - lastTeammateIndexAB === 0) ||
              (lastTeammateIndexCD !== undefined &&
                currentMatchIndex - lastTeammateIndexCD === 0)
            ) {
              continue; // skip immediate repeat
            }
            const evalResult = evaluateMatchSplit(
              teamAPlayers,
              teamBPlayers,
              ctx,
            );
            if (!best || evalResult.score > best.score) {
              best = {
                score: evalResult.score,
                teams: [
                  { name: "Team 1", players: teamAPlayers },
                  { name: "Team 2", players: teamBPlayers },
                ],
                components: evalResult.components,
              };
            }
          }
        }

        if (!best) return null;
        return {
          teams: best.teams,
          meta: {
            score: best.score,
            components: best.components,
            rationale:
              "Highest scoring split balancing level, novelty, balance, and opponent diversity",
          },
        };
      },
      generateMatchSuggestions: (
        players: Player[],
        limit: number = 3,
      ): GeneratedMatchResult[] => {
        const eligible = players.filter((p) => !!p.id);
        if (eligible.length < 4) return [];
        const currentMatchIndex = get().matchIndexCounter;
        let minLevel = Infinity;
        let maxLevel = -Infinity;
        eligible.forEach((p) => {
          const v = LEVEL_VALUE[p.level] ?? 0;
          if (v < minLevel) minLevel = v;
          if (v > maxLevel) maxLevel = v;
        });
        const maxLevelDiff = maxLevel - minLevel;
        const now = Date.now();
        const idleMap: Record<string, number> = {};
        let maxIdle = 0;
        eligible.forEach((p) => {
          let idle = p.lastPlayed
            ? (now - new Date(p.lastPlayed).getTime()) / 60000
            : Number.MAX_SAFE_INTEGER;
          idleMap[p.id!] = idle;
          if (idle !== Number.MAX_SAFE_INTEGER && idle > maxIdle)
            maxIdle = idle;
        });
        let usedSentinel = false;
        Object.keys(idleMap).forEach((id) => {
          if (idleMap[id] === Number.MAX_SAFE_INTEGER) usedSentinel = true;
        });
        if (usedSentinel) {
          const replacement = maxIdle + 60;
          Object.keys(idleMap).forEach((id) => {
            if (idleMap[id] === Number.MAX_SAFE_INTEGER)
              idleMap[id] = replacement;
          });
          maxIdle = replacement;
        }
        if (maxIdle === 0) maxIdle = 1;
        const matchesMap: Record<string, number> = {};
        let maxMatches = 0;
        eligible.forEach((p) => {
          const m = p.matches ?? 0;
          matchesMap[p.id!] = m;
          if (m > maxMatches) maxMatches = m;
        });

        const levelCounts: Record<string, number> = {};
        eligible.forEach((p) => {
          levelCounts[p.level] = (levelCounts[p.level] || 0) + 1;
        });

        const ctx = {
          pairStats: get().pairStats,
          currentMatchIndex,
          maxLevelDiff,
          weights: DEFAULT_WEIGHTS,
          idleMap,
          maxIdle,
          levelCounts,
          matchesMap,
          maxMatches,
        };
        const quartets = combinationsOfFour(eligible);
        const all: {
          score: number;
          teams: Team[];
          components: Record<string, number>;
        }[] = [];
        const ps = get().pairStats;
        for (const q of quartets) {
          const [A, B, C, D] = q;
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
          for (const [teamAPlayers, teamBPlayers] of splits) {
            const keyAB = pairKey(teamAPlayers[0].id!, teamAPlayers[1].id!);
            const keyCD = pairKey(teamBPlayers[0].id!, teamBPlayers[1].id!);
            const lastTeammateIndexAB = ps[keyAB]?.lastTeammateMatchIndex;
            const lastTeammateIndexCD = ps[keyCD]?.lastTeammateMatchIndex;
            if (
              (lastTeammateIndexAB !== undefined &&
                currentMatchIndex - lastTeammateIndexAB === 0) ||
              (lastTeammateIndexCD !== undefined &&
                currentMatchIndex - lastTeammateIndexCD === 0)
            ) {
              continue;
            }
            const evalResult = evaluateMatchSplit(
              teamAPlayers,
              teamBPlayers,
              ctx,
            );
            all.push({
              score: evalResult.score,
              teams: [
                { name: "Team 1", players: teamAPlayers },
                { name: "Team 2", players: teamBPlayers },
              ],
              components: evalResult.components,
            });
          }
        }
        // Deduplicate by normalized signature (sorted team members in each team, teams sorted)
        const seen = new Set<string>();
        const unique: typeof all = [];
        for (const m of all.sort((a, b) => b.score - a.score)) {
          const sigTeams = m.teams
            .map((t) =>
              t.players
                .map((p) => p.id)
                .sort()
                .join("-"),
            )
            .sort()
            .join("|");
          if (!seen.has(sigTeams)) {
            seen.add(sigTeams);
            unique.push(m);
          }
          if (unique.length >= limit) break;
        }
        return unique.map((u) => ({
          teams: u.teams,
          meta: {
            score: u.score,
            components: u.components,
            rationale: "Ranked suggestion",
          },
        }));
      },
      generateDisjointMatchSuggestions: (
        players: Player[],
      ): GeneratedMatchResult[] => {
        const eligible = players.filter((p) => !!p.id);
        const groups = Math.floor(eligible.length / 4);
        if (groups === 0) return [];
        const currentMatchIndex = get().matchIndexCounter;
        let minLevel = Infinity;
        let maxLevel = -Infinity;
        eligible.forEach((p) => {
          const v = LEVEL_VALUE[p.level] ?? 0;
          if (v < minLevel) minLevel = v;
          if (v > maxLevel) maxLevel = v;
        });
        const maxLevelDiff = maxLevel - minLevel;
        const now = Date.now();
        const idleMap: Record<string, number> = {};
        let maxIdle = 0;
        eligible.forEach((p) => {
          let idle = p.lastPlayed
            ? (now - new Date(p.lastPlayed).getTime()) / 60000
            : Number.MAX_SAFE_INTEGER;
          idleMap[p.id!] = idle;
          if (idle !== Number.MAX_SAFE_INTEGER && idle > maxIdle)
            maxIdle = idle;
        });
        let usedSentinel = false;
        Object.keys(idleMap).forEach((id) => {
          if (idleMap[id] === Number.MAX_SAFE_INTEGER) usedSentinel = true;
        });
        if (usedSentinel) {
          const replacement = maxIdle + 60;
          Object.keys(idleMap).forEach((id) => {
            if (idleMap[id] === Number.MAX_SAFE_INTEGER)
              idleMap[id] = replacement;
          });
          maxIdle = replacement;
        }
        if (maxIdle === 0) maxIdle = 1;
        const matchesMap: Record<string, number> = {};
        let maxMatches = 0;
        eligible.forEach((p) => {
          const m = p.matches ?? 0;
          matchesMap[p.id!] = m;
          if (m > maxMatches) maxMatches = m;
        });

        const levelCounts: Record<string, number> = {};
        eligible.forEach((p) => {
          levelCounts[p.level] = (levelCounts[p.level] || 0) + 1;
        });

        const ctx = {
          pairStats: get().pairStats,
          currentMatchIndex,
          maxLevelDiff,
          weights: DEFAULT_WEIGHTS,
          idleMap,
          maxIdle,
          levelCounts,
          matchesMap,
          maxMatches,
        };
        const quartets = combinationsOfFour(eligible);
        // Evaluate each quartet best split
        const candidates: {
          players: Player[];
          teams: Team[];
          score: number;
          components: Record<string, number>;
        }[] = [];
        const ps = get().pairStats;
        for (const q of quartets) {
          const [A, B, C, D] = q;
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
          let bestSplit: {
            score: number;
            teams: Team[];
            components: Record<string, number>;
          } | null = null;
          for (const [teamAPlayers, teamBPlayers] of splits) {
            const keyAB = pairKey(teamAPlayers[0].id!, teamAPlayers[1].id!);
            const keyCD = pairKey(teamBPlayers[0].id!, teamBPlayers[1].id!);
            const lastTeammateIndexAB = ps[keyAB]?.lastTeammateMatchIndex;
            const lastTeammateIndexCD = ps[keyCD]?.lastTeammateMatchIndex;
            if (
              (lastTeammateIndexAB !== undefined &&
                currentMatchIndex - lastTeammateIndexAB === 0) ||
              (lastTeammateIndexCD !== undefined &&
                currentMatchIndex - lastTeammateIndexCD === 0)
            ) {
              continue;
            }
            const evalResult = evaluateMatchSplit(
              teamAPlayers,
              teamBPlayers,
              ctx,
            );
            if (!bestSplit || evalResult.score > bestSplit.score) {
              bestSplit = {
                score: evalResult.score,
                teams: [
                  { name: "Team 1", players: teamAPlayers },
                  { name: "Team 2", players: teamBPlayers },
                ],
                components: evalResult.components,
              };
            }
          }
          if (bestSplit) {
            candidates.push({
              players: q,
              teams: bestSplit.teams,
              score: bestSplit.score,
              components: bestSplit.components,
            });
          }
        }
        // Greedy-but-randomized selection of disjoint highest scoring matches.
        // We always consider the best candidates first, but pick randomly
        // from the top slice on each iteration so that repeated calls can
        // yield different, yet still high-quality, suggestions.
        candidates.sort((a, b) => b.score - a.score);
        const used = new Set<string>();
        const results: GeneratedMatchResult[] = [];
        const TOP_SLICE = 6; // how many top candidates to sample from per group

        while (results.length < groups) {
          const available = candidates.filter(
            (c) => !c.players.some((p) => used.has(p.id!)),
          );
          if (!available.length) break;

          const slice = available.slice(
            0,
            Math.min(TOP_SLICE, available.length),
          );
          const chosen = slice[Math.floor(Math.random() * slice.length)];

          chosen.players.forEach((p) => used.add(p.id!));
          results.push({
            teams: chosen.teams,
            meta: {
              score: chosen.score,
              components: chosen.components,
              rationale: "Disjoint suggestion",
            },
          });
        }
        return results;
      },
      generateStructuredSuggestions: (
        players: Player[],
      ): GeneratedMatchResult[] => {
        return generateStructuredSuggestions(players, get().pairStats);
      },
    }),
    {
      name: "match-store",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
