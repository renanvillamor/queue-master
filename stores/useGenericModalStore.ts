import { create } from "zustand";

type State = {
  selectModalVisible: boolean;
  textInputModalVisible: boolean;
};

type Action = {
  toggleSelectModal: (show: boolean) => void;
  toggleTextInputModal: (show: boolean) => void;
};

const useGenericModalStore = create<State & Action>((set, get) => ({
  selectModalVisible: false,
  toggleSelectModal: (show: boolean) => set({ selectModalVisible: show }),
  textInputModalVisible: false,
  toggleTextInputModal: (show: boolean) => set({ textInputModalVisible: show }),
}));

export default useGenericModalStore;
