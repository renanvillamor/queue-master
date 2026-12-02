/**
 * Tests for generateStructuredSuggestions
 *
 * Scenarios covered:
 * 1.  Fewer than 4 players → no suggestions
 * 2.  Exactly 4 same-level players → 1 same-level suggestion
 * 3.  8 same-level players → 2 same-level suggestions (no player reused)
 * 4.  2 Beginners + 2 Intermediates → 1 balanced mixed suggestion, each team 1B+1I
 * 5.  2 Intermediates + 2 Advanced → 1 balanced mixed suggestion
 * 6.  2 Advanced + 2 Pro → 1 balanced mixed suggestion
 * 7.  2 Beginners + 2 Advanced (gap = 2) → 0 suggestions (forbidden)
 * 8.  2 Beginners + 2 Pro (gap = 3) → 0 suggestions (forbidden)
 * 9.  1 Beginner + 2 Intermediate + 1 Advanced (span = 2) → 0 suggestions
 * 10. 4 Beginners + 4 Intermediates → 2 suggestions: 1 B-only + 1 I-only (same-level first)
 * 11. >15 min players are scheduled before <15 min players
 * 12. Never-played players (lastPlayed = undefined) are highest priority
 * 13. Priority players fill the same-level quartet first
 * 14. Mixed priority: 2 priority + 2 non-priority, same level → all 4 in 1 suggestion
 * 15. 3 Beginners + 5 Intermediates → 1 I-only quartet; remaining 3B+1I cannot form a valid quartet
 * 16. 4 Beginners + 2 Intermediates + 2 Advanced → 1 B-only + 1 I+A mixed suggestion
 * 17. No players → no suggestions
 * 18. Team composition in same-level match: both teams contain same-level players
 * 19. Team composition in mixed match: each team has exactly 1 from each level
 * 20. isCompatibleLevel helper: correct boundary behaviour
 * 21. Anti-repeat: previously paired players are placed on opposite teams when possible
 * 22. Anti-repeat: picks the split with fewest total past teammate pairs
 * 23. Anti-repeat: falls back gracefully when all possible pairings have history
 * 24. Anti-repeat: works for adjacent-level balanced splits
 * 25. Anti-repeat: priority still wins over pairing novelty
 */

/// <reference types="jest" />

import { Player } from "@/models/Player";
import {
  generateStructuredSuggestions,
  isCompatibleLevel,
  minutesSinceLastPlayed,
  PairStatRecord,
  SUGGESTION_PRIORITY_THRESHOLD_MINUTES,
} from "@/shared/matchSuggestions";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
let idCounter = 0;
function makePlayer(
  level: Player["level"],
  minutesAgo?: number, // undefined = never played
): Player {
  idCounter++;
  const lastPlayed =
    minutesAgo === undefined
      ? undefined
      : new Date(Date.now() - minutesAgo * 60 * 1000);
  return {
    id: `p${idCounter}`,
    name: `Player${idCounter}`,
    level,
    status: "Waiting",
    isActive: true,
    matches: 0,
    lastPlayed,
  };
}

function playerIds(players: Player[]): string[] {
  return players.map((p) => p.id).sort();
}

function allPlayerIds(
  suggestion: ReturnType<typeof generateStructuredSuggestions>[0],
): string[] {
  return suggestion.teams
    .flatMap((t) => t.players)
    .map((p) => p.id)
    .sort();
}

// ---------------------------------------------------------------------------
// Reset counter before each test for predictable ids
// ---------------------------------------------------------------------------
beforeEach(() => {
  idCounter = 0;
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("generateStructuredSuggestions", () => {
  // 1
  test("returns no suggestions when fewer than 4 players", () => {
    const players = [
      makePlayer("Beginner"),
      makePlayer("Beginner"),
      makePlayer("Beginner"),
    ];
    expect(generateStructuredSuggestions(players)).toHaveLength(0);
  });

  // 17
  test("returns no suggestions for empty player list", () => {
    expect(generateStructuredSuggestions([])).toHaveLength(0);
  });

  // 2
  test("produces 1 same-level suggestion for exactly 4 Intermediates", () => {
    const players = [
      makePlayer("Intermediate"),
      makePlayer("Intermediate"),
      makePlayer("Intermediate"),
      makePlayer("Intermediate"),
    ];
    const suggestions = generateStructuredSuggestions(players);
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0].meta.rationale).toMatch(/same-level/);
  });

  // 18
  test("same-level match has both teams composed of same-level players", () => {
    const players = [
      makePlayer("Advanced"),
      makePlayer("Advanced"),
      makePlayer("Advanced"),
      makePlayer("Advanced"),
    ];
    const [suggestion] = generateStructuredSuggestions(players);
    for (const team of suggestion.teams) {
      for (const p of team.players) {
        expect(p.level).toBe("Advanced");
      }
    }
  });

  // 3
  test("produces 2 disjoint same-level suggestions for 8 same-level players", () => {
    const players = Array.from({ length: 8 }, () => makePlayer("Pro"));
    const suggestions = generateStructuredSuggestions(players);
    expect(suggestions).toHaveLength(2);
    // All 8 players should be used exactly once
    const allIds = suggestions.flatMap(allPlayerIds);
    expect(allIds).toHaveLength(8);
    expect(new Set(allIds).size).toBe(8);
  });

  // 4
  test("produces 1 balanced mixed suggestion for 2 Beginners + 2 Intermediates", () => {
    const beginners = [makePlayer("Beginner"), makePlayer("Beginner")];
    const intermediates = [
      makePlayer("Intermediate"),
      makePlayer("Intermediate"),
    ];
    const players = [...beginners, ...intermediates];
    const suggestions = generateStructuredSuggestions(players);
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0].meta.rationale).toMatch(/mixed/);
  });

  // 19
  test("balanced mixed suggestion has each team with 1 Beginner + 1 Intermediate", () => {
    const beginners = [makePlayer("Beginner"), makePlayer("Beginner")];
    const intermediates = [
      makePlayer("Intermediate"),
      makePlayer("Intermediate"),
    ];
    const [suggestion] = generateStructuredSuggestions([
      ...beginners,
      ...intermediates,
    ]);
    for (const team of suggestion.teams) {
      const levels = team.players.map((p) => p.level);
      expect(levels).toContain("Beginner");
      expect(levels).toContain("Intermediate");
    }
  });

  // 5
  test("produces 1 balanced mixed suggestion for 2 Intermediates + 2 Advanced", () => {
    const players = [
      makePlayer("Intermediate"),
      makePlayer("Intermediate"),
      makePlayer("Advanced"),
      makePlayer("Advanced"),
    ];
    const suggestions = generateStructuredSuggestions(players);
    expect(suggestions).toHaveLength(1);
    const [s] = suggestions;
    for (const team of s.teams) {
      const levels = team.players.map((p) => p.level);
      expect(levels).toContain("Intermediate");
      expect(levels).toContain("Advanced");
    }
  });

  // 6
  test("produces 1 balanced mixed suggestion for 2 Advanced + 2 Pro", () => {
    const players = [
      makePlayer("Advanced"),
      makePlayer("Advanced"),
      makePlayer("Pro"),
      makePlayer("Pro"),
    ];
    const suggestions = generateStructuredSuggestions(players);
    expect(suggestions).toHaveLength(1);
  });

  // 7
  test("returns 0 suggestions for 2 Beginners + 2 Advanced (gap = 2, forbidden)", () => {
    const players = [
      makePlayer("Beginner"),
      makePlayer("Beginner"),
      makePlayer("Advanced"),
      makePlayer("Advanced"),
    ];
    expect(generateStructuredSuggestions(players)).toHaveLength(0);
  });

  // 8
  test("returns 0 suggestions for 2 Beginners + 2 Pro (gap = 3, forbidden)", () => {
    const players = [
      makePlayer("Beginner"),
      makePlayer("Beginner"),
      makePlayer("Pro"),
      makePlayer("Pro"),
    ];
    expect(generateStructuredSuggestions(players)).toHaveLength(0);
  });

  // 9
  test("returns 0 suggestions for 1B+2I+1A quartet (total span = 2, forbidden)", () => {
    const players = [
      makePlayer("Beginner"),
      makePlayer("Intermediate"),
      makePlayer("Intermediate"),
      makePlayer("Advanced"),
    ];
    expect(generateStructuredSuggestions(players)).toHaveLength(0);
  });

  // 10
  test("4 Beginners + 4 Intermediates → 2 same-level suggestions (B-only and I-only)", () => {
    const beginners = Array.from({ length: 4 }, () => makePlayer("Beginner"));
    const intermediates = Array.from({ length: 4 }, () =>
      makePlayer("Intermediate"),
    );
    const suggestions = generateStructuredSuggestions([
      ...beginners,
      ...intermediates,
    ]);
    expect(suggestions).toHaveLength(2);
    const rationales = suggestions.map((s) => s.meta.rationale ?? "");
    expect(rationales.some((r) => r.includes("same-level:Beginner"))).toBe(
      true,
    );
    expect(rationales.some((r) => r.includes("same-level:Intermediate"))).toBe(
      true,
    );
  });

  // 11
  test("players idle > 15 min are scheduled before players idle < 15 min", () => {
    // 4 same-level players: 2 waited 20 min, 2 waited 5 min
    const longWait = [makePlayer("Beginner", 20), makePlayer("Beginner", 25)];
    const shortWait = [makePlayer("Beginner", 3), makePlayer("Beginner", 5)];
    const players = [...shortWait, ...longWait]; // intentionally shuffled input order
    const suggestions = generateStructuredSuggestions(players);
    expect(suggestions).toHaveLength(1);
    const usedIds = new Set(allPlayerIds(suggestions[0]));
    // The two long-wait players must be in the suggestion
    for (const p of longWait) {
      expect(usedIds.has(p.id)).toBe(true);
    }
  });

  // 12
  test("never-played players (lastPlayed = undefined) are highest priority", () => {
    const neverPlayed = [
      makePlayer("Intermediate"),
      makePlayer("Intermediate"),
    ];
    const recentlyPlayed = [
      makePlayer("Intermediate", 2),
      makePlayer("Intermediate", 3),
    ];
    const longAgo = [
      makePlayer("Intermediate", 30),
      makePlayer("Intermediate", 40),
    ];
    // 6 players total; only 4 can be in a suggestion
    const players = [...recentlyPlayed, ...neverPlayed, ...longAgo];
    const suggestions = generateStructuredSuggestions(players);
    // Should produce at least 1 suggestion
    expect(suggestions.length).toBeGreaterThanOrEqual(1);
    const firstSuggestionIds = new Set(allPlayerIds(suggestions[0]));
    // never-played players must appear in the first suggestion
    for (const p of neverPlayed) {
      expect(firstSuggestionIds.has(p.id)).toBe(true);
    }
    // long-ago players should be in the first suggestion too
    for (const p of longAgo) {
      expect(firstSuggestionIds.has(p.id)).toBe(true);
    }
    // recently-played players should NOT be in the first suggestion
    for (const p of recentlyPlayed) {
      expect(firstSuggestionIds.has(p.id)).toBe(false);
    }
  });

  // 13
  test("priority players fill same-level quartet before non-priority players", () => {
    // 6 Intermediates: 4 waited > 15 min, 2 waited < 15 min
    const priority = Array.from({ length: 4 }, () =>
      makePlayer("Intermediate", 20),
    );
    const nonPriority = Array.from({ length: 2 }, () =>
      makePlayer("Intermediate", 5),
    );
    const players = [...nonPriority, ...priority]; // shuffled input
    const suggestions = generateStructuredSuggestions(players);
    expect(suggestions).toHaveLength(1); // only 4 priority can form a quartet
    const usedIds = new Set(allPlayerIds(suggestions[0]));
    for (const p of priority) {
      expect(usedIds.has(p.id)).toBe(true);
    }
    for (const p of nonPriority) {
      expect(usedIds.has(p.id)).toBe(false);
    }
  });

  // 14
  test("all 4 players appear in suggestion even when split between priority tiers (same level)", () => {
    const players = [
      makePlayer("Pro", 20), // priority
      makePlayer("Pro", 18), // priority
      makePlayer("Pro", 5), // non-priority
      makePlayer("Pro", 3), // non-priority
    ];
    const suggestions = generateStructuredSuggestions(players);
    expect(suggestions).toHaveLength(1);
    expect(allPlayerIds(suggestions[0])).toHaveLength(4);
  });

  // 15
  test("3 Beginners + 5 Intermediates → 1 I-only quartet; remaining 3B+1I cannot form a valid quartet", () => {
    const beginners = Array.from({ length: 3 }, () => makePlayer("Beginner"));
    const intermediates = Array.from({ length: 5 }, () =>
      makePlayer("Intermediate"),
    );
    const suggestions = generateStructuredSuggestions([
      ...beginners,
      ...intermediates,
    ]);
    // Same-level: 4 Intermediates form 1 quartet; 1I + 3B remain
    // Adjacent B+I: need 2B + 2I but only 1I left → no further quartets
    expect(suggestions).toHaveLength(1);
    const rationale = suggestions[0].meta.rationale ?? "";
    expect(rationale).toContain("same-level:Intermediate");
  });

  // 16
  test("4 Beginners + 2 Intermediates + 2 Advanced → 1 B-only quartet + 1 I+A mixed quartet", () => {
    const beginners = Array.from({ length: 4 }, () => makePlayer("Beginner"));
    const intermediates = Array.from({ length: 2 }, () =>
      makePlayer("Intermediate"),
    );
    const advanced = Array.from({ length: 2 }, () => makePlayer("Advanced"));
    const suggestions = generateStructuredSuggestions([
      ...beginners,
      ...intermediates,
      ...advanced,
    ]);
    expect(suggestions).toHaveLength(2);
    const rationales = suggestions.map((s) => s.meta.rationale ?? "");
    expect(rationales.some((r) => r.includes("same-level:Beginner"))).toBe(
      true,
    );
    expect(
      rationales.some((r) => r.includes("mixed:Intermediate+Advanced")),
    ).toBe(true);
    // No player appears twice
    const allIds = suggestions.flatMap(allPlayerIds);
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  // 20
  describe("isCompatibleLevel", () => {
    test("same level → compatible", () => {
      const a = makePlayer("Beginner");
      const b = makePlayer("Beginner");
      expect(isCompatibleLevel(a, b)).toBe(true);
    });

    test("adjacent levels → compatible", () => {
      expect(
        isCompatibleLevel(makePlayer("Beginner"), makePlayer("Intermediate")),
      ).toBe(true);
      expect(
        isCompatibleLevel(makePlayer("Intermediate"), makePlayer("Advanced")),
      ).toBe(true);
      expect(isCompatibleLevel(makePlayer("Advanced"), makePlayer("Pro"))).toBe(
        true,
      );
    });

    test("gap of 2 → incompatible", () => {
      expect(
        isCompatibleLevel(makePlayer("Beginner"), makePlayer("Advanced")),
      ).toBe(false);
      expect(
        isCompatibleLevel(makePlayer("Intermediate"), makePlayer("Pro")),
      ).toBe(false);
    });

    test("gap of 3 → incompatible", () => {
      expect(isCompatibleLevel(makePlayer("Beginner"), makePlayer("Pro"))).toBe(
        false,
      );
    });
  });

  describe("minutesSinceLastPlayed", () => {
    test("returns Infinity for never-played player", () => {
      const p = makePlayer("Beginner");
      expect(minutesSinceLastPlayed(p)).toBe(Infinity);
    });

    test("returns approximate minutes for a player who played recently", () => {
      const p = makePlayer("Beginner", 30);
      const result = minutesSinceLastPlayed(p);
      expect(result).toBeGreaterThan(29);
      expect(result).toBeLessThan(31);
    });

    test("SUGGESTION_PRIORITY_THRESHOLD_MINUTES is 15", () => {
      expect(SUGGESTION_PRIORITY_THRESHOLD_MINUTES).toBe(15);
    });
  });

  // ---------------------------------------------------------------------------
  // Anti-repeat pairing (21–25)
  // ---------------------------------------------------------------------------
  describe("anti-repeat pairing", () => {
    /** Build a minimal pairStats map from [playerA, playerB, teamCount] triples. */
    function makePairStats(
      pairs: [Player, Player, number][],
    ): Record<string, PairStatRecord> {
      const stats: Record<string, PairStatRecord> = {};
      for (const [a, b, count] of pairs) {
        const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
        stats[key] = { teamCount: count };
      }
      return stats;
    }

    // 21
    test("places previously paired players on opposite teams when an alternative split exists", () => {
      const A = makePlayer("Intermediate");
      const B = makePlayer("Intermediate");
      const C = makePlayer("Intermediate");
      const D = makePlayer("Intermediate");
      // A and B have been paired many times
      const pairStats = makePairStats([[A, B, 5]]);
      const suggestions = generateStructuredSuggestions(
        [A, B, C, D],
        pairStats,
      );
      expect(suggestions).toHaveLength(1);
      // A and B must NOT be on the same team
      for (const team of suggestions[0].teams) {
        const ids = team.players.map((p) => p.id);
        expect(ids.includes(A.id) && ids.includes(B.id)).toBe(false);
      }
    });

    // 22
    test("picks the split with fewest total past teammate pairs", () => {
      // Only one quartet possible (4 players). Score of each split:
      //   [A,B] vs [C,D]  → A&B = 2  → total 2  (worst)
      //   [A,D] vs [B,C]  → B&C = 1  → total 1  (middle)
      //   [A,C] vs [B,D]  → none     → total 0  (best)
      const A = makePlayer("Advanced");
      const B = makePlayer("Advanced");
      const C = makePlayer("Advanced");
      const D = makePlayer("Advanced");
      const pairStats = makePairStats([
        [A, B, 2],
        [B, C, 1],
      ]);
      const [s] = generateStructuredSuggestions([A, B, C, D], pairStats);
      // A should be paired with C (the only split with 0 past pairings)
      const teamOfA = s.teams.find((t) =>
        t.players.some((p) => p.id === A.id),
      )!;
      expect(teamOfA.players.some((p) => p.id === C.id)).toBe(true);
    });

    // 23
    test("still produces a suggestion when all possible pairings have history (no better option)", () => {
      const [A, B, C, D] = [
        makePlayer("Pro"),
        makePlayer("Pro"),
        makePlayer("Pro"),
        makePlayer("Pro"),
      ];
      // Every possible team pair has been played many times
      const pairStats = makePairStats([
        [A, B, 5],
        [A, C, 5],
        [A, D, 5],
        [B, C, 5],
        [B, D, 5],
        [C, D, 5],
      ]);
      const suggestions = generateStructuredSuggestions(
        [A, B, C, D],
        pairStats,
      );
      // Should still return a result (fallback accepted)
      expect(suggestions).toHaveLength(1);
    });

    // 24
    test("chooses the better adjacent-level split to avoid past teammates", () => {
      const B1 = makePlayer("Beginner");
      const B2 = makePlayer("Beginner");
      const I1 = makePlayer("Intermediate");
      const I2 = makePlayer("Intermediate");
      // B1 and I1 have been paired together many times
      const pairStats = makePairStats([[B1, I1, 5]]);
      const [s] = generateStructuredSuggestions([B1, B2, I1, I2], pairStats);
      // B1 and I1 must NOT be on the same team
      for (const team of s.teams) {
        const ids = team.players.map((p) => p.id);
        expect(ids.includes(B1.id) && ids.includes(I1.id)).toBe(false);
      }
    });

    // 25
    test("priority still outweighs pairing novelty — priority quartet is chosen even if it has some past pairings", () => {
      // 6 Intermediates: p1–p4 are priority (waited 30 min), p5–p6 are non-priority (2 min).
      // p1 & p2 have been paired before, but they're still priority.
      // The algorithm must choose from the priority group (p1–p4) for the first quartet.
      const [p1, p2, p3, p4] = Array.from({ length: 4 }, () =>
        makePlayer("Intermediate", 30),
      );
      const [p5, p6] = Array.from({ length: 2 }, () =>
        makePlayer("Intermediate", 2),
      );
      const pairStats = makePairStats([[p1, p2, 3]]);
      const suggestions = generateStructuredSuggestions(
        [p5, p6, p1, p2, p3, p4], // shuffled input
        pairStats,
      );
      expect(suggestions).toHaveLength(1);
      const usedIds = new Set(allPlayerIds(suggestions[0]));
      // All 4 priority players must be used
      for (const p of [p1, p2, p3, p4]) {
        expect(usedIds.has(p.id)).toBe(true);
      }
      // Non-priority players must NOT be included
      for (const p of [p5, p6]) {
        expect(usedIds.has(p.id)).toBe(false);
      }
      // p1 and p2 should be on opposite teams (anti-repeat within the priority quartet)
      for (const team of suggestions[0].teams) {
        const ids = team.players.map((pr) => pr.id);
        expect(ids.includes(p1.id) && ids.includes(p2.id)).toBe(false);
      }
    });
  });
});
