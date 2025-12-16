import React, { useState } from "react";
import { View } from "react-native";
import {
  Button,
  Modal,
  Portal,
  RadioButton,
  Switch,
  Text,
} from "react-native-paper";

interface SortModalProps {
  visible: boolean;
  onSave: (field: string, ascending: boolean) => void;
  onCancel: () => void;
  defaultField: "name" | "lastPlayed" | "matches";
  defaultAscending: boolean;
}

const SortModal: React.FC<SortModalProps> = ({
  visible,
  onSave,
  onCancel,
  defaultField,
  defaultAscending,
}) => {
  const [selectedField, setSelectedField] = useState(defaultField);
  const [ascending, setAscending] = useState(defaultAscending);

  const handleSave = () => {
    onSave(selectedField, ascending);
  };

  const handleCancel = () => {
    setSelectedField(defaultField);
    setAscending(defaultAscending);
    onCancel();
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={handleCancel}
        contentContainerStyle={{}}
      >
        <View className="w-[90%] p-5 bg-slate-50 self-center rounded-lg">
          <View className="flex-row items-center justify-end">
            <Text className="mr-2">Ascending</Text>
            <Switch value={ascending} onValueChange={setAscending} />
          </View>

          <View className="mb-4">
            <Text variant="titleMedium" className="mb-2">
              Sort by:
            </Text>
            <RadioButton.Group
              onValueChange={(value) =>
                setSelectedField(value as "name" | "lastPlayed" | "matches")
              }
              value={selectedField}
            >
              <RadioButton.Item label="Name" value="name" />
              <RadioButton.Item label="Last Played Time" value="lastPlayed" />
              <RadioButton.Item label="Matches" value="matches" />
            </RadioButton.Group>
          </View>

          <View className="flex-row gap-2">
            <Button
              mode="text"
              className="w-1/2"
              onPress={handleCancel}
              uppercase
            >
              CANCEL
            </Button>
            <Button
              mode="contained"
              className="w-1/2"
              onPress={handleSave}
              uppercase
            >
              APPLY
            </Button>
          </View>
        </View>
      </Modal>
    </Portal>
  );
};

export default SortModal;
