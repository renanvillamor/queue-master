import { Player } from "@/models/Player";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type State = {
  name: string;
  players: Player[];
};

type Action = {
  setTeamName: (name: string) => void;
  addPlayerToTeam: (player: Omit<Player, "id">) => void;
  removePlayerFromTeam: (player: Player) => void;
  activatePlayer: (playerId: string) => void;
  deactivatePlayer: (playerId: string) => void;
};

const useTeamStore = create<State & Action>()(
  persist(
    (set) => ({
      name: "Team 1",
      players: [],
      setTeamName: (name: string) => set({ name }),
      addPlayerToTeam: (playerData: Omit<Player, "id">) => {
        set(
          produce((state: State) => {
            const newPlayer: Player = {
              id: uuidv4(),
              ...playerData,
            };
            const exists = state.players.find((p) => p.name === newPlayer.name);
            if (!exists) state.players.push(newPlayer);
          })
        );
      },
      removePlayerFromTeam: (player: Player) => {
        set(
          produce((state: State) => {
            state.players = state.players.filter((p) => p.id !== player.id);
          })
        );
      },
      activatePlayer: (playerId: string) => {
        set((state) => ({
          ...state,
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, isActive: true } : p
          ),
        }));
      },
      deactivatePlayer: (playerId: string) => {
        set((state) => ({
          ...state,
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, isActive: false } : p
          ),
        }));
      },
    }),
    {
      name: "team-store",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export default useTeamStore;
