import { useOrientation } from "@/hooks/useOrientation";
import { OptionItem } from "@/models/OptionItem";
import useGenericModalStore from "@/stores/useGenericModalStore";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Modal, RadioButton, Text } from "react-native-paper";

type SelectModalOptions = {
  title?: string;
  label: string;
  data: Array<OptionItem>;
  defaultSelected?: string;
  saveButtonText?: string;
  onSave: (selected: string) => void;
  visible?: boolean;
  onCancel?: () => void;
};

function SelectModal({
  title,
  label,
  data,
  defaultSelected,
  saveButtonText = "SAVE",
  onSave,
  visible,
  onCancel,
}: SelectModalOptions) {
  const styles = useStyles();
  const { isLandscape } = useOrientation();
  const [selected, setSelected] = useState(
    defaultSelected !== undefined
      ? defaultSelected
      : data.length > 0
        ? data[0].value
        : "",
  );
  const showSelectModal = useGenericModalStore(
    (state) => state.selectModalVisible,
  );
  const toggleSelectModal = useGenericModalStore(
    (state) => state.toggleSelectModal,
  );

  const save = () => {
    onSave(selected);
    setSelected("");
  };

  return (
    <Modal
      visible={typeof visible === "boolean" ? visible : showSelectModal}
      onDismiss={onCancel ? onCancel : () => toggleSelectModal(false)}
      contentContainerStyle={[styles.modal, isLandscape && { width: "50%" }]}
    >
      <View className="flex gap-4">
        {title && (
          <Text variant="titleLarge" className="mb-5">
            {title}
          </Text>
        )}

        <View>
          <Text variant="titleMedium">{label}</Text>
          <RadioButton.Group
            onValueChange={(value) => setSelected(value)}
            value={selected}
          >
            {data.map((x, i) => (
              <RadioButton.Item key={i} label={x.label} value={x.value} />
            ))}
          </RadioButton.Group>
        </View>

        <View className="flex-row gap-2">
          <Button
            mode="text"
            className="w-1/2"
            onPress={onCancel ? onCancel : () => toggleSelectModal(false)}
            uppercase
          >
            CANCEL
          </Button>
          <Button
            mode="contained"
            className="w-1/2"
            onPress={save}
            uppercase
            disabled={!selected}
          >
            {saveButtonText}
          </Button>
        </View>
      </View>
    </Modal>
  );
}

export default SelectModal;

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
