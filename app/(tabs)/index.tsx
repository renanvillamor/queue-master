import { PLAYER_STATUS, PlayerStatus, TEAM_COLORS } from "@/app.constants";
import { useOrientation } from "@/hooks/useOrientation";
import { Court } from "@/models/Court";
import { Team } from "@/models/Team";
import useCourtStore from "@/stores/useCourtStore";
import useGenericModalStore from "@/stores/useGenericModalStore";
import { useMatchStore } from "@/stores/useMatchStore";
import usePlayerStore from "@/stores/usePlayerStore";
import useQueueStore from "@/stores/useQueueStore";
import useSettingsStore from "@/stores/useSettingsStore";
import useSnackbarStore from "@/stores/useSnackbarStore";
import { FontAwesome5 } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import moment from "moment";
import { useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import {
  Avatar,
  Badge,
  Button,
  Card,
  FAB,
  IconButton,
  List,
} from "react-native-paper";
import CourtAction from "../components/court/court-action";
import ConfirmationModal from "../components/modals/confirmation-modal";
import SelectModal from "../components/modals/select-modal";
import TextInputModal from "../components/modals/text-input-modal";

export default function CourtScreen() {
  const [selectedCourt, setSelectedCourt] = useState<Court>();
  const [showSelectCourtModal, setShowSelectCourtModal] = useState(false);
  const [emptyCourts, setEmptyCourts] = useState<Court[]>([]);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [timeMode, setTimeMode] = useState<"start" | "end">("start");
  const [tempTime, setTempTime] = useState<Date | undefined>(undefined);

  // State for win team selection
  const [showWinModal, setShowWinModal] = useState(false);
  const [winTeams, setWinTeams] = useState<Team[]>([]);
  const [pendingCourt, setPendingCourt] = useState<Court | null>(null);

  // State for moving next active queue confirmation
  const [showMoveQueueConfirm, setShowMoveQueueConfirm] = useState(false);
  const [pendingMoveCourt, setPendingMoveCourt] = useState<Court | null>(null);
  const [nextQueuePlayers, setNextQueuePlayers] = useState<string>("");

  const { isLandscape } = useOrientation();
  const columnsPerRow = useSettingsStore((x) => x.columnsPerRow);

  const toggleTextInputModal = useGenericModalStore(
    (x) => x.toggleTextInputModal,
  );
  const showSnackbar = useSnackbarStore((x) => x.showSnackbar);
  const courts = useCourtStore((x) => x.courts);
  const addCourt = useCourtStore((x) => x.addCourt);
  const resetCourt = useCourtStore((x) => x.resetCourt);
  const updateCourtTime = useCourtStore((x) => x.updateCourtTime);
  const incrementShuttleUsed = useCourtStore((x) => x.incrementShuttleUsed);

  const updatePlayer = usePlayerStore((x) => x.updatePlayer);

  const matchStore = useMatchStore();

  const initialRef: any = null;
  const bottomSheetRef = useRef(initialRef);
  // Determine if there is at least one empty court (all teams have zero players)
  const hasEmptyCourt = courts.some(
    (court) =>
      court.teams &&
      court.teams.length > 0 &&
      court.teams.every((team) => team.players.length === 0),
  );

  const actions = [
    { label: "Set Time", value: "setTime" },
    { label: "Add Shuttlecock", value: "addShuttle" },
    ...(hasEmptyCourt ? [{ label: "Change Court", value: "changeCourt" }] : []),
    { label: "Back to Queue", value: "backToQueue" },
    { label: "Remove", value: "remove" },
  ];

  const onAddCourt = (name: string) => {
    const duplicate = courts.find((x) => x.name == name);

    if (duplicate) {
      showSnackbar("Duplicate court name", "error");
    } else {
      addCourt({ name });
    }
    toggleTextInputModal(false);
  };

  const completeGame = (court: Court) => {
    // Show win team selection modal
    setPendingCourt(court);
    setWinTeams(court.teams ?? []);
    setShowWinModal(true);
  };

  const moveNextActiveQueueToCourt = (court: Court) => {
    // Only show confirmation if there is an active auto-assign queue
    const queues = useQueueStore.getState().queues;
    const autoStartQueue = queues.find(
      (q) =>
        q.isActive &&
        q.autoStart &&
        q.teams &&
        q.teams.length > 0 &&
        q.teams.every((team) => team.players.length === 2),
    );
    if (autoStartQueue) {
      // build player list string like: "Alice & Bob vs Carol & Dan"
      try {
        const playersText = (autoStartQueue.teams ?? [])
          .map((team) => (team.players ?? []).map((p) => p.name).join(" & "))
          .join("  VERSUS  ");
        setNextQueuePlayers(playersText);
      } catch {
        setNextQueuePlayers("");
      }
      setPendingMoveCourt(court);
      setShowMoveQueueConfirm(true);
    }
  };

  // Handles win team selection and updates scores
  const handleWinTeamSelection = (selected: string) => {
    const teamIdx = parseInt(selected, 10);
    const winningTeam = winTeams[teamIdx];
    updateWinningPlayers(winningTeam);
    if (pendingCourt && pendingCourt.id) {
      const winnerIndex = (pendingCourt.teams ?? []).findIndex(
        (t) => t === winningTeam,
      );
      matchStore.addMatch(
        pendingCourt.id,
        pendingCourt.teams ?? [],
        pendingCourt.shuttleUsed ?? 0,
        winnerIndex >= 0 ? winnerIndex : undefined,
      );
      resetCourt(pendingCourt.id);
      moveNextActiveQueueToCourt(pendingCourt!);
    }
    setShowWinModal(false);
    setPendingCourt(null);
  };

  // Update only winning team's players
  const updateWinningPlayers = (winningTeam: Team) => {
    const now = new Date();

    // Update winning team players
    winningTeam.players.forEach((player) => {
      updatePlayer({
        ...player,
        status: PLAYER_STATUS.WAITING as PlayerStatus,
        wins: (player.wins ?? 0) + 1,
        matches: (player.matches ?? 0) + 1,
        lastPlayed: now,
      });
    });

    // Update losing team players
    winTeams
      .filter((team) => team !== winningTeam)
      .forEach((team) => {
        team.players.forEach((player) => {
          updatePlayer({
            ...player,
            status: PLAYER_STATUS.WAITING as PlayerStatus,
            matches: (player.matches ?? 0) + 1,
            lastPlayed: now,
          });
        });
      });
  };

  const proceedMoveNextActiveQueueToCourt = () => {
    if (pendingMoveCourt) {
      const queues = useQueueStore.getState().queues;
      const autoStartQueue = queues.find(
        (q) =>
          q.isActive &&
          q.autoStart &&
          q.teams &&
          q.teams.length > 0 &&
          q.teams.every((team) => team.players.length === 2),
      );
      if (autoStartQueue) {
        useCourtStore
          .getState()
          .addQueueToCourt(pendingMoveCourt.id!, autoStartQueue);

        // Update player status to PLAYING
        const players =
          autoStartQueue.teams?.flatMap((team) => team.players) ?? [];
        players.forEach((player) => {
          updatePlayer({
            ...player,
            status: PLAYER_STATUS.PLAYING as PlayerStatus,
          });
        });

        if (autoStartQueue.id) {
          useQueueStore.getState().removeQueue(autoStartQueue.id);
        }
        showSnackbar(
          `Queue '${autoStartQueue.name}' auto-assigned to ${pendingMoveCourt.name}`,
          "success",
        );
      }
    }
    setShowMoveQueueConfirm(false);
    setPendingMoveCourt(null);
    setNextQueuePlayers("");
  };

  const showActions = (court: Court) => {
    setSelectedCourt(court);
    bottomSheetRef.current?.open();
  };

  const changeCourt = () => {
    if (!selectedCourt) return;
    // Find all empty courts except the current one
    const availableEmptyCourts = courts.filter(
      (court) =>
        court.id !== selectedCourt.id &&
        court.teams &&
        court.teams.length > 0 &&
        court.teams.every((team) => team.players.length === 0),
    );
    if (availableEmptyCourts.length === 1) {
      // Auto-move players to the only empty court
      movePlayersToCourt(selectedCourt, availableEmptyCourts[0]);
    } else if (availableEmptyCourts.length > 1) {
      setEmptyCourts(availableEmptyCourts);
      setShowSelectCourtModal(true);
    } else {
      showSnackbar("No empty court available to move players.", "error");
    }
  };

  const movePlayersToCourt = (fromCourt: Court, toCourt: Court) => {
    // Move all teams/players from fromCourt to toCourt using addQueueToCourt
    useCourtStore
      .getState()
      .addQueueToCourt(toCourt.id!, { teams: fromCourt.teams ?? [] });
    // Clear teams from the fromCourt
    useCourtStore.getState().resetCourt(fromCourt.id!);
    setShowSelectCourtModal(false);
    setSelectedCourt(undefined);
    showSnackbar(`Players moved to ${toCourt.name}`, "success");
  };

  const setTime = () => {
    setTimeMode("start");
    // Always set default to 1:00 PM when opening picker
    const defaultTime = new Date();
    defaultTime.setHours(13, 0, 0, 0); // 1:00 PM
    setTempTime(defaultTime);
    setShowTimePicker(true);
  };

  const onTimeChange = (event: any, selectedDate?: Date) => {
    if (event.type === "dismissed") {
      setShowTimePicker(false);
      setTimeMode("start");
      return;
    }
    if (selectedDate) {
      if (timeMode === "start") {
        setTempTime(selectedDate);
        setTimeMode("end");
        // Re-open picker for end time
        setTimeout(() => setShowTimePicker(true), 100);
        setShowTimePicker(false);
      } else {
        // Save both start and end time to the selected court using store function
        if (selectedCourt && tempTime) {
          updateCourtTime(selectedCourt.id!, tempTime, selectedDate);
          setSelectedCourt({
            ...selectedCourt,
            timeStart: tempTime,
            timeEnd: selectedDate,
          });
        }
        setShowTimePicker(false);
        setTimeMode("start");
      }
    }
  };

  const backToQueue = () => {
    if (selectedCourt) {
      const queueId = selectedCourt.queueId;
      if (queueId) {
        // Move teams back to the existing queue by updating its teams
        useQueueStore.getState().updateQueue({
          id: queueId,
          teams: selectedCourt.teams ?? [],
          isActive: true,
        });
        // Ensure all players on this court are no longer marked as PLAYING
        // since they are being moved back to the queue.
        (selectedCourt.teams ?? []).forEach((team) => {
          team.players.forEach((player) => {
            updatePlayer({
              ...player,
              status: PLAYER_STATUS.QUEUED as PlayerStatus,
            });
          });
        });
        resetCourt(selectedCourt.id!);
        setSelectedCourt(undefined);
        showSnackbar("Court teams moved back to queue", "success");
      } else {
        showSnackbar("No queueId found for this court", "error");
      }
    } else {
      showSnackbar("No court selected", "error");
    }
  };

  const onSelectAction = (action: string) => {
    switch (action) {
      case "setTime":
        setTime();
        break;
      case "addShuttle":
        addShuttle();
        break;
      case "backToQueue":
        backToQueue();
        break;
      case "changeCourt":
        changeCourt();
        break;
      case "remove":
        removeCourt();
        break;
      default:
        break;
    }
  };

  const addShuttle = () => {
    if (selectedCourt) {
      incrementShuttleUsed(selectedCourt.id!);
      // Update selectedCourt state to reflect the change
      const updatedCourt = courts.find((c) => c.id === selectedCourt.id);
      if (updatedCourt) setSelectedCourt({ ...updatedCourt });
    }
  };

  const formatTime = (date: Date) => {
    if (!date) return "";
    return moment(date).format("hh:mm A");
  };

  const removeCourt = () => {
    if (!selectedCourt) {
      showSnackbar("No court selected", "error");
      return;
    }
    // Check if court is empty (all teams have no players)
    const isEmpty =
      selectedCourt.teams?.length &&
      selectedCourt.teams.every((team) => team.players.length === 0);
    if (!isEmpty) {
      showSnackbar("Court must be empty to delete.", "error");
      return;
    }
    // Show confirmation modal
    setShowDeleteConfirm(true);
  };

  // State for delete confirmation modal
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Handler for confirming court deletion
  const handleDeleteCourt = () => {
    if (selectedCourt && selectedCourt.id) {
      useCourtStore.getState().removeCourt(selectedCourt.id);
      showSnackbar("Court deleted successfully.", "success");
      setSelectedCourt(undefined);
    }
    setShowDeleteConfirm(false);
  };

  return (
    <View className="p-8 h-full bg-white">
      {courts.length > 0 && (
        <ScrollView
          contentContainerStyle={
            isLandscape ? { flexDirection: "row", flexWrap: "wrap" } : undefined
          }
        >
          {courts.map((c, i) => (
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
                  padding: 8,
                  borderRadius: 5,
                }}
              >
                <Card.Title
                  title={c.name}
                  subtitle={`${
                    c.timeStart && c.timeEnd
                      ? formatTime(c.timeStart) + " - " + formatTime(c.timeEnd)
                      : ""
                  }`}
                  left={(props) => (
                    <View className="relative">
                      <Avatar.Icon {...props} icon="badminton" />
                      {c.shuttleUsed != undefined && (
                        <Badge
                          className="absolute -top-0.5 -right-0.5 font-bold"
                          style={{
                            backgroundColor: "#ffb703",
                            color: "#023047",
                          }}
                          size={16}
                        >
                          {c.shuttleUsed ?? 0}
                        </Badge>
                      )}
                    </View>
                  )}
                  right={(props) => (
                    <IconButton
                      {...props}
                      icon="dots-vertical"
                      onPress={() => showActions(c)}
                    />
                  )}
                  titleVariant="titleLarge"
                ></Card.Title>
                <Card.Content
                  className="flex flex-row gap-2"
                  style={{ minHeight: 120 }}
                >
                  {c.teams?.some((t) => t.players.length > 0) &&
                    c.teams.map((t, ti) => (
                      <List.Section key={`${i}-${ti}`} className="w-1/2">
                        {t.players.map((p, pi) => (
                          <List.Item
                            key={`${ti}-${pi}`}
                            title={p.name}
                            left={(props) => (
                              <List.Icon
                                {...props}
                                icon={({ size, color }) => {
                                  const teamColor = TEAM_COLORS?.[ti] || color;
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
                          />
                        ))}
                      </List.Section>
                    ))}

                  {(!c.teams?.length ||
                    c.teams.every((t) => t.players.length === 0)) && (
                    <View className="flex-row justify-center align-center py-5">
                      <Text>No players available in this court.</Text>
                    </View>
                  )}
                </Card.Content>
                <Card.Actions>
                  <Button
                    mode="contained"
                    className="w-full"
                    disabled={!c.teams?.every((x) => x.players.length > 0)}
                    onPress={() => completeGame(c)}
                  >
                    DONE
                  </Button>
                </Card.Actions>
              </Card>
            </View>
          ))}
        </ScrollView>
      )}

      {courts.length == 0 && (
        <View className="flex-row justify-center items-center h-full">
          <Text>No courts available.</Text>
        </View>
      )}

      <View className="absolute bottom-[20px] left-0 right-0 items-center z-10">
        <FAB
          icon="plus"
          size="small"
          onPress={() => toggleTextInputModal(true)}
        />
      </View>

      <TextInputModal
        key={courts.length}
        label="Court Name"
        defaultValue={"Court " + (courts.length + 1)}
        onSave={onAddCourt}
        saveButtonText="ADD"
      />

      <CourtAction
        ref={bottomSheetRef}
        actions={actions}
        onSelect={onSelectAction}
      />

      {showTimePicker && (
        <DateTimePicker
          value={tempTime || new Date()}
          mode="time"
          is24Hour={false}
          display="default"
          onChange={onTimeChange}
        />
      )}

      {/* Select Modal for empty courts */}
      {showSelectCourtModal && (
        <SelectModal
          label="Select court to move players"
          data={emptyCourts.map((court) => ({
            label: court.name,
            value: court.id!,
          }))}
          visible={showSelectCourtModal}
          onSave={(courtId: string) => {
            const toCourt = courts.find((c) => c.id === courtId);
            if (toCourt && selectedCourt) {
              movePlayersToCourt(selectedCourt, toCourt);
            }
            setShowSelectCourtModal(false);
          }}
          saveButtonText="Move"
          onCancel={() => setShowSelectCourtModal(false)}
        />
      )}

      {showDeleteConfirm && (
        <ConfirmationModal
          visible={showDeleteConfirm}
          title="Remove Court"
          message={`Are you sure you want to remove '${selectedCourt?.name}'? This action cannot be undone.`}
          confirmText="Remove"
          cancelText="Cancel"
          onConfirm={handleDeleteCourt}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}

      {/* Win Team Selection Modal */}
      {showWinModal && (
        <SelectModal
          label="Select Winning Team"
          data={winTeams.map((team, idx) => ({
            label: `Team ${idx + 1} (${team.players
              .map((x) => x.name)
              .join(" & ")})`,
            value: idx.toString(),
          }))}
          visible={showWinModal}
          onSave={handleWinTeamSelection}
          saveButtonText="Confirm"
          onCancel={() => {
            setShowWinModal(false);
            setPendingCourt(null);
          }}
        />
      )}

      {/* Confirmation Modal for moving next active queue */}
      {showMoveQueueConfirm && (
        <ConfirmationModal
          visible={showMoveQueueConfirm}
          title="Move Queue"
          message={
            nextQueuePlayers
              ? `Do you want to move the next active queue to this court?\n\n${nextQueuePlayers}`
              : "Do you want to move the next active queue to this court?"
          }
          confirmText="Yes"
          cancelText="No"
          onConfirm={proceedMoveNextActiveQueueToCourt}
          onCancel={() => {
            setShowMoveQueueConfirm(false);
            setPendingMoveCourt(null);
            setNextQueuePlayers("");
          }}
        />
      )}
    </View>
  );
}
