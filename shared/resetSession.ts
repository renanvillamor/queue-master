import useCourtStore from "@/stores/useCourtStore";
import { useMatchStore } from "@/stores/useMatchStore";
import usePlayerStore from "@/stores/usePlayerStore";
import useQueueStore from "@/stores/useQueueStore";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Keys used by persisted Zustand stores
const PERSIST_KEYS = [
  "player-store",
  "queue-store",
  "court-store",
  "match-store",
];

/**
 * Clears all persisted store data AND resets in-memory Zustand state.
 */
export async function resetSession() {
  // 1. Clear persisted storage
  await Promise.all(PERSIST_KEYS.map((k) => AsyncStorage.removeItem(k)));

  // 2. Reset in-memory state via store actions
  useCourtStore.getState().resetAllCourts();
  useQueueStore.getState().resetAllQueues();
  usePlayerStore.getState().resetAllPlayers();
  useMatchStore.getState().resetMatches();
}

export default resetSession;
