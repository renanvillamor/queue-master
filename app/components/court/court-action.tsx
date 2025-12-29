import { OptionItem } from "@/models/OptionItem";
import React, { forwardRef, useImperativeHandle, useRef } from "react";
import { StyleSheet } from "react-native";
import { List } from "react-native-paper";
import BottomSheetAction from "../shared/bottomsheet-action";

interface BottomSheetActionProps {
  actions: OptionItem[];
  onSelect: (action: string) => void;
}

const CourtAction = forwardRef<any, BottomSheetActionProps>(
  ({ actions, onSelect }, ref) => {
    const styles = useStyles();
    const sheetRef = useRef<any>(null);

    useImperativeHandle(ref, () => ({
      open: () => sheetRef.current?.open?.(),
      close: () => sheetRef.current?.close?.(),
    }));

    return (
      <BottomSheetAction ref={sheetRef}>
        {actions.map((p, i) => (
          <List.Item
            key={i}
            title={p.label}
            onPress={() => {
              onSelect(p.value);
              sheetRef.current?.close?.();
            }}
            titleStyle={styles.listItemTitle}
            titleNumberOfLines={1}
            contentStyle={styles.listItemContent}
            className="py-0"
          />
        ))}
      </BottomSheetAction>
    );
  }
);

export default CourtAction;

const useStyles = () =>
  StyleSheet.create({
    listItemTitle: {
      color: "white",
      paddingLeft: 8,
    },
    listItemContent: {
      paddingVertical: 0,
      minHeight: 30,
      height: 30,
    },
  });
