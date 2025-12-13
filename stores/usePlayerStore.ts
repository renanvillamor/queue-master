import { DEFAULT_PLAYER_STATUS, PlayerStatus } from "@/app.constants";
import { Player } from "@/models/Player";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type State = {
  players: Player[];
  showAddModal: boolean;
  autoQueue: boolean;
};

type Action = {
  addPlayer: (player: Partial<Player>) => void;
  updatePlayer: (player: Player) => void;
  removePlayer: (player: Player) => void;
  toggleAddModal: (show: boolean) => void;
  resetAllPlayers: () => void;
  setAutoQueue: (autoQueue: boolean) => void;
  // loadPlayers: (forceRemote?: boolean) => Promise<void>;
  setPlayerActive: (playerId: string, active: boolean) => void;
  activePlayers: () => Player[];
};

const usePlayerStore = create<State & Action>()(
  persist(
    (set, get) => ({
      players: [],
      showAddModal: false,
      autoQueue: false,
      addPlayer: (player: Partial<Player>) => {
        const newPlayer: Player = {
          id: uuidv4(),
          name: player.name ?? "",
          level: player.level ?? (0 as unknown as Player["level"]),
          status: player.status ?? (DEFAULT_PLAYER_STATUS as PlayerStatus),
          matches: player.matches ?? 0,
          isActive: player.isActive,
          wins: player.wins ?? 0,
          lastPlayed: player.lastPlayed,
          nonPaying: player.nonPaying,
          idle: player.idle,
        };

        set((state) => ({ players: [...state.players, newPlayer] }));
      },
      updatePlayer: (player: Player) => {
        set(
          produce((state: State) => {
            const index = state.players.findIndex((x) => x.id == player?.id);

            state.players[index] = { ...player };
          })
        );
      },
      removePlayer: (player: Player) => {
        set((state) => ({
          players: state.players.filter((x) => x.id != player.id),
        }));
      },
      resetAllPlayers: () => {
        set((state) => ({ players: [] }));
      },
      toggleAddModal: (show: boolean) => set({ showAddModal: show }),
      setAutoQueue: (autoQueue: boolean) => set({ autoQueue }),
      // loadPlayers: async (forceRemote = false) => {
      //   try {
      //     const players = await fetchPlayers(forceRemote);
      //     // Ensure every player has a stable id (migration for older persisted data)
      //     const normalized = players.map((p) => ({
      //       ...p,
      //       id: p.id ?? uuidv4(),
      //     }));

      //     set(() => ({ players: normalized }));
      //   } catch (err) {
      //     // handle logging if needed
      //     // eslint-disable-next-line no-console
      //     console.warn("loadPlayers error", err);
      //   }
      // },
      setPlayerActive: (playerId: string, active: boolean) => {
        set(
          produce((state: State) => {
            const idx = state.players.findIndex((p) => p.id === playerId);
            if (idx >= 0) state.players[idx].isActive = active;
          })
        );
      },
      activePlayers: () => {
        const s = get() as State & Action;
        return s.players.filter((p) => !!p.isActive);
      },
    }),
    {
      name: "player-store",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export default usePlayerStore;

/**
 * Explicit initialization helper — call this from your app root (e.g. inside a top-level useEffect)
 * to populate the store from Supabase/AsyncStorage. This keeps the store side-effect free on import
 * and makes testing easier.
 */
export const initPlayerStore = async (): Promise<void> => {
  try {
    // await usePlayerStore.getState().loadPlayers();
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn("Failed to initialize player store", e);
  }
};
