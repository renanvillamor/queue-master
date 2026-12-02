import { useOrientation } from "@/hooks/useOrientation";
import useGenericModalStore from "@/stores/useGenericModalStore";
import useTeamStore from "@/stores/useTeamStore";
import React, { useState } from "react";
import { Dimensions, FlatList, StyleSheet, View } from "react-native";
import { Button, Divider, Modal, Switch, Text } from "react-native-paper";
import TextInputModal from "../modals/text-input-modal";
import PlayerForm from "../player/player-form";

type Props = {
  visible: boolean;
  onDismiss: () => void;
};

export default function TeamModal({ visible, onDismiss }: Props) {
  const teamName = useTeamStore((s) => s.name);
  const players = useTeamStore((s) => s.players);
  const activatePlayer = useTeamStore((s) => s.activatePlayer);
  const deactivatePlayer = useTeamStore((s) => s.deactivatePlayer);
  const setTeamName = useTeamStore((s) => s.setTeamName);
  const addPlayerToTeam = useTeamStore((s) => s.addPlayerToTeam);

  const handlePlayerSubmit = (
    data: { name: string; level: string },
    mode: "add" | "edit",
  ) => {
    if (mode === "add") {
      const { name, level } = data;
      if (!name.trim()) return;

      // Split names by comma, trim, and filter out empty strings
      const names = name
        .split(",")
        .map((n: string) => n.trim())
        .filter((n: string) => n);

      names.forEach((playerName) => {
        addPlayerToTeam({
          name: playerName,
          level: level as any,
          status: "waiting" as any,
          matches: 0,
          isActive: true,
        });
      });
    }
  };

  const toggleTextInputModal = useGenericModalStore(
    (state) => state.toggleTextInputModal,
  );
  const { isLandscape } = useOrientation();
  const { height: windowHeight } = Dimensions.get("window");
  const modalMaxHeight = Math.min(700, Math.floor(windowHeight * 0.8));

  const [currentOnSave, setCurrentOnSave] = useState<
    ((value: string) => void) | null
  >(null);
  const [currentDefaultValue, setCurrentDefaultValue] = useState("");
  const [currentLabel, setCurrentLabel] = useState("Team Name");

  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);

  const sortedPlayers = [...players].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  const onAddPlayer = () => {
    setShowAddPlayerModal(true);
  };

  return (
    <Modal
      visible={visible}
      onDismiss={onDismiss}
      contentContainerStyle={{
        width: isLandscape ? "50%" : "90%",
        alignSelf: "center",
        backgroundColor: "whitesmoke",
        padding: 12,
        borderRadius: 8,
        maxHeight: modalMaxHeight,
      }}
    >
      <View className="pb-2">
        <Button
          mode="text"
          onPress={() => {
            setCurrentOnSave(() => (value: string) => {
              setTeamName(value);
              toggleTextInputModal(false);
            });
            setCurrentDefaultValue(teamName);
            setCurrentLabel("Team Name");
            toggleTextInputModal(true);
          }}
          className="mb-2"
        >
          <Text variant="titleLarge" style={{ textAlign: "center" }}>
            {teamName}
          </Text>
        </Button>

        <FlatList
          data={sortedPlayers}
          keyExtractor={(item) => `${item.id}-${item.isActive}`}
          style={{ maxHeight: modalMaxHeight - 160 }}
          className="mt-2"
          ItemSeparatorComponent={() => <Divider />}
          ListEmptyComponent={() => (
            <View className="pb-4 items-center">
              <Text
                variant="bodySmall"
                className="text-gray-400 text-center mt-1"
              >
                Tap "Add Player" to get started
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <View className="flex-row items-center justify-between py-0 px-0.5">
              <View className="flex-row items-center flex-1">
                <Text variant="bodyMedium" className="flex-1">
                  {item.name}
                </Text>
                <Text
                  className="w-[100px] text-left text-sm"
                  style={styles.levelText}
                >
                  {item.level}
                </Text>
              </View>
              <Switch
                value={!!item.isActive}
                onValueChange={(val) => {
                  if (!item.id) return;
                  if (val) activatePlayer(item.id);
                  else deactivatePlayer(item.id);
                }}
              />
            </View>
          )}
        />

        <View className="flex-row mt-4">
          <Button mode="text" className="w-1/2" onPress={onDismiss}>
            Close
          </Button>
          <Button mode="contained" className="w-1/2" onPress={onAddPlayer}>
            Add Player
          </Button>
        </View>
      </View>

      <TextInputModal
        label={currentLabel}
        defaultValue={currentDefaultValue}
        saveButtonText="Save"
        onSave={currentOnSave || (() => {})}
      />

      <PlayerForm
        mode="add"
        show={showAddPlayerModal}
        onDismiss={() => setShowAddPlayerModal(false)}
        onSubmit={handlePlayerSubmit}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  levelText: {
    color: "gray",
  },
});
