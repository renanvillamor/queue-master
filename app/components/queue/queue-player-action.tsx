import { forwardRef } from "react";
import { StyleSheet } from "react-native";
import { List } from "react-native-paper";
import BottomSheetAction from "../shared/bottomsheet-action";

export type QueuePlayerActionItem = {
  label: string;
  value: string;
};

type QueuePlayerActionProps = {
  actions: QueuePlayerActionItem[];
  onPlayerAction: (action: string) => void;
};

const QueuePlayerAction = forwardRef<any, QueuePlayerActionProps>(
  ({ actions, onPlayerAction }, ref) => {
    const styles = useStyles();

    return (
      <BottomSheetAction ref={ref}>
        {actions.map((p, i) => (
          <List.Item
            key={i}
            title={p.label}
            onPress={() => {
              onPlayerAction(p.value);
              // Close handled by parent via ref
            }}
            titleStyle={styles.listItemTitle}
            titleNumberOfLines={1}
            className="py-0"
            contentStyle={styles.listItemContent}
          />
        ))}
      </BottomSheetAction>
    );
  }
);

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

export default QueuePlayerAction;
