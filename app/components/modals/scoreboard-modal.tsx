import { Player } from "@/models/Player";
import { Team } from "@/models/Team";
import { useMatchStore } from "@/stores/useMatchStore";
import React from "react";
import { ScrollView, View } from "react-native";
import { Button, DataTable, Modal, Portal, Text } from "react-native-paper";

interface ScoreboardModalProps {
  visible: boolean;
  onClose: () => void;
}

// Helper to aggregate player stats from matches
function getPlayerStats(
  matches: any[]
): Array<{ name: string; wins: number; matches: number }> {
  const stats: Record<string, { name: string; wins: number; matches: number }> =
    {};

  matches.forEach((match) => {
    match.teams.forEach((team: Team, idx: number) => {
      team.players.forEach((player: Player) => {
        if (!stats[player.name]) {
          stats[player.name] = { name: player.name, wins: 0, matches: 0 };
        }
        stats[player.name].matches += 1;
        // Assume first team is winner if only 1 winner per match
        if (idx === 0) {
          stats[player.name].wins += 1;
        }
      });
    });
  });

  return Object.values(stats);
}

const ScoreboardModal: React.FC<ScoreboardModalProps> = ({
  visible,
  onClose,
}) => {
  const matches = useMatchStore((state) => state.matches);
  const playerStats = getPlayerStats(matches);

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onClose}
        contentContainerStyle={{
          backgroundColor: "white",
          margin: 20,
          borderRadius: 8,
          padding: 16,
        }}
      >
        {playerStats.length === 0 && (
          <View className="flex items-center justify-center py-10">
            <Text variant="bodyMedium" className="text-center">
              No matches played yet.
            </Text>
          </View>
        )}

        {playerStats.length > 0 && (
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Name</DataTable.Title>
              <DataTable.Title numeric>Wins</DataTable.Title>
              <DataTable.Title numeric>Matches</DataTable.Title>
            </DataTable.Header>
            <ScrollView className="max-h-96">
              {playerStats.map((player) => (
                <DataTable.Row key={player.name}>
                  <DataTable.Cell>{player.name}</DataTable.Cell>
                  <DataTable.Cell numeric>{player.wins}</DataTable.Cell>
                  <DataTable.Cell numeric>{player.matches}</DataTable.Cell>
                </DataTable.Row>
              ))}
            </ScrollView>
          </DataTable>
        )}
        <View>
          <Button mode="text" onPress={onClose} className="mt-2" uppercase>
            Close
          </Button>
        </View>
      </Modal>
    </Portal>
  );
};

export default ScoreboardModal;
