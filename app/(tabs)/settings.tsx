import { useAppTheme } from "@/hooks/useAppTheme";
import { RELEASES_PAGE, useGithubRelease } from "@/hooks/useGithubRelease";
import { useOrientation } from "@/hooks/useOrientation";
import { compareVersions } from "@/shared/version";
import resetSession from "@/shared/resetSession";
import useCourtStore from "@/stores/useCourtStore";
import { useMatchStore } from "@/stores/useMatchStore";
import usePlayerStore from "@/stores/usePlayerStore";
import useSettingsStore from "@/stores/useSettingsStore";
import useSnackbarStore from "@/stores/useSnackbarStore";
import useTeamStore from "@/stores/useTeamStore";
import { FontAwesome, FontAwesome6, Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Linking, ScrollView, View } from "react-native";
import {
  ActivityIndicator,
  Card,
  Divider,
  Icon,
  IconButton,
  SegmentedButtons,
  Text,
  TextInput,
} from "react-native-paper";
import ConfirmationModal from "../components/modals/confirmation-modal";
import DonationModal from "../components/modals/donation-modal";
import ScoreboardModal from "../components/modals/scoreboard-modal";
import HelpModal from "../components/settings/help-modal";
import TeamModal from "../components/settings/team-modal";

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const { isLandscape } = useOrientation();
  const columnsPerRow = useSettingsStore((x) => x.columnsPerRow);
  const setColumnsPerRow = useSettingsStore((x) => x.setColumnsPerRow);
  const players = usePlayerStore((state) => state.players);
  const courts = useCourtStore((state) => state.courts);

  const shuttleUsed = useMatchStore((state) => state.getTotalShuttleUsed());

  const { control, handleSubmit, watch, setValue } = useForm({
    defaultValues: {
      playerPerCourt: 4,
      feePerPlayer: 0,
      perHour: 350,
      shuttlePrice: 100,
      shuttleUsed: 0,
      autoQueue: true,
      autoAssign: true,
    },
  });
  const [showScoreboard, setShowScoreboard] = useState(false);

  const feePerPlayer = watch("feePerPlayer");
  const perHour = watch("perHour");
  const shuttlePrice = watch("shuttlePrice");
  const shuttleUsedForm = watch("shuttleUsed");
  const [showConfirm, setShowConfirm] = useState(false);
  const [shuttleUsedOverridden, setShuttleUsedOverridden] = useState(false);

  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showDonationModal, setShowDonationModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const showTeamManagement = () => setShowTeamModal(true);

  const getTotalHours = () => {
    return courts.reduce((sum, court) => {
      if (court.timeStart && court.timeEnd) {
        const start = new Date(court.timeStart).getTime();
        const end = new Date(court.timeEnd).getTime();
        const hours = (end - start) / (1000 * 60 * 60);
        return sum + (hours > 0 ? hours : 0);
      }
      return sum;
    }, 0);
  };

  const handleNewSession = () => {
    setShowConfirm(true);
  };

  const confirmNewSession = async () => {
    setShowConfirm(false);
    await resetSession();
    // Add active team players to player store
    const activeTeamPlayers = useTeamStore
      .getState()
      .players.filter((p) => p.isActive);
    activeTeamPlayers.forEach((player) => {
      usePlayerStore.getState().addPlayer({
        name: player.name,
        level: player.level,
        isActive: player.isActive,
      });
    });
    useSnackbarStore.getState().showSnackbar("Session reset", "success");
  };
  const cancelNewSession = () => {
    setShowConfirm(false);
  };

  const openHelp = () => setShowHelpModal(true);

  const {
    status: releaseStatus,
    latest: latestRelease,
    currentVersion,
    refresh: refreshRelease,
  } = useGithubRelease();

  const updateSubtitle = {
    loading: "Checking...",
    "up-to-date": "Up to date",
    "update-available": `v${latestRelease?.version} available`,
    "no-release": "No releases yet",
    error: "Tap to retry",
  }[releaseStatus];

  const openAppVersion = () => {
    // Release notes for the installed version when it is the latest release,
    // otherwise the full releases list on GitHub.
    const isLatest =
      latestRelease &&
      compareVersions(latestRelease.version, currentVersion) === 0;
    Linking.openURL(isLatest ? latestRelease.pageUrl : RELEASES_PAGE);
  };

  const handleUpdatePress = () => {
    if (releaseStatus === "update-available" && latestRelease) {
      Linking.openURL(latestRelease.apkUrl ?? latestRelease.pageUrl);
      return;
    }
    if (releaseStatus === "loading") return;
    refreshRelease();
    if (releaseStatus === "up-to-date") {
      useSnackbarStore
        .getState()
        .showSnackbar(`You're on the latest version (v${currentVersion})`, "success");
    }
  };

  const buyMeACoffee = () => {
    setShowDonationModal(true);
  }; // Sync shuttleUsed field with getTotalShuttleUsed unless overridden
  useEffect(() => {
    if (!shuttleUsedOverridden) {
      setValue("shuttleUsed", shuttleUsed);
    }
  }, [shuttleUsed, shuttleUsedOverridden, setValue]);

  useEffect(() => {
    // Calculate fee per player when form values change or total hours change
    const totalHours = getTotalHours();
    if (
      perHour > 0 &&
      shuttlePrice > 0 &&
      shuttleUsedForm >= 0 &&
      totalHours > 0
    ) {
      const totalCourtFee = perHour * totalHours;
      const totalShuttleFee = shuttlePrice * shuttleUsedForm;
      const totalPlayers = players.filter((x) => !x.nonPaying).length;
      const fee =
        totalPlayers > 0 ? (totalCourtFee + totalShuttleFee) / totalPlayers : 0;
      setValue("feePerPlayer", Number(fee.toFixed(2)));
    } else {
      setValue("feePerPlayer", 0);
    }
  }, [
    perHour,
    shuttlePrice,
    shuttleUsedForm,
    courts,
    players.length,
    getTotalHours(),
    setValue,
  ]);

  return (
    <View className="pt-12 pb- h-full bg-white">
      <View className="p-4 pt-0 items-end">
        <Text
          style={{ textAlign: "right" }}
          className="text-xs text-gray-400"
        >{`Queue Master ver. ${currentVersion}`}</Text>
      </View>
      <ScrollView>
        <View className="flex items-center p-4 bg-gray-100">
          <Text variant="titleLarge" className="mb-2">
            Player's Fee: ₱{Number(feePerPlayer).toFixed(2)}
          </Text>
        </View>
        <View className="flex gap-2 mt-10">
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              label="Total Players"
              mode="outlined"
              keyboardType="numeric"
              value={players.filter((x) => !x.nonPaying).length.toString()}
              right={
                <TextInput.Affix
                  text={
                    players.filter((x) => x.nonPaying).length > 0
                      ? `(${players.filter((x) => x.nonPaying).length} NP)`
                      : ""
                  }
                  textStyle={{ color: "grey" }}
                />
              }
              outlineStyle={{ borderWidth: 0 }}
              style={{ flex: 1 }}
              readOnly
            />
            <Controller
              control={control}
              name="playerPerCourt"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  label="Players per Court"
                  mode="outlined"
                  keyboardType="numeric"
                  value={value.toString()}
                  onChangeText={(text) => onChange(text)}
                  outlineStyle={{ borderWidth: 0 }}
                  style={{ flex: 1 }}
                />
              )}
            />
          </View>
          <Divider bold />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              label="Total Hours"
              mode="outlined"
              keyboardType="number-pad"
              value={getTotalHours().toFixed(2)}
              outlineStyle={{ borderWidth: 0 }}
              style={{ flex: 1 }}
              readOnly
            />
            <Controller
              control={control}
              name="perHour"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  label="Court Fee per Hour"
                  mode="outlined"
                  keyboardType="number-pad"
                  value={value.toString()}
                  onChangeText={(text) => onChange(text)}
                  outlineStyle={{ borderWidth: 0 }}
                  style={{ flex: 1 }}
                />
              )}
            />
          </View>
          <Divider bold />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Controller
              control={control}
              name="shuttleUsed"
              render={({ field: { onChange, value } }) => (
                <View
                  style={{
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <TextInput
                    label="Shuttlecock Used"
                    mode="outlined"
                    keyboardType="numeric"
                    value={value.toString()}
                    onChangeText={(text) => {
                      setShuttleUsedOverridden(true);
                      onChange(text);
                    }}
                    outlineStyle={{ borderWidth: 0 }}
                    style={{ flex: 1 }}
                  />
                  {shuttleUsedOverridden && (
                    <IconButton
                      icon="restore"
                      size={20}
                      onPress={() => {
                        setShuttleUsedOverridden(false);
                        setValue("shuttleUsed", shuttleUsed);
                      }}
                      style={{ marginLeft: 4 }}
                    />
                  )}
                </View>
              )}
            />
            <Controller
              control={control}
              name="shuttlePrice"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  label="Shuttlecock Price"
                  mode="outlined"
                  keyboardType="number-pad"
                  value={value.toString()}
                  onChangeText={(text) => onChange(text)}
                  outlineStyle={{ borderWidth: 0 }}
                  style={{ flex: 1 }}
                />
              )}
            />
          </View>
          <Divider bold />
        </View>
        <View className="mx-5 mt-8">
          <Text variant="labelMedium" className="text-gray-500 mb-2">
            Landscape Columns per Row
          </Text>
          <SegmentedButtons
            style={{ width: "50%" }}
            theme={{
              colors: {
                secondaryContainer: colors.primary,
                onSecondaryContainer: "#FFFFFF",
                outline: "#d1d5db",
              },
            }}
            value={columnsPerRow.toString()}
            onValueChange={(value) => setColumnsPerRow(parseInt(value))}
            buttons={[
              { value: "1", label: "1" },
              { value: "2", label: "2" },
              { value: "3", label: "3" },
              { value: "4", label: "4" },
            ]}
          />
        </View>
        <View className="flex-row gap-5 mx-5 mt-10 justify-center">
          <Card className="flex-1 items-center" onPress={showTeamManagement}>
            <Card.Content className="flex flex-col justify-center items-center h-24">
              <View className="mb-1">
                <Ionicons
                  name="people"
                  size={32}
                  color={colors.onSurfaceVariant}
                />
              </View>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-400"
              >
                Team Management
              </Text>
            </Card.Content>
          </Card>
          <Card
            className="flex-1 items-center"
            onPress={() => setShowScoreboard(true)}
          >
            <Card.Content className="flex flex-col justify-center items-center h-24">
              <View className="mb-1">
                <Icon
                  source="chart-bar"
                  size={32}
                  color={colors.onSurfaceVariant}
                />
              </View>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-400"
              >
                Scoreboard
              </Text>
            </Card.Content>
          </Card>
        </View>
        <View className="flex-row gap-5 mx-5 mt-5 justify-center">
          <Card className="flex-1 items-center opacity-50 bg-gray-200">
            <Card.Content className="flex flex-col justify-center items-center h-24">
              <View className="mb-1">
                <FontAwesome
                  name="handshake-o"
                  size={32}
                  color={colors.onSurfaceVariant}
                />
              </View>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-400"
              >
                Tournament
              </Text>
            </Card.Content>
          </Card>
          <Card className="flex-1 items-center" onPress={handleNewSession}>
            <Card.Content className="flex flex-col justify-center items-center h-24">
              <View className="mb-1">
                <Ionicons
                  name="refresh"
                  size={32}
                  color={colors.onSurfaceVariant}
                />
              </View>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-400"
              >
                Session
              </Text>
            </Card.Content>
          </Card>
        </View>
        <View className="flex-row gap-5 m-5 justify-center">
          <Card className="flex-1 items-center opacity-50 bg-gray-200">
            <Card.Content className="flex flex-col justify-center items-center h-24">
              <View className="mb-1">
                <FontAwesome
                  name="question-circle-o"
                  size={32}
                  color={colors.onSurfaceVariant}
                />
              </View>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-400"
              >
                Help
              </Text>
            </Card.Content>
          </Card>
          <Card
            className="flex-1 items-center bg-gray-200"
            onPress={buyMeACoffee}
          >
            <Card.Content className="flex flex-col justify-center items-center h-24">
              <View className="mb-1">
                <FontAwesome6
                  name="hand-holding-heart"
                  size={32}
                  color={colors.onSurfaceVariant}
                />
              </View>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-400"
                numberOfLines={1}
              >
                Buy me a Coffee
              </Text>
            </Card.Content>
          </Card>
        </View>
        <View className="flex-row gap-5 mx-5 mb-5 justify-center">
          <Card className="flex-1 items-center" onPress={openAppVersion}>
            <Card.Content className="flex flex-col justify-center items-center h-24">
              <View className="mb-1">
                <Ionicons
                  name="information-circle-outline"
                  size={32}
                  color={colors.onSurfaceVariant}
                />
              </View>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-400"
              >
                App Version
              </Text>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-500"
              >
                v{currentVersion}
              </Text>
            </Card.Content>
          </Card>
          <Card
            className="flex-1 items-center"
            style={
              releaseStatus === "update-available"
                ? { backgroundColor: colors.primaryContainer }
                : undefined
            }
            onPress={handleUpdatePress}
          >
            <Card.Content className="flex flex-col justify-center items-center h-24">
              <View className="mb-1">
                {releaseStatus === "loading" ? (
                  <ActivityIndicator
                    size={32}
                    color={colors.onSurfaceVariant}
                  />
                ) : (
                  <Ionicons
                    name={
                      releaseStatus === "update-available"
                        ? "cloud-download-outline"
                        : releaseStatus === "up-to-date"
                        ? "checkmark-circle-outline"
                        : "refresh-circle-outline"
                    }
                    size={32}
                    color={
                      releaseStatus === "update-available"
                        ? colors.primary
                        : colors.onSurfaceVariant
                    }
                  />
                )}
              </View>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-400"
              >
                Update Version
              </Text>
              <Text
                variant="labelSmall"
                className="w-full text-center text-gray-500"
                numberOfLines={1}
              >
                {updateSubtitle}
              </Text>
            </Card.Content>
          </Card>
        </View>
      </ScrollView>

      <ConfirmationModal
        visible={showConfirm}
        title="New Session"
        message="This will clear all courts, queues, and players data. Are you sure you want to continue?"
        confirmText="Proceed"
        cancelText="Cancel"
        onConfirm={confirmNewSession}
        onCancel={cancelNewSession}
      />

      <TeamModal
        visible={showTeamModal}
        onDismiss={() => setShowTeamModal(false)}
      />
      <ScoreboardModal
        visible={showScoreboard}
        onClose={() => setShowScoreboard(false)}
      />
      <DonationModal
        visible={showDonationModal}
        onDismiss={() => setShowDonationModal(false)}
      />
      <HelpModal
        visible={showHelpModal}
        onDismiss={() => setShowHelpModal(false)}
      />
    </View>
  );
}
