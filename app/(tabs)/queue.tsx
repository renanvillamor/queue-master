import {
  PLAYER_STATUS,
  PlayerStatus,
  QUEUE_PREFIX,
  TEAM_COLORS,
} from "@/app.constants";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useOrientation } from "@/hooks/useOrientation";
import { Player } from "@/models/Player";
import { Queue } from "@/models/Queue";
import { getOpenTeams } from "@/shared/utils";
import useCourtStore from "@/stores/useCourtStore";
import useGenericModalStore from "@/stores/useGenericModalStore";
import { useMatchStore } from "@/stores/useMatchStore";
import usePlayerStore from "@/stores/usePlayerStore";
import useQueueStore from "@/stores/useQueueStore";
import useSettingsStore from "@/stores/useSettingsStore";
import useSnackbarStore from "@/stores/useSnackbarStore";
import { FontAwesome5, FontAwesome6 } from "@expo/vector-icons";
import _ from "lodash";
import { useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Badge, Button, Card, FAB, IconButton, List } from "react-native-paper";
import ConfirmationModal from "../components/modals/confirmation-modal";
import SelectModal from "../components/modals/select-modal";
import PlayerHistoryModal from "../components/player/player-history-modal";
import QueueAction from "../components/queue/queue-action";
import QueuePlayerAction from "../components/queue/queue-player-action";

export default function QueueScreen() {
  const [selectedQueue, setSelectedQueue] = useState<Queue>();
  const [showNoCourtConfirm, setShowNoCourtConfirm] = useState(false);

  const addCourt = useCourtStore((x) => x.addCourt);

  const queueActionRef = useRef<any>(null);
  const playerActionRef = useRef<any>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [swapCandidates, setSwapCandidates] = useState<Player[]>([]);
  const [showRemovePlayerConfirm, setShowRemovePlayerConfirm] = useState(false);

  const matches = useMatchStore((x) => x.matches);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const showSnackbar = useSnackbarStore((x) => x.showSnackbar);
  const toggleSelectModal = useGenericModalStore(
    (state) => state.toggleSelectModal,
  );

  const queues = useQueueStore((x) => x.queues);
  const addQueue = useQueueStore((x) => x.addQueue);
  const resetQueue = useQueueStore((x) => x.resetQueue);
  const removeQueue = useQueueStore((x) => x.removeQueue);

  const courts = useCourtStore((x) => x.courts);
  const addQueueToCourt = useCourtStore((x) => x.addQueueToCourt);

  const updatePlayer = usePlayerStore((x) => x.updatePlayer);
  const onAddQueue = () => {
    addQueue({
      name: QUEUE_PREFIX + " " + (queues.length + 1),
    });
  };

  const selectCourt = (queue: Queue) => {
    const availableCourts = courts.filter(
      (court) =>
        court.teams && court.teams.some((team) => team.players.length === 0),
    );

    if (courts.length === 0) {
      setSelectedQueue(queue);
      setShowNoCourtConfirm(true);
      return;
    }

    if (availableCourts.length === 0) {
      showSnackbar("No courts available", "error");
      return;
    }

    setSelectedQueue(queue);
    if (availableCourts.length === 1) {
      startGame(availableCourts[0].id as string, queue);
      return;
    }

    toggleSelectModal(true);
  };

  // Handler for confirming auto-create court
  const handleAutoCreateCourt = () => {
    setShowNoCourtConfirm(false);
    // Auto-create a court with default name
    const newCourtName = `Court ${courts.length + 1}`;
    addCourt({ name: newCourtName });
    // After creating, try to select again
    setTimeout(() => {
      // Find the new court
      const updatedCourts = useCourtStore.getState().courts;
      const newCourt = updatedCourts[updatedCourts.length - 1];
      if (selectedQueue && newCourt) {
        startGame(newCourt.id!, selectedQueue);
      }
      setSelectedQueue(undefined);
    }, 100);
  };

  const handleCancelAutoCreateCourt = () => {
    setShowNoCourtConfirm(false);
    setSelectedQueue(undefined);
  };

  const startGame = (courtId: string, queue: Queue) => {
    addQueueToCourt(courtId, queue as Queue);
    updatePlayers(queue);
    removeQueue(queue.id as string);
    setSelectedQueue(undefined);
    toggleSelectModal(false);
  };

  const updatePlayers = (queue: Queue) => {
    const players = _.flatten(queue.teams!.map((x) => x.players));

    players.forEach((x) => {
      updatePlayer({
        ...x,
        status: PLAYER_STATUS.PLAYING as PlayerStatus,
      });
    });
  };

  // Handler for swapping players between teams
  const handleSwapPlayers = (selectedId: string) => {
    const swapPlayer = swapCandidates.find((p) => p.id === selectedId);
    if (selectedQueue && selectedPlayer && swapPlayer) {
      swapPlayersBetweenTeams(selectedQueue, selectedPlayer, swapPlayer);
    }
    setShowSwapModal(false);
    setSelectedPlayer(null);
  };

  const queueActions = [
    // { label: "Manage Queue", value: "manage" },
    { label: "Clear Queue", value: "clear" },
    {
      label: "Auto Assign",
      value: "auto-assign",
      isSwitch: true,
      switchValue: selectedQueue?.autoStart ?? false,
      onSwitchChange: (value: boolean) => {
        if (selectedQueue) {
          const updatedQueue = { ...selectedQueue, autoStart: value };
          setSelectedQueue(updatedQueue);
          useQueueStore.getState().updateQueue(updatedQueue);
        }
      },
    },
    // Only show Remove Queue if all teams have no players
    ...(selectedQueue?.teams?.every((team) => team.players.length === 0)
      ? [{ label: "Remove Queue", value: "remove" }]
      : []),
  ];

  const playerActions = [
    { label: "Change Team", value: "change-team" },
    { label: "View Match History", value: "view-match-history" },
    { label: "Remove Player", value: "remove-player" },
  ];

  const onQueueAction = (action: string) => {
    if (action === "clear") {
      if (selectedQueue) {
        resetQueue(selectedQueue.id as string);
        // Reset all players in this queue to WAITING
        selectedQueue.teams?.forEach((team) => {
          team.players.forEach((player) => {
            updatePlayer({
              ...player,
              status: PLAYER_STATUS.WAITING as PlayerStatus,
            });
          });
        });
      } else {
        showSnackbar("No queue selected", "error");
      }
      setSelectedQueue(undefined);
    } else if (action === "auto-assign") {
      setSelectedQueue(undefined);
    } else if (action === "remove") {
      if (selectedQueue) {
        removeQueue(selectedQueue.id as string);
        setSelectedQueue(undefined);
      } else {
        showSnackbar("No queue selected", "error");
      }
    }
  };

  const showPlayerActions = (queue: Queue, player: Player) => {
    setSelectedPlayer(player);
    setSelectedQueue(queue);
    playerActionRef.current?.open();
  };

  const onPlayerAction = (action: string) => {
    if (action === "change-team") {
      changeTeam();
    } else if (action === "view-match-history") {
      setShowHistoryModal(true);
    } else if (action === "remove-player") {
      removePlayer();
    }
  };

  const changeTeam = () => {
    if (selectedQueue && selectedPlayer) {
      const openTeams = getOpenTeams(selectedQueue);
      if (openTeams.length === 1) {
        movePlayerToTeam(selectedQueue, selectedPlayer, openTeams[0]);
        setSelectedPlayer(null);
      } else if (openTeams.length > 1) {
        toggleSelectModal(true);
      } else {
        // No open teams, allow swap with opposing team
        const currentTeam = selectedQueue.teams?.find((t) =>
          t.players.some((p) => p.id === selectedPlayer.id),
        );
        const opposingTeam = selectedQueue.teams?.find(
          (t) => t !== currentTeam,
        );
        if (opposingTeam && opposingTeam.players.length > 0) {
          setSwapCandidates(opposingTeam.players);
          setShowSwapModal(true);
        } else {
          showSnackbar("No open teams or swap candidates available", "error");
          setSelectedPlayer(null);
        }
      }
    }
  };

  const movePlayerToTeam = (queue: Queue, player: Player, team: any) => {
    useQueueStore
      .getState()
      .movePlayerToTeam(queue.id as string, player, team.name);
    updatePlayer({ ...player, status: PLAYER_STATUS.QUEUED as PlayerStatus });
  };

  const swapPlayersBetweenTeams = (
    queue: Queue,
    playerA: Player,
    playerB: Player,
  ) => {
    useQueueStore
      .getState()
      .swapPlayersBetweenTeams(
        queue.id as string,
        playerA.id as string,
        playerB.id as string,
      );
    updatePlayer({ ...playerA, status: PLAYER_STATUS.QUEUED as PlayerStatus });
    updatePlayer({ ...playerB, status: PLAYER_STATUS.QUEUED as PlayerStatus });
  };

  const removePlayer = () => {
    setShowRemovePlayerConfirm(true);
  };

  const handleRemovePlayerConfirmed = () => {
    if (selectedPlayer) {
      useQueueStore
        .getState()
        .removePlayerFromQueue(
          selectedQueue?.id as string,
          selectedPlayer.id as string,
        );
      updatePlayer({
        ...selectedPlayer,
        status: PLAYER_STATUS.WAITING as PlayerStatus,
      });
      setSelectedPlayer(null);
    }
    setShowRemovePlayerConfirm(false);
  };

  const { colors } = useAppTheme();
  const { isLandscape } = useOrientation();
  const columnsPerRow = useSettingsStore((x) => x.columnsPerRow);

  return (
    <View className="p-8 h-full bg-white">
      {queues && queues.filter((q) => q.isActive).length > 0 && (
        <ScrollView
          contentContainerStyle={
            isLandscape ? { flexDirection: "row", flexWrap: "wrap" } : undefined
          }
        >
          {queues
            .filter((q) => q.isActive)
            .map((q, i) => (
              <View
                key={i}
                style={[
                  isLandscape
                    ? {
                        width: `${100 / columnsPerRow}%` as `${number}%`,
                        paddingHorizontal: 4,
                      }
                    : {},
                ]}
              >
                <Card
                  className="mb-4"
                  contentStyle={{
                    // backgroundColor: colors[i],
                    padding: 8,
                    borderRadius: 5,
                  }}
                >
                  <Card.Title
                    title={q.name}
                    left={() => (
                      <View className="relative w-10 h-10">
                        <FontAwesome6
                          name="cubes-stacked"
                          size={40}
                          color={colors.brandPrimary}
                        />
                        {q.autoStart && (
                          <Badge
                            className="absolute -top-0.5 -right-0.5 font-bold"
                            style={{
                              backgroundColor: "#ffb703",
                              color: "#023047",
                            }}
                            size={16}
                          >
                            A
                          </Badge>
                        )}
                      </View>
                    )}
                    right={(props) => (
                      <IconButton
                        {...props}
                        icon="dots-vertical"
                        onPress={() => {
                          setSelectedQueue(q);
                          queueActionRef.current?.open();
                        }}
                      />
                    )}
                    titleVariant="titleLarge"
                  ></Card.Title>
                  <Card.Content
                    className="flex flex-row gap-2"
                    style={{ minHeight: 120 }}
                  >
                    {q.teams?.length &&
                      q.teams.map((t, ti) =>
                        t.players.length > 0 ? (
                          <List.Section key={`${i}-${ti}`} className="w-1/2">
                            {t.players.map((p, pi) => (
                              <List.Item
                                key={`${ti}-${pi}`}
                                title={p.name}
                                left={(props) => (
                                  <List.Icon
                                    {...props}
                                    icon={({ size, color }) => {
                                      const teamColor =
                                        TEAM_COLORS?.[ti] || color;
                                      return (
                                        <FontAwesome5
                                          name="user-alt"
                                          size={size}
                                          color={teamColor}
                                        />
                                      );
                                    }}
                                  />
                                )}
                                onPress={() => showPlayerActions(q, p)}
                              />
                            ))}
                          </List.Section>
                        ) : null,
                      )}

                    {/* Show this only when both teams have no players */}
                    {q.teams?.every((t) => t.players.length === 0) && (
                      <View className="flex-row justify-center align-center py-5">
                        <Text>No players available in this queue.</Text>
                      </View>
                    )}
                  </Card.Content>
                  <Card.Actions>
                    <Button
                      mode="contained"
                      className="w-full"
                      disabled={!q.teams?.every((x) => x.players.length > 0)}
                      onPress={() => selectCourt(q)}
                      uppercase
                    >
                      Move to court
                    </Button>
                  </Card.Actions>
                </Card>
              </View>
            ))}
        </ScrollView>
      )}

      {(!queues || queues.filter((q) => q.isActive).length === 0) && (
        <View className="flex-row justify-center items-center h-full">
          <Text>No queues available.</Text>
        </View>
      )}

      <View className="absolute bottom-[20px] left-0 right-0 items-center z-10">
        <FAB icon="plus" size="small" onPress={onAddQueue} />
      </View>

      {courts.length > 0 && (
        <SelectModal
          label="Select court"
          data={courts
            .filter(
              (court) =>
                court.teams &&
                court.teams.some((team) => team.players.length === 0),
            )
            .map((x) => ({ label: x.name, value: x.id! }))}
          saveButtonText="Start"
          onSave={(selected: string) => startGame(selected, selectedQueue!)}
        />
      )}

      <QueueAction
        ref={queueActionRef}
        actions={queueActions}
        onSelectAction={onQueueAction}
      />

      <QueuePlayerAction
        ref={playerActionRef}
        actions={playerActions}
        onPlayerAction={(action: string) => {
          onPlayerAction(action);
          playerActionRef.current?.close();
        }}
      />

      <ConfirmationModal
        visible={showNoCourtConfirm}
        message="No courts available, do you want to auto create one?"
        confirmText="Yes"
        cancelText="No"
        onConfirm={handleAutoCreateCourt}
        onCancel={handleCancelAutoCreateCourt}
      />

      {selectedQueue &&
        selectedPlayer &&
        getOpenTeams(selectedQueue).length > 1 && (
          <SelectModal
            label="Select team to move player"
            data={getOpenTeams(selectedQueue).map((team) => ({
              label: team.name,
              value: team.name,
            }))}
            saveButtonText="Move"
            onSave={(selectedTeamName: string) => {
              const team = selectedQueue.teams?.find(
                (t) => t.name === selectedTeamName,
              );
              if (team) movePlayerToTeam(selectedQueue, selectedPlayer, team);
              setSelectedPlayer(null);
            }}
          />
        )}

      {showSwapModal && (
        <SelectModal
          label="Select a player to swap with"
          data={swapCandidates.map((p) => ({
            label: p.name,
            value: p.id ? p.id : "",
          }))}
          visible={showSwapModal}
          saveButtonText="Swap"
          onSave={handleSwapPlayers}
          onCancel={() => {
            setShowSwapModal(false);
            setSelectedPlayer(null);
          }}
        />
      )}

      {showRemovePlayerConfirm && (
        <ConfirmationModal
          visible={showRemovePlayerConfirm}
          title="Remove Player"
          message="Are you sure you want to remove this player from the queue?"
          confirmText="Yes"
          cancelText="No"
          onConfirm={handleRemovePlayerConfirmed}
          onCancel={() => setShowRemovePlayerConfirm(false)}
        />
      )}

      {showHistoryModal && selectedPlayer && (
        <PlayerHistoryModal
          visible={showHistoryModal}
          player={selectedPlayer}
          matches={matches.filter((m) =>
            m.teams.some((t) =>
              t.players.some((p) => p.id === selectedPlayer.id),
            ),
          )}
          onClose={() => setShowHistoryModal(false)}
        />
      )}
    </View>
  );
}
