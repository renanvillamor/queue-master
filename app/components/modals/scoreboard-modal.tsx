import { useOrientation } from "@/hooks/useOrientation";
import { Match } from "@/models/Match";
import { Player } from "@/models/Player";
import { Team } from "@/models/Team";
import { useMatchStore } from "@/stores/useMatchStore";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Modal, Portal, Text, useTheme } from "react-native-paper";

interface ScoreboardModalProps {
  visible: boolean;
  onClose: () => void;
}

type PlayerStat = {
  name: string;
  wins: number;
  losses: number;
  matches: number;
};

// Helper to aggregate player stats from matches
function getPlayerStats(matches: Match[]): PlayerStat[] {
  const stats: Record<string, PlayerStat> = {};

  matches.forEach((match) => {
    match.teams.forEach((team: Team, idx: number) => {
      team.players.forEach((player: Player) => {
        if (!stats[player.name]) {
          stats[player.name] = {
            name: player.name,
            wins: 0,
            losses: 0,
            matches: 0,
          };
        }
        stats[player.name].matches += 1;
        if (match.winnerTeamIndex === idx) {
          stats[player.name].wins += 1;
        } else if (match.winnerTeamIndex !== undefined) {
          stats[player.name].losses += 1;
        }
      });
    });
  });

  return Object.values(stats).sort((a, b) => b.wins - a.wins);
}

const MEDAL_COLORS = ["#FFD700", "#C0C0C0", "#CD7F32"];

const ScoreboardModal: React.FC<ScoreboardModalProps> = ({
  visible,
  onClose,
}) => {
  const matches = useMatchStore((state) => state.matches);
  const playerStats = getPlayerStats(matches);
  const { isLandscape } = useOrientation();
  const theme = useTheme();
  const styles = useStyles();

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onClose}
        contentContainerStyle={[styles.modal, isLandscape && { width: "50%" }]}
      >
        <View style={styles.titleRow}>
          <MaterialCommunityIcons
            name="trophy"
            size={22}
            color={theme.colors.primary}
          />
          <Text variant="titleLarge" style={styles.title}>
            Scoreboard
          </Text>
        </View>

        {playerStats.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name="trophy-outline"
              size={40}
              color="#94a3b8"
            />
            <Text variant="bodyMedium" style={styles.emptyText}>
              No matches played yet.
            </Text>
          </View>
        ) : (
          <View style={styles.tableWrapper}>
            <View style={[styles.row, styles.headerRow]}>
              <Text style={[styles.headerCell, styles.rankCell]}> </Text>
              <Text style={[styles.headerCell, styles.nameCell]}>Name</Text>
              <Text style={[styles.headerCell, styles.numCell]}>Matches</Text>
              <Text style={[styles.headerCell, styles.numCell]}>Win</Text>
              <Text style={[styles.headerCell, styles.numCell]}>Lose</Text>
            </View>
            <ScrollView style={styles.scrollArea}>
              {playerStats.map((player, index) => (
                <View
                  key={player.name}
                  style={[styles.row, index % 2 === 1 && styles.rowAlt]}
                >
                  <View style={styles.rankCell}>
                    {index < 3 ? (
                      <MaterialCommunityIcons
                        name="medal"
                        size={18}
                        color={MEDAL_COLORS[index]}
                      />
                    ) : (
                      <Text style={styles.rankText}>{index + 1}</Text>
                    )}
                  </View>
                  <Text
                    style={[styles.cell, styles.nameCell]}
                    numberOfLines={1}
                  >
                    {player.name}
                  </Text>
                  <Text style={[styles.cell, styles.numCell]}>
                    {player.matches}
                  </Text>
                  <Text style={[styles.cell, styles.numCell, styles.winText]}>
                    {player.wins}
                  </Text>
                  <Text style={[styles.cell, styles.numCell, styles.loseText]}>
                    {player.losses}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        <Button
          mode="contained"
          onPress={onClose}
          style={styles.closeButton}
          uppercase
        >
          Close
        </Button>
      </Modal>
    </Portal>
  );
};

export default ScoreboardModal;

const useStyles = () =>
  StyleSheet.create({
    modal: {
      width: "90%",
      padding: 20,
      backgroundColor: "whitesmoke",
      alignSelf: "center",
      borderRadius: 10,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      marginBottom: 16,
    },
    title: {
      fontWeight: "bold",
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 32,
      gap: 8,
    },
    emptyText: {
      color: "#64748b",
    },
    tableWrapper: {
      borderRadius: 8,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: "#e2e8f0",
    },
    scrollArea: {
      maxHeight: 320,
      backgroundColor: "#ffffff",
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      paddingHorizontal: 8,
    },
    headerRow: {
      backgroundColor: "#0077b6",
    },
    rowAlt: {
      backgroundColor: "#f1f5f9",
    },
    headerCell: {
      color: "#ffffff",
      fontWeight: "bold",
      fontSize: 12,
      textTransform: "uppercase",
    },
    cell: {
      fontSize: 14,
      color: "#1e293b",
    },
    rankCell: {
      width: 28,
      alignItems: "center",
      justifyContent: "center",
    },
    rankText: {
      fontSize: 13,
      color: "#64748b",
      fontWeight: "600",
    },
    nameCell: {
      flex: 1,
      paddingHorizontal: 6,
    },
    numCell: {
      width: 56,
      textAlign: "center",
    },
    winText: {
      color: "#16a34a",
      fontWeight: "600",
    },
    loseText: {
      color: "#dc2626",
      fontWeight: "600",
    },
    closeButton: {
      marginTop: 16,
    },
  });
