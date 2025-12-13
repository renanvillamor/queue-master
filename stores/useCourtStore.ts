import { DEFAULT_TEAM } from "@/app.constants";
import { Court } from "@/models/Court";
import { Queue } from "@/models/Queue";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type State = {
  courts: Court[];
};

type Action = {
  addCourt: (court: Court) => void;
  addQueueToCourt: (courtId: string, queue: Queue) => void;
  resetCourt: (courtId: string) => void;
  resetAllCourts: () => void;
  updateCourtTime: (courtId: string, timeStart: Date, timeEnd: Date) => void;
  incrementShuttleUsed: (courtId: string) => void;
  removeCourt: (courtId: string) => void;
};

const useCourtStore = create<State & Action>()(
  persist(
    (set, get) => ({
      courts: [],
      addCourt: (court: Court) => {
        set((state) => ({
          courts: [
            ...state.courts,
            { ...court, id: uuidv4(), shuttleUsed: 0, teams: DEFAULT_TEAM },
          ],
        }));
      },
      addQueueToCourt: (courtId: string, queue: Queue) => {
        set(
          produce((state: State) => {
            const court = state.courts.find((x) => x.id == courtId);

            if (court) {
              court.teams = queue.teams;
              court.queueId = queue.id;
              court.shuttleUsed = 1;
            }
          })
        );
      },
      resetCourt: (courtId: string) => {
        set(
          produce((state: State) => {
            const index = state.courts.findIndex((x) => x.id == courtId);
            if (index !== -1) {
              state.courts[index] = {
                ...state.courts[index],
                teams: DEFAULT_TEAM,
                shuttleUsed: 0,
              };
            }
          })
        );
      },
      resetAllCourts: () => {
        set((state) => ({ courts: [] }));
      },
      updateCourtTime: (courtId: string, timeStart: Date, timeEnd: Date) =>
        set((state) => ({
          courts: state.courts.map((court) =>
            court.id === courtId ? { ...court, timeStart, timeEnd } : court
          ),
        })),
      incrementShuttleUsed: (courtId: string) =>
        set((state) => ({
          courts: state.courts.map((court) =>
            court.id === courtId
              ? { ...court, shuttleUsed: (court.shuttleUsed || 0) + 1 }
              : court
          ),
        })),

      removeCourt: (courtId: string) => {
        set(
          produce((state: State) => {
            state.courts = state.courts.filter((court) => court.id !== courtId);
          })
        );
      },
    }),
    {
      name: "court-store",
      storage: createJSONStorage(() => AsyncStorage),
      // (optional) partialize or version migrations can go here
    }
  )
);

export default useCourtStore;
