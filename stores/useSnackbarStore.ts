import { create } from "zustand";

type MessageType = "success" | "error" | "warning" | "info";

type State = {
  snackbarVisible: boolean;
  message?: string;
  type?: MessageType;
};

type Action = {
  showSnackbar: (message: string, type: MessageType) => void;
  hideSnackbar: () => void;
};

const useSnackbarStore = create<State & Action>((set, get) => ({
  snackbarVisible: false,
  showSnackbar: (message: string, type: MessageType) =>
    set({ snackbarVisible: true, message, type }),
  hideSnackbar: () => set({ snackbarVisible: false }),
}));

export default useSnackbarStore;
