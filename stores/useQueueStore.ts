import { DEFAULT_TEAM } from "@/app.constants";
import { Player } from "@/models/Player";
import { Queue } from "@/models/Queue";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type State = {
  queues: Queue[];
};

type Action = {
  addQueue: (queue: Queue) => void;
  addPlayerToQueue: (queueId: string, player: Player) => void;
  updateQueue: (queue: Queue) => void;
  resetQueue: (queueId: string) => void;
  resetAllQueues: () => void;
  removeQueue: (queueId: string) => void;
  removePlayerFromQueue: (queueId: string, playerId: string) => void;
  movePlayerToTeam: (
    queueId: string,
    player: any,
    targetTeamName: string
  ) => void;
  swapPlayersBetweenTeams: (
    queueId: string,
    playerIdA: string,
    playerIdB: string
  ) => void;
};

const useQueueStore = create<State & Action>()(
  persist(
    (set, get) => ({
      queues: [],
      addQueue: (queue: Queue) => {
        set((state) => ({
          queues: [
            ...state.queues,
            {
              ...queue,
              id: uuidv4(),
              name: queue.name ?? "Queue " + (state.queues.length + 1),
              teams: queue.teams ?? DEFAULT_TEAM,
              isActive: true,
              autoStart: true,
            },
          ],
        }));
      },
      updateQueue: (queue: Queue) => {
        set(
          produce((state: State) => {
            const index = state.queues.findIndex((x) => x.id === queue.id);
            if (index !== -1) {
              state.queues[index] = { ...state.queues[index], ...queue };
            }
          })
        );
      },
      addPlayerToQueue: (queueId: string, player: Player) => {
        set(
          produce((state: State) => {
            const queue = state.queues.find((x) => x.id == queueId);

            if (queue && queue.teams) {
              const isTeam1Full = queue.teams[0].players.length > 1;
              const teamIndex = isTeam1Full ? 1 : 0;

              queue.teams[teamIndex].players.push(player);
            }
          })
        );
      },

      resetQueue: (queueId: string) => {
        set(
          produce((state: State) => {
            const index = state.queues.findIndex((x) => x.id == queueId);
            if (index !== -1) {
              state.queues[index] = {
                ...state.queues[index],
                teams: DEFAULT_TEAM,
              };
            }
          })
        );
      },
      removeQueue: (queueId: string) => {
        set(
          produce((state: State) => {
            const queue = state.queues.find((x) => x.id === queueId);
            if (queue) {
              queue.isActive = false;
            }
          })
        );
      },
      removePlayerFromQueue: (queueId: string, playerId: string) => {
        set(
          produce((state: State) => {
            const queue = state.queues.find((x) => x.id === queueId);
            if (queue && queue.teams) {
              queue.teams.forEach((team) => {
                team.players = team.players.filter(
                  (player) => player.id !== playerId
                );
              });
            }
          })
        );
      },
      resetAllQueues: () => {
        set((state) => ({ queues: [] }));
      },
      movePlayerToTeam: (
        queueId: string,
        player: any,
        targetTeamName: string
      ) => {
        set(
          produce((state: State) => {
            const queue = state.queues.find((q) => q.id === queueId);
            if (!queue || !queue.teams) return;
            // Remove player from all teams
            queue.teams.forEach((team) => {
              team.players = team.players.filter((p) => p.id !== player.id);
            });
            // Add player to target team
            const targetTeam = queue.teams.find(
              (t) => t.name === targetTeamName
            );
            if (targetTeam) {
              targetTeam.players.push(player);
            }
          })
        );
      },
      swapPlayersBetweenTeams: (
        queueId: string,
        playerIdA: string,
        playerIdB: string
      ) => {
        set(
          produce((state: State) => {
            const queue = state.queues.find((x) => x.id === queueId);
            if (!queue || !queue.teams) return;
            // Find teams and players
            const teamA = queue.teams.find((team) =>
              team.players.some((p) => p.id === playerIdA)
            );
            const teamB = queue.teams.find((team) =>
              team.players.some((p) => p.id === playerIdB)
            );
            if (!teamA || !teamB) return;
            const playerA = teamA.players.find((p) => p.id === playerIdA);
            const playerB = teamB.players.find((p) => p.id === playerIdB);
            if (!playerA || !playerB) return;
            // Remove players from their teams
            teamA.players = teamA.players.filter((p) => p.id !== playerIdA);
            teamB.players = teamB.players.filter((p) => p.id !== playerIdB);
            // Add to opposite teams
            teamA.players.push(playerB);
            teamB.players.push(playerA);
          })
        );
      },
    }),
    {
      name: "queue-store",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export default useQueueStore;
