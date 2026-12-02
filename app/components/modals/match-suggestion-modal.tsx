import { useOrientation } from "@/hooks/useOrientation";
import { Player } from "@/models/Player";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Modal, Text } from "react-native-paper";

const LEVEL_COLORS: Record<string, string> = {
  Beginner: "#4ade80",
  Intermediate: "#60a5fa",
  Advanced: "#fb923c",
  Pro: "#f87171",
};

export interface MatchSuggestionModalProps {
  visible: boolean;
  onCancel: () => void;
  // Multi suggestions support
  suggestions?: {
    id: string;
    teams: { name: string; players: Player[] }[];
    score?: number;
    components?: Record<string, number>;
  }[];
  onAcceptSuggestion?: (id: string) => void;
}

const MatchSuggestionModal: React.FC<MatchSuggestionModalProps> = ({
  visible,
  onCancel,
  suggestions,
  onAcceptSuggestion,
}) => {
  const styles = useStyles();
  const { isLandscape } = useOrientation();

  return (
    <Modal
      visible={visible}
      onDismiss={onCancel}
      contentContainerStyle={[styles.modal, isLandscape && { width: "50%" }]}
    >
      <View className="flex gap-4">
        {suggestions && (
          <>
            <Text variant="titleLarge" className="text-center mb-2">
              Match Suggestions
            </Text>
            <ScrollView style={{ maxHeight: "80%" }} className="gap-4">
              {suggestions.map((s, idx) => (
                <View
                  key={s.id}
                  className="border border-gray-300 rounded-md p-4 mb-2 bg-white"
                >
                  {/* <Text variant="titleSmall" className="mb-1 font-bold">
                    Option {idx + 1}{" "}
                    {s.score !== undefined ? `• ${s.score.toFixed(2)}` : ""}
                  </Text> */}
                  <View className="flex-row gap-3">
                    {s.teams.map((t, ti) => (
                      <View key={ti} className="flex-1">
                        <Text variant="labelMedium" className="mb-1 font-bold">
                          {t.name}
                        </Text>
                        {t.players.map((p, pi) => (
                          <Text
                            key={pi}
                            variant="titleSmall"
                            className="mb-0.5"
                          >
                            {p.name}{" "}
                            {p.level && (
                              <Text
                                variant="labelSmall"
                                style={{
                                  color: LEVEL_COLORS[p.level] ?? "#9ca3af",
                                  fontWeight: "700",
                                }}
                              >
                                ({p.level})
                              </Text>
                            )}
                          </Text>
                        ))}
                      </View>
                    ))}
                  </View>
                  <View className="flex-row gap-2 mt-2">
                    <Button
                      mode="contained"
                      className="flex-1"
                      onPress={() =>
                        onAcceptSuggestion && onAcceptSuggestion(s.id)
                      }
                    >
                      Accept
                    </Button>
                  </View>
                </View>
              ))}
            </ScrollView>
            <View className="flex-row gap-2 mt-4">
              <Button mode="text" className="flex-1" onPress={onCancel}>
                Close
              </Button>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
};

export default MatchSuggestionModal;

const useStyles = () =>
  StyleSheet.create({
    modal: {
      width: "90%",
      padding: 20,
      backgroundColor: "whitesmoke",
      alignSelf: "center",
      borderRadius: 10,
    },
  });
