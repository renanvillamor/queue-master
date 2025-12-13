import {
  PLAYER_FILTER_OPTIONS,
  PLAYER_STATUS,
  PlayerLevel,
  PlayerStatus,
  QUEUE_PREFIX,
} from "@/app.constants";
import { useAppTheme } from "@/hooks/useAppTheme";
import { OptionItem } from "@/models/OptionItem";
import { Player } from "@/models/Player";
import useGenericModalStore from "@/stores/useGenericModalStore";
import { useMatchStore } from "@/stores/useMatchStore";
import usePlayerStore from "@/stores/usePlayerStore";
import useQueueStore from "@/stores/useQueueStore";
import useSnackbarStore from "@/stores/useSnackbarStore";
import {
  FontAwesome5,
  FontAwesome6,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import moment from "moment";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  Avatar,
  FAB,
  IconButton,
  List,
  Searchbar,
  Switch,
  Text,
} from "react-native-paper";
import ConfirmationModal from "../components/modals/confirmation-modal";
import MatchSuggestionModal from "../components/modals/match-suggestion-modal";
import PlayerHistoryModal from "../components/modals/player-history-modal";
import SelectModal from "../components/modals/select-modal";
import PlayerForm from "../components/player/player-form";
import BottomSheetAction from "../components/shared/bottomsheet-action";

export default function PlayersScreen() {
  const styles = useStyles();
  const { colors } = useAppTheme();
  const statePlayers = usePlayerStore((state) => state.players);
  const players = useMemo(
    () => statePlayers.filter((p) => !!p.isActive),
    [statePlayers]
  );
  const [filteredPlayers, setFilteredPlayers] = useState<Player[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<Player>();
  const [searchQuery, setSearchQuery] = useState("");
  const [actions, setActions] = useState<OptionItem[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [playerFilter, setPlayerFilter] = useState<string>("all");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedPlayers, setSelectedPlayers] = useState<Player[]>([]);
  const [multiSelectActionMode, setMultiSelectActionMode] = useState(false);

  // Auto pairing state
  const generateDisjointMatchSuggestions = useMatchStore(
    (s) => s.generateDisjointMatchSuggestions
  );
  const [suggestions, setSuggestions] = useState<
    {
      id: string;
      teams: { name: string; players: Player[] }[];
      score?: number;
      components?: Record<string, number>;
    }[]
  >([]);

  const showSnackbar = useSnackbarStore((x) => x.showSnackbar);
  const showAddModal = usePlayerStore((state) => state.showAddModal);
  const addPlayer = usePlayerStore((state) => state.addPlayer);
  const updatePlayer = usePlayerStore((state) => state.updatePlayer);
  const removePlayer = usePlayerStore((state) => state.removePlayer);
  const handleAddPlayer = (data: { name: string; level: string }) => {
    const { name, level } = data;

    if (!name.trim()) return;

    // Split names by comma, trim, and filter out empty strings
    const names = name
      .split(",")
      .map((n: string) => n.trim())
      .filter((n: string) => n);

    let added = 0;
    let duplicateNames: string[] = [];

    names.forEach((n: string) => {
      const duplicate = statePlayers.find((x) => x.name === n);
      if (duplicate) {
        duplicateNames.push(n);
      } else {
        addPlayer({
          name: n,
          level: level as PlayerLevel,
          status: PLAYER_STATUS.WAITING as PlayerStatus,
          matches: 0,
          isActive: true,
        });
        added++;
      }
    });

    if (duplicateNames.length > 0) {
      showSnackbar(`Already in list: ${duplicateNames.join(", ")}`, "error");
    } else if (added > 0) {
      showSnackbar(`${added} player${added > 1 ? "s" : ""} added`, "success");
    }
  };

  const handleUpdatePlayer = (data: { name: string; level: string }) => {
    const { name, level } = data;

    if (!name.trim() || !selectedPlayer) return;

    // Check for duplicate names (excluding the current player)
    const duplicate = statePlayers.find(
      (x) => x.name === name && x.id !== selectedPlayer.id
    );
    if (duplicate) {
      showSnackbar(`Player name "${name}" already exists`, "error");
      return;
    }

    // Update the player
    updatePlayer({
      ...selectedPlayer,
      name: name,
      level: level as PlayerLevel,
    });

    showSnackbar(`Player "${name}" updated successfully`, "success");
  };

  const toggleAddModal = usePlayerStore((state) => state.toggleAddModal);

  const queues = useQueueStore((state) => state.queues);
  const addQueue = useQueueStore((x) => x.addQueue);
  const addPlayerToQueue = useQueueStore((state) => state.addPlayerToQueue);

  const toggleSelectModal = useGenericModalStore(
    (state) => state.toggleSelectModal
  );

  const initialRef: any = null;
  const bottomSheetRef = useRef(initialRef);

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyPlayer, setHistoryPlayer] = useState<Player | undefined>(
    undefined
  );
  const [showEditModal, setShowEditModal] = useState(false);
  const matches = useMatchStore((s) => s.matches);

  useEffect(() => {
    let filtered = [...players];

    if (playerFilter && playerFilter === "all") {
      // Sort by name alphabetically
      filtered.sort((a, b) => {
        if (!a.name && !b.name) return 0;
        if (!a.name) return -1;
        if (!b.name) return 1;
        return a.name.localeCompare(b.name);
      });
    } else {
      if (playerFilter === "idle") {
        filtered = filtered.filter((p) => p.idle);
      } else {
        filtered = filtered.filter((p) => p.status === playerFilter && !p.idle);
      }
      // Sort by lastPlayed ascending (undefined first, oldest first, most recent last)
      filtered.sort((a, b) => {
        if (!a.lastPlayed && !b.lastPlayed) return 0;
        if (!a.lastPlayed) return -1;
        if (!b.lastPlayed) return 1;
        return moment(a.lastPlayed).diff(moment(b.lastPlayed));
      });
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (x) =>
          x.name && x.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredPlayers(filtered);
  }, [
    searchQuery,
    players,
    playerFilter,
    players.map((p) => p.status).join(),
    players.map((p) => p.lastPlayed).join(),
  ]);

  useEffect(() => {
    const applicableActions: OptionItem[] = [];
    if (selectedPlayer?.status === PLAYER_STATUS.WAITING) {
      applicableActions.push({ label: "Add to Queue", value: "queue" });
    }
    if (selectedPlayer) {
      applicableActions.push({ label: "Edit", value: "edit" });
      applicableActions.push({ label: "View Match History", value: "history" });

      applicableActions.push({
        label: "Idle",
        value: "idle",
        isSwitch: true,
        switchValue: selectedPlayer?.idle ?? false,
        onSwitchChange: (value: boolean) => {
          if (selectedPlayer) {
            const updatedPlayer = { ...selectedPlayer, idle: value };
            setSelectedPlayer(updatedPlayer);
            usePlayerStore.getState().updatePlayer(updatedPlayer);
            // Inform user about effect of idle toggle
            if (value) {
              showSnackbar(
                `Player ${updatedPlayer.name} marked idle — excluded from auto-pairing and queueing`,
                "info"
              );
            } else {
              showSnackbar(
                `Player ${updatedPlayer.name} removed from idle — included in auto-pairing and queueable`,
                "success"
              );
            }
          }
        },
      });

      applicableActions.push({
        label: "Non-paying",
        value: "non-paying",
        isSwitch: true,
        switchValue: selectedPlayer?.nonPaying ?? false,
        onSwitchChange: (value: boolean) => {
          if (selectedPlayer) {
            const updatedPlayer = { ...selectedPlayer, nonPaying: value };
            setSelectedPlayer(updatedPlayer);
            usePlayerStore.getState().updatePlayer(updatedPlayer);
          }
        },
      });
    }
    applicableActions.push({ label: "Remove", value: "remove" });

    setActions(applicableActions);
  }, [selectedPlayer]);

  const onQueueSelected = (queueId: string) => {
    addPlayerToQueue(queueId, selectedPlayer as Player);
    updatePlayer({ ...selectedPlayer, status: PLAYER_STATUS.QUEUED } as Player);

    setSelectedPlayer(undefined);
    toggleSelectModal(false);

    showSnackbar(`Player ${selectedPlayer?.name} added to queue`, "success");
  };

  const showPlayerActions = (player: Player) => {
    if (multiSelectMode) {
      togglePlayerSelection(player);
    } else {
      setSelectedPlayer(player);
      bottomSheetRef.current?.open();
    }
  };

  const togglePlayerSelection = (player: Player) => {
    setSelectedPlayers((prev) => {
      if (prev.some((p) => p.id === player.id)) {
        return prev.filter((p) => p.id !== player.id);
      } else {
        return [...prev, player];
      }
    });
  };

  const onLongPressPlayer = (player: Player) => {
    if (!multiSelectMode) {
      setMultiSelectMode(true);
      setSelectedPlayers([player]);
    }
  };

  const exitMultiSelect = () => {
    setMultiSelectMode(false);
    setSelectedPlayers([]);
  };

  const showMultiSelectActions = () => {
    if (selectedPlayers.length === 0) return;

    // Recalculate actions based on the latest selectedPlayers state
    const updatedSelectedPlayers = selectedPlayers.map((sp) => {
      // Find the latest player state from the store
      const latest = players.find((p) => p.id === sp.id);
      return latest || sp;
    });

    const actions = [];
    if (
      updatedSelectedPlayers.some((p) => p.status === PLAYER_STATUS.WAITING)
    ) {
      actions.push({ label: "Add to Queue", value: "queue" });
    }
    actions.push({ label: "Remove", value: "remove" });
    setActions(actions);
    setMultiSelectActionMode(true);
    bottomSheetRef.current?.open();
  };

  const queuePlayer = () => {
    // Prevent queuing idle players
    if (selectedPlayer?.idle) {
      showSnackbar(
        `Player ${selectedPlayer?.name} is marked idle and cannot be queued`,
        "error"
      );
      setSelectedPlayer(undefined);
      toggleSelectModal(false);
      return;
    }
    const queuesWithOpenTeam = queues.filter(
      (queue) =>
        queue.isActive &&
        queue.teams &&
        queue.teams.some((team) => team.players.length < 2)
    );

    if (queuesWithOpenTeam.length === 0) {
      addQueue({
        name: QUEUE_PREFIX + " " + (useQueueStore.getState().queues.length + 1),
      });
      // Automatically select the newly added queue
      const updatedQueues = useQueueStore.getState().queues;
      const createdQueue = updatedQueues[updatedQueues.length - 1];
      onQueueSelected(createdQueue.id!);
    } else if (queuesWithOpenTeam.length === 1) {
      // Automatically select the only available queue
      onQueueSelected(queuesWithOpenTeam[0].id!);
    } else {
      // Show modal to select from multiple queues
      toggleSelectModal(true);
    }
  };

  const queueMultiplePlayers = () => {
    // Use latest player state from store
    const latestPlayers = selectedPlayers.map((sp) => {
      const latest = players.find((p) => p.id === sp.id);
      return latest || sp;
    });

    // Only queue players with status WAITING and not idle
    const waitingPlayers = latestPlayers.filter(
      (p) => p.status === PLAYER_STATUS.WAITING && !p.idle
    );

    let queuedCount = 0;
    // Group waiting players into groups of 4
    // TODO: this should be coming from playerPerCourt in settings
    const groupSize = 4;
    for (let i = 0; i < waitingPlayers.length; i += groupSize) {
      const group = waitingPlayers.slice(i, i + groupSize);
      // Find a queue that has enough space for the current group (max 4 players per queue)
      let targetQueueId: string | undefined;
      const suitableQueue = queues.find((queue) => {
        if (!queue.teams) return false;
        // Count total players in all teams
        const totalPlayers = queue.teams.reduce(
          (sum, team) => sum + team.players.length,
          0
        );
        return queue.isActive && totalPlayers + group.length <= 4;
      });
      if (suitableQueue) {
        targetQueueId = suitableQueue.id!;
      } else {
        // Create a new queue for this group using the latest queue count
        addQueue({
          name:
            QUEUE_PREFIX + " " + (useQueueStore.getState().queues.length + 1),
        });
        const updatedQueues = useQueueStore.getState().queues;
        const createdQueue = updatedQueues[updatedQueues.length - 1];
        targetQueueId = createdQueue.id!;
      }
      // Add each player in the group to the queue
      group.forEach((player) => {
        addPlayerToQueue(targetQueueId!, player);
        updatePlayer({
          ...player,
          status: PLAYER_STATUS.QUEUED as Player["status"],
        });
        queuedCount++;
      });
    }
    exitMultiSelect();
    showSnackbar(`Queued ${queuedCount} player(s)`, "success");
  };

  const onRemovePlayer = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDeletePlayers = () => {
    if (selectedPlayer) {
      removePlayer(selectedPlayer);
      setSelectedPlayer(undefined);
      setShowDeleteConfirm(false);
    }
    if (selectedPlayers.length > 0) {
      selectedPlayers.forEach((player) => removePlayer(player));
      exitMultiSelect();
      setShowDeleteConfirm(false);
    }
  };

  const onSelectAction = (action: string) => {
    if (multiSelectActionMode) {
      // Multi-select actions
      switch (action) {
        case "queue": {
          queueMultiplePlayers();
          break;
        }
        case "remove":
          selectedPlayers.forEach((player) => {
            removePlayer(player);
          });
          showSnackbar(
            `Removed ${selectedPlayers.length} player(s)`,
            "success"
          );
          break;
        default:
          break;
      }
      setMultiSelectActionMode(false);
    } else {
      // Single player actions
      switch (action) {
        case "queue":
          queuePlayer();
          break;
        case "remove":
          onRemovePlayer();
          break;
        case "non-paying":
          break;
        case "history":
          setHistoryPlayer(selectedPlayer);
          setShowHistoryModal(true);
          break;
        case "edit":
          setShowEditModal(true);
          bottomSheetRef.current?.close();
          break;
        default:
          break;
      }
    }
  };

  const getMinutesSinceLastPlayed = (lastPlayed?: Date | string) => {
    if (!lastPlayed) return "";
    const now = moment();
    const played = moment(lastPlayed);
    const diff = now.diff(played, "minutes");
    return `${diff} min ago`;
  };

  const showPlayerFilters = () => {
    setShowFilterModal(true);
  };

  const gatherEligiblePlayers = (): Player[] => {
    const playersInQueues = new Set(
      queues
        .filter((q) => q.isActive)
        .flatMap((q) => q.teams?.flatMap((t) => t.players) || [])
        .map((p) => p.id)
    );
    // Exclude players marked idle from auto-pairing eligibility
    return players.filter(
      (p) =>
        p.status === PLAYER_STATUS.WAITING &&
        !playersInQueues.has(p.id) &&
        !p.idle
    );
  };

  const handleGenerateSuggestions = () => {
    const eligible = gatherEligiblePlayers();
    if (eligible.length < 4) {
      showSnackbar("Need at least 4 waiting players", "error");
      return;
    }
    // Shuffle eligible players to provide different suggestions each time
    const shuffledEligible = [...eligible].sort(() => Math.random() - 0.5);
    const disjoint = generateDisjointMatchSuggestions(shuffledEligible);
    if (!disjoint.length) {
      showSnackbar("Unable to generate suggestions", "error");
      return;
    }
    setSuggestions(
      disjoint.map((m, idx) => ({
        id: `sugg-${idx}`,
        teams: m.teams.map((t, ti) => ({
          name: `Team ${ti + 1}`,
          players: t.players,
        })),
        score: m.meta.score,
        components: m.meta.components,
      }))
    );
  };

  const acceptSuggestion = (id: string) => {
    const sel = suggestions.find((s) => s.id === id);
    if (!sel) return;
    // Filter out idle players from teams before creating the queue
    const filteredTeams = sel.teams.map((t) => ({
      ...t,
      players: t.players.filter((p) => {
        const player = players.find((x) => x.id === p.id) || p;
        return !player.idle;
      }),
    }));
    addQueue({
      name: QUEUE_PREFIX + " " + (queues.length + 1),
      teams: filteredTeams,
    });
    filteredTeams.forEach((t) =>
      t.players.forEach((p) =>
        updatePlayer({ ...p, status: PLAYER_STATUS.QUEUED as Player["status"] })
      )
    );
    setSuggestions((prev) => prev.filter((s) => s.id !== id));
    showSnackbar("Match queued", "success");
  };

  const closeSuggestions = () => setSuggestions([]);

  return (
    <View className="p-8 pt-20 h-full bg-white">
      <View>
        <View className="flex-row items-center mb-4">
          <Searchbar
            placeholder="Search player..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            underlineColorAndroid="transparent"
            style={[styles.searchBar, { flex: 1, marginBottom: 0 }]}
          />
          <MaterialCommunityIcons
            name={
              playerFilter === "all" ? "filter-outline" : "filter-plus-outline"
            }
            size={28}
            color={
              playerFilter === "all" ? colors.onSurfaceVariant : colors.primary
            }
            style={{ marginLeft: 8 }}
            onPress={showPlayerFilters}
          />
        </View>

        {multiSelectMode && (
          <View className="flex-row items-center mb-3 justify-between bg-slate-50 px-2 py-1">
            <Text className="font-bold text-base">
              {selectedPlayers.length} player
              {selectedPlayers.length > 1 ? "s" : ""} selected
            </Text>
            <View className="flex-row gap-1 ml-auto">
              <IconButton
                icon={() => (
                  <FontAwesome6
                    name="user-gear"
                    size={22}
                    color={colors.onSurfaceVariant}
                  />
                )}
                onPress={showMultiSelectActions}
                style={{ margin: 0 }}
                accessibilityLabel="Actions"
              />
              <IconButton
                icon={() => (
                  <MaterialCommunityIcons
                    name="check-bold"
                    size={22}
                    color={colors.onSurfaceVariant}
                  />
                )}
                onPress={exitMultiSelect}
                style={{ margin: 0 }}
                accessibilityLabel="Done"
              />
            </View>
          </View>
        )}

        {filteredPlayers.length > 0 && (
          <ScrollView className="mb-36">
            <List.Section>
              {filteredPlayers.map((p, i) => {
                const isSelected = selectedPlayers.some((sp) => sp.id === p.id);
                return (
                  <List.Item
                    key={i}
                    title={p.name}
                    description={() => (
                      <View className="flex-row flex-wrap gap-3">
                        <View style={{ flex: 5 }}>
                          <Text variant="labelSmall">Level: {p.level}</Text>
                          <Text variant="labelSmall">
                            Matches: {p.wins}/{p.matches}
                          </Text>
                        </View>
                        <View style={{ flex: 5 }}>
                          <Text variant="labelSmall">
                            Status:{" "}
                            {p.idle
                              ? "Idle"
                              : p.status ?? PLAYER_STATUS.WAITING}
                          </Text>
                          <Text variant="labelSmall">
                            Last Played:{" "}
                            {getMinutesSinceLastPlayed(p.lastPlayed)}
                          </Text>
                        </View>
                      </View>
                    )}
                    descriptionStyle={{ fontSize: 12 }}
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon={({ size, color }) => (
                          <FontAwesome5
                            name="user-alt"
                            size={size}
                            color={color}
                          />
                        )}
                      />
                    )}
                    onPress={() => showPlayerActions(p)}
                    onLongPress={() => onLongPressPlayer(p)}
                    style={
                      multiSelectMode && isSelected
                        ? [
                            styles.player,
                            { borderWidth: 2, borderColor: "#d1d5db" },
                          ]
                        : styles.player
                    }
                    titleStyle={{ fontSize: 18 }}
                  />
                );
              })}
            </List.Section>
          </ScrollView>
        )}

        {!filteredPlayers.length && (
          <View className="pt-10 items-center">
            <Text>No players available.</Text>
          </View>
        )}
      </View>

      {playerFilter !== PLAYER_STATUS.WAITING && (
        <View className="absolute bottom-[20px] left-0 right-0 items-center z-10">
          <FAB
            variant="primary"
            icon="plus"
            size="small"
            onPress={() => toggleAddModal(true)}
          />
        </View>
      )}

      {playerFilter === PLAYER_STATUS.WAITING && (
        <View className="absolute bottom-[20px] left-0 right-0 items-center z-10">
          <FAB
            variant="primary"
            icon={() => (
              <Ionicons name="dice-outline" size={24} color="white" />
            )}
            size="small"
            onPress={handleGenerateSuggestions}
            accessibilityLabel="Generate match suggestions"
          />
        </View>
      )}

      <PlayerForm
        mode="add"
        show={showAddModal}
        onDismiss={() => toggleAddModal(false)}
        onSubmit={handleAddPlayer}
      />

      <PlayerForm
        mode="edit"
        show={showEditModal}
        onDismiss={() => setShowEditModal(false)}
        player={selectedPlayer || null}
        onSubmit={handleUpdatePlayer}
      />

      {/* Queue selection modal */}
      {queues.length > 0 && (
        <SelectModal
          label="Select a queue to add player"
          data={queues
            .filter(
              (q) =>
                q.isActive &&
                q.teams &&
                q.teams.some((team) => team.players.length < 2)
            )
            .map((x) => ({ label: x.name!, value: x.id! }))}
          saveButtonText="Queue"
          onSave={(selected: string) => onQueueSelected(selected)}
        />
      )}

      {/* Player filter modal */}
      {showFilterModal && (
        <SelectModal
          label="Filter Players"
          data={PLAYER_FILTER_OPTIONS}
          defaultSelected={playerFilter}
          visible={showFilterModal}
          onSave={(selected: string) => {
            setPlayerFilter(selected);
            setShowFilterModal(false);
          }}
          saveButtonText="Apply"
          onCancel={() => setShowFilterModal(false)}
        />
      )}

      <ConfirmationModal
        visible={showDeleteConfirm}
        title="Confirmation"
        message="This will delete the selected players data. Are you sure you want to continue?"
        confirmText="Proceed"
        cancelText="Cancel"
        onConfirm={confirmDeletePlayers}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      <BottomSheetAction ref={bottomSheetRef}>
        {!multiSelectMode && selectedPlayer && (
          <View className="flex-row items-center px-3">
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
                />
              )}
              titleStyle={styles.listItemTitle}
              titleNumberOfLines={1}
              className="py-0 px-2 min-h-10 h-10"
              contentStyle={styles.listItemContent}
            />
          ) : (
            <List.Item
              key={i}
              title={p.label}
              onPress={() => {
                onSelectAction(p.value);
                bottomSheetRef.current?.close();
              }}
              titleStyle={styles.listItemTitle}
              titleNumberOfLines={1}
              className="py-0 p-2 min-h-10 h-10"
              contentStyle={styles.listItemContent}
            />
          )
        )}
      </BottomSheetAction>
      <MatchSuggestionModal
        visible={suggestions.length > 0}
        suggestions={suggestions}
        onCancel={closeSuggestions}
        onAcceptSuggestion={acceptSuggestion}
      />
      <PlayerHistoryModal
        visible={showHistoryModal}
        player={historyPlayer}
        matches={matches
          .filter((m) =>
            m.teams.some((t) =>
              t.players.some((p) => p.id === historyPlayer?.id)
            )
          )
          .sort((a, b) => {
            // Sort by completedAt descending (newest first)
            const aDate = a.completedAt ? new Date(a.completedAt).getTime() : 0;
            const bDate = b.completedAt ? new Date(b.completedAt).getTime() : 0;
            return bDate - aDate;
          })}
        onClose={() => setShowHistoryModal(false)}
      />
    </View>
  );
}
const useStyles = () =>
  StyleSheet.create({
    searchBar: {
      backgroundColor: "#f1f2f6",
      marginBottom: 20,
    },
    player: {
      paddingVertical: 5,
      paddingRight: 5,
      borderRadius: 5,
      marginBottom: 10,
      backgroundColor: "#f1f2f6",
    },
    whiteText: {
      color: "white",
    },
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
