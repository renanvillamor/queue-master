import { useOrientation } from "@/hooks/useOrientation";
import { Match } from "@/models/Match";
import { Player } from "@/models/Player";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Button, Modal, Text } from "react-native-paper";

interface PlayerHistoryModalProps {
  visible: boolean;
  player?: Player;
  matches: Match[];
  onClose: () => void;
}

const PlayerHistoryModal: React.FC<PlayerHistoryModalProps> = ({
  visible,
  player,
  matches,
  onClose,
}) => {
  const styles = useStyles();
  const { isLandscape } = useOrientation();
  if (!player) return null;

  return (
    <Modal
      visible={visible}
      onDismiss={onClose}
      contentContainerStyle={[styles.modal, isLandscape && { width: "50%" }]}
    >
      <View className="gap-4">
        <Text variant="titleMedium" className="text-center">
          {player.name}'s Match History
        </Text>
        <View className="gap-2">
          {/* Table Header */}
          <View className="w-[310px] flex-row bg-slate-100 rounded overflow-hidden">
            <Text className="flex-1 text-sm text-center" style={styles.bold}>
              Team 1
            </Text>
            <Text className="flex-1 text-sm text-center" style={styles.bold}>
              Team 2
            </Text>
            <Text className="w-[50px] text-sm text-center" style={styles.bold}>
              Status
            </Text>
          </View>
          {/* Table Rows */}
          {matches.length === 0 ? (
            <Text className="text-center mt-3">No matches recorded.</Text>
          ) : (
            matches.map((match) => {
              const teamIndex = match.teams.findIndex((t) =>
                t.players.some((p) => p.id === player.id),
              );
              const playerTeam = match.teams[teamIndex];
              const opponentTeam = match.teams[teamIndex === 0 ? 1 : 0];
              const isWin = match.winnerTeamIndex === teamIndex;
              return (
                <View
                  key={match.id}
                  className="flex-row w-full items-center border-b border-gray-200 py-2"
                >
                  <Text className="flex-1 text-xs text-slate-700 text-center">
                    {playerTeam.players.map((p) => p.name).join(" / ")}
                  </Text>
                  <Text className="flex-1 text-xs text-slate-700 text-center">
                    {opponentTeam.players.map((p) => p.name).join(" / ")}
                  </Text>
                  <Text
                    className="w-[50px] text-xs text-center"
                    style={{
                      color: isWin ? "#16a34a" : "#dc2626",
                      ...styles.bold,
                    }}
                  >
                    {isWin ? "WIN" : "LOSS"}
                  </Text>
                </View>
              );
            })
          )}
        </View>
        <Button mode="contained" onPress={onClose}>
          Close
        </Button>
      </View>
    </Modal>
  );
};

export default PlayerHistoryModal;

const useStyles = () =>
  StyleSheet.create({
    modal: {
      width: "90%",
      padding: 20,
      backgroundColor: "whitesmoke",
      alignSelf: "center",
      borderRadius: 10,
    },
    bold: { fontWeight: "bold" },
  });
