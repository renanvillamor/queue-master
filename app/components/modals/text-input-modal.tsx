import { useOrientation } from "@/hooks/useOrientation";
import useGenericModalStore from "@/stores/useGenericModalStore";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Keyboard, StyleSheet, View } from "react-native";
import { Button, Modal, Portal, Text, TextInput } from "react-native-paper";

type TextInputModalOptions = {
  title?: string;
  label: string;
  defaultValue?: string;
  onSave: (value: string) => void;
  saveButtonText?: string;
};

type FormData = {
  value: string;
};

function TextInputModal({
  title,
  label,
  defaultValue = "",
  saveButtonText = "SAVE",
  onSave,
}: TextInputModalOptions) {
  const styles = useStyles();
  const { isLandscape } = useOrientation();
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

  const {
    control,
    handleSubmit,
    reset,
    formState: { isValid },
  } = useForm<FormData>({
    defaultValues: {
      value: defaultValue,
    },
    mode: "onChange",
  });
  const textInputModalVisible = useGenericModalStore(
    (state) => state.textInputModalVisible,
  );
  const toggleTextInputModal = useGenericModalStore(
    (state) => state.toggleTextInputModal,
  );

  useEffect(() => {
    reset({ value: defaultValue });
  }, [defaultValue, reset]);

  const onSubmit = (data: FormData) => {
    const { value } = data;
    if (!value.trim()) return;

    onSave(value);
    reset();
  };

  return (
    <Portal>
      <Modal
        visible={textInputModalVisible}
        onDismiss={() => toggleTextInputModal(false)}
        contentContainerStyle={[
          styles.modal,
          isLandscape && { width: "50%" },
          { marginBottom: keyboardOffset },
        ]}
      >
        <View className="flex gap-4">
          {title && (
            <Text variant="titleLarge" className="mb-5">
              {title}
            </Text>
          )}

          <View>
            <Text variant="titleMedium">{label}</Text>
            <Controller
              control={control}
              rules={{ required: true }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  mode="outlined"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  autoFocus={true}
                />
              )}
              name="value"
            />
          </View>

          <View className="flex-row gap-2">
            <Button
              mode="text"
              className="w-1/2"
              onPress={() => toggleTextInputModal(false)}
            >
              CANCEL
            </Button>
            <Button
              mode="contained"
              className="w-1/2"
              onPress={handleSubmit(onSubmit)}
              disabled={!isValid}
            >
              {saveButtonText}
            </Button>
          </View>
        </View>
      </Modal>
    </Portal>
  );
}

export default TextInputModal;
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
