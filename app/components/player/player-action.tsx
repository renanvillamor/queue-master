import { OptionItem } from "@/models/OptionItem";
import { Player } from "@/models/Player";
import React, { forwardRef, useImperativeHandle, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { Avatar, List, Switch, Text } from "react-native-paper";
import BottomSheetAction from "../shared/bottomsheet-action";

interface PlayerActionProps {
  actions: OptionItem[];
  selectedPlayer?: Player;
  multiSelectMode: boolean;
  onSelectAction: (action: string) => void;
}

const PlayerAction = forwardRef<any, PlayerActionProps>(
  ({ actions, selectedPlayer, multiSelectMode, onSelectAction }, ref) => {
    const styles = useStyles();
    const sheetRef = useRef<any>(null);

    useImperativeHandle(ref, () => ({
      open: () => sheetRef.current?.open?.(),
      close: () => sheetRef.current?.close?.(),
    }));

    return (
      <BottomSheetAction ref={sheetRef}>
        {!multiSelectMode && selectedPlayer && (
          <View className="flex-row items-center px-2">
            <Avatar.Icon size={100} icon="account" color="white" />
            <View className="ml-3">
              <Text className="text-3xl font-bold" style={styles.whiteText}>
                {selectedPlayer.name ?? ""}
              </Text>
              {selectedPlayer.level && (
                <Text
                  className="text-sm opacity-90 mt-1"
                  style={styles.whiteText}
                >
                  Level: {selectedPlayer.level}
                </Text>
              )}
            </View>
          </View>
        )}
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

export default PlayerAction;

const useStyles = () =>
  StyleSheet.create({
    whiteText: {
      color: "white",
    },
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
