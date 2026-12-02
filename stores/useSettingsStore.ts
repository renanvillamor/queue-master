import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface SettingsStore {
  columnsPerRow: number;
  setColumnsPerRow: (columns: number) => void;
}

const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      columnsPerRow: 3,
      setColumnsPerRow: (columns) => set({ columnsPerRow: columns }),
    }),
    {
      name: "settings-store",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

export default useSettingsStore;
