import { useOrientation } from "@/hooks/useOrientation";
import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Keyboard, StyleSheet, View } from "react-native";
import {
  Button,
  Modal,
  Portal,
  RadioButton,
  Text,
  TextInput,
} from "react-native-paper";

import { LEVELS } from "@/app.constants";
import { Player } from "@/models/Player";

type PlayerFormProps = {
  mode: "add" | "edit";
  show: boolean;
  onDismiss: () => void;
  player?: Player | null;
  onSubmit?: (data: FormData, mode: "add" | "edit") => void;
};

type FormData = {
  name: string;
  level: string;
};

function PlayerForm({
  mode,
  show,
  onDismiss,
  player,
  onSubmit: onFormSubmit,
}: PlayerFormProps) {
  const { isLandscape } = useOrientation();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isValid },
  } = useForm<FormData>({
    defaultValues: {
      name: "",
      level: LEVELS[0],
    },
    mode: "onChange",
  });

  const [keyboardOffset, setKeyboardOffset] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (e) => {
      setKeyboardOffset(e.endCoordinates.height);
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardOffset(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Update form when player or mode changes
  useEffect(() => {
    if (mode === "edit" && player) {
      reset({
        name: player.name || "",
        level: player.level || LEVELS[0],
      });
    } else if (mode === "add") {
      reset({
        name: "",
        level: LEVELS[0],
      });
    }
  }, [mode, player, reset]);

  const onSubmit = (data: FormData) => {
    if (!onFormSubmit) return;

    onFormSubmit(data, mode);
    reset();
    onDismiss?.();
  };

  const cancel = () => {
    reset();
    onDismiss?.();
  };

  return (
    <Portal>
      <Modal
        visible={show}
        onDismiss={onDismiss}
        contentContainerStyle={[
          styles.modal,
          isLandscape && styles.landscapeModal,
          { marginBottom: keyboardOffset },
        ]}
      >
        <View className="flex gap-4">
          <Controller
            control={control}
            rules={{ required: true }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Player name"
                mode="outlined"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                autoFocus={true}
              />
            )}
            name="name"
          />

          <View>
            <Text variant="titleMedium">Level:</Text>
            <Controller
              control={control}
              render={({ field: { onChange, value } }) => (
                <RadioButton.Group onValueChange={onChange} value={value}>
                  {LEVELS.map((levelOption, i) => (
                    <RadioButton.Item
                      key={i}
                      label={levelOption}
                      value={levelOption}
                    />
                  ))}
                </RadioButton.Group>
              )}
              name="level"
            />
          </View>

          <View className="flex-row gap-2">
            <Button mode="text" className="w-1/2" onPress={cancel}>
              CANCEL
            </Button>
            <Button
              mode="contained"
              className="w-1/2"
              onPress={handleSubmit(onSubmit)}
              disabled={!isValid}
            >
              {mode === "add" ? "ADD" : "SAVE"}
            </Button>
          </View>
        </View>
      </Modal>
    </Portal>
  );
}

export default React.memo(PlayerForm, (prevProps, nextProps) => {
  // Only re-render when modal visibility changes
  return prevProps.show === nextProps.show;
});

const styles = StyleSheet.create({
  modal: {
    width: "90%",
    padding: 20,
    backgroundColor: "whitesmoke",
    alignSelf: "center",
    borderRadius: 10,
  },
  landscapeModal: {
    width: "50%",
  },
});
