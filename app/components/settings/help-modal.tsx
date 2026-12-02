import { useOrientation } from "@/hooks/useOrientation";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Modal, Text } from "react-native-paper";

type Props = {
  visible: boolean;
  onDismiss: () => void;
};

export default function HelpModal({ visible, onDismiss }: Props) {
  const styles = useStyles();
  const { isLandscape } = useOrientation();

  return (
    <Modal
      visible={visible}
      onDismiss={onDismiss}
      contentContainerStyle={[styles.modal, isLandscape && { width: "50%" }]}
    >
      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        <Text variant="titleLarge" className="text-center mb-4">
          QueueMaster Help
        </Text>

        {/* Overview */}
        <Text variant="titleMedium" className="mb-1">
          Overview
        </Text>
        <Text variant="bodySmall" className="mb-3 leading-5">
          QueueMaster helps you manage badminton sessions: track players, queues
          and courts, auto-suggest balanced matches, and compute per-player
          fees.
        </Text>

        {/* Courts */}
        <Text variant="titleMedium" className="mb-1">
          COURT tab
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Each card is a court showing its name, time range, shuttle count and
          players on each team.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Tap the + button to add a court. Names must be unique.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Tap DONE to finish a game, choose the winning team and update
          wins/matches and last played time.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Use the ⋮ menu on a court to Set Time, Add Shuttlecock, Change Court
          (move players to an empty court), Back to Queue or Remove an empty
          court.
        </Text>

        {/* Players */}
        <Text variant="titleMedium" className="mt-3 mb-1">
          PLAYERS tab
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Shows all active players with level, wins/matches, status and last
          played. Left border color reflects status.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Use the search box, filter icon and sort icon to find and order
          players by name, last played or matches.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Use the + button to add one or more players (comma-separated names).
          Duplicate names are skipped.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Tap a player to Edit, View Match History, toggle Idle or Non-paying,
          or Add to Queue (when Waiting).
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Idle players are excluded from auto-suggest and bulk queueing.
          Non-paying players are excluded from fee calculation.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Long-press a player to enter multi-select, then use the gear icon to
          Add to Queue in groups, bulk toggle Idle/Non-paying, or Remove
          selected players.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • When filtering by Waiting, tap the dice FAB to generate match
          suggestions, then Accept an option to create/refresh a queue and mark
          those players as Queued.
        </Text>

        {/* Queue */}
        <Text variant="titleMedium" className="mt-3 mb-1">
          QUEUE tab
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Each card is a queue with two teams and their players.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Tap the + button to create a new empty queue.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • From the ⋮ menu: Clear Queue (empties teams and returns players to
          Waiting), toggle Auto Assign, or Remove an empty queue.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Tap a player in a queue to Change Team (move to another team with
          space or swap with the opposing team) or Remove Player (return to
          Waiting).
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Use the Move to court button when both teams are filled to send the
          match to an available court. Players on that match become Playing.
        </Text>

        {/* Settings */}
        <Text variant="titleMedium" className="mt-3 mb-1">
          SETTINGS tab
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Shows the current app version and the computed Player's Fee at the
          top.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Configure Players per Court, Court Fee per Hour, Shuttlecock Used
          and Shuttlecock Price. Total Hours and Total Players are derived
          values.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Use Team Management to maintain your default team and mark which
          players are active for future sessions.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Open Scoreboard to see each player's total wins and matches.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Use Session to start a fresh session: it clears courts, queues,
          players and matches, then re-adds active team players.
        </Text>
        <Text variant="bodySmall" className="mb-1 leading-5">
          • Buy me a Coffee shows ways to support the app via donation.
        </Text>
      </ScrollView>

      <View className="p-4 pt-0">
        <Button mode="contained" onPress={onDismiss} className="w-full">
          Close
        </Button>
      </View>
    </Modal>
  );
}

const useStyles = () =>
  StyleSheet.create({
    modal: {
      width: "90%",
      alignSelf: "center",
      backgroundColor: "white",
      borderRadius: 8,
      maxHeight: "90%",
      minHeight: 520,
    },
  });
