import { OptionItem } from "@/models/OptionItem";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import { StyleSheet } from "react-native";
import { List } from "react-native-paper";

interface BottomSheetActionProps {
  actions: OptionItem[];
  onSelect: (action: string) => void;
}

const CourtAction = forwardRef<any, BottomSheetActionProps>(
  ({ actions, onSelect, ...props }, ref) => {
    const initialRef: any = null;
    const bottomSheetRef = useRef<BottomSheetModal>(initialRef);

    const snapPoints = useMemo(() => ["35%"], []);

    const open = () => {
      bottomSheetRef.current?.present();
    };

    const close = () => {
      bottomSheetRef.current?.close();
    };

    useImperativeHandle(ref, () => ({
      open,
    }));

    const renderBackdrop = useCallback(
      (props: any) => <BottomSheetBackdrop {...props} />,
      []
    );

    return (
      <BottomSheetModal
        ref={bottomSheetRef}
        backgroundStyle={{ backgroundColor: "#0077b6" }}
        index={1}
        snapPoints={snapPoints}
        {...props}
        enablePanDownToClose={true}
        backdropComponent={renderBackdrop}
      >
        <BottomSheetView>
          {actions.map((p, i) => (
            <List.Item
              key={i}
              title={p.label}
              onPress={() => {
                onSelect(p.value);
                close();
              }}
              titleStyle={{ color: "white", paddingLeft: 10 }}
            />
          ))}
        </BottomSheetView>
      </BottomSheetModal>
    );
  }
);

export default CourtAction;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "grey",
  },
  contentContainer: {
    flex: 1,
    padding: 40,
    alignItems: "center",
  },
});
