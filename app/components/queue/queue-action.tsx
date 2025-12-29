import { OptionItem } from "@/models/OptionItem";
import React, { forwardRef, useImperativeHandle, useRef } from "react";
import { StyleSheet, View } from "react-native";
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
                <View style={{ justifyContent: "center", height: "100%" }}>
                  <Switch
                    value={p.switchValue ?? false}
                    onValueChange={(val) =>
                      p.onSwitchChange && p.onSwitchChange(val)
                    }
                    color="white"
                  />
                </View>
              )}
              titleStyle={styles.listItemTitle}
              titleNumberOfLines={1}
              className="px-2 min-h-12 h-12"
              contentStyle={styles.listItemContent}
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
              className="px-2 min-h-12 h-12"
              contentStyle={styles.listItemContent}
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
      lineHeight: 16,
    },
    listItemContent: {
      paddingVertical: 0,
      minHeight: 40,
      height: 40,
    },
  });
