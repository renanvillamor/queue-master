import { OptionItem } from "@/models/OptionItem";
import React, { forwardRef, useImperativeHandle, useRef } from "react";
import { StyleSheet } from "react-native";
import { List, Switch } from "react-native-paper";
import BottomSheetAction from "../shared/bottomsheet-action";

interface QueueActionProps {
  actions: OptionItem[];
  onSelectAction: (action: string) => void;
}

const QueueAction = forwardRef<any, QueueActionProps>(
  ({ actions, onSelectAction }, ref) => {
    const styles = useStyles();
    const sheetRef = useRef<any>(null);

    useImperativeHandle(ref, () => ({
      open: () => sheetRef.current?.open?.(),
      close: () => sheetRef.current?.close?.(),
    }));

    return (
      <BottomSheetAction ref={sheetRef}>
        {actions.map((p, i) =>
          p.isSwitch ? (
            <List.Item
              key={i}
              title={p.label}
              right={() => (
                <Switch
                  value={p.switchValue ?? false}
                  onValueChange={(val) =>
                    p.onSwitchChange && p.onSwitchChange(val)
                  }
                  color="white"
                  className="h-8"
                />
              )}
              titleStyle={styles.listItemTitle}
              titleNumberOfLines={1}
              contentStyle={styles.listItemContent}
              className="py-0"
            />
          ) : (
            <List.Item
              key={i}
              title={p.label}
              onPress={() => {
                onSelectAction(p.value);
                sheetRef.current?.close?.();
              }}
              titleStyle={styles.listItemTitle}
              titleNumberOfLines={1}
              contentStyle={styles.listItemContent}
              className="py-0"
            />
          )
        )}
      </BottomSheetAction>
    );
  }
);

export default QueueAction;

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
