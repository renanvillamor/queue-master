import { useOrientation } from "@/hooks/useOrientation";
import { StyleSheet, View } from "react-native";
import { Button, Modal, Text } from "react-native-paper";

export type ConfirmationModalOptions = {
  visible: boolean;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

function ConfirmationModal({
  visible,
  title = "Confirmation",
  message = "Are you sure you want to proceed?",
  confirmText = "Yes",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
}: ConfirmationModalOptions) {
  const styles = useStyles();
  const { isLandscape } = useOrientation();

  return (
    <Modal
      visible={visible}
      onDismiss={onCancel}
      contentContainerStyle={[styles.modal, isLandscape && { width: "50%" }]}
    >
      <View className="flex gap-4">
        {title && (
          <Text variant="titleLarge" className="mb-5 text-center">
            {title}
          </Text>
        )}
        <Text variant="bodyMedium" className="mb-5 text-center">
          {message}
        </Text>
        <View className="flex-row gap-2">
          <Button mode="text" className="w-1/2" onPress={onCancel} uppercase>
            {cancelText}
          </Button>
          <Button
            mode="contained"
            className="w-1/2"
            onPress={onConfirm}
            uppercase
          >
            {confirmText}
          </Button>
        </View>
      </View>
    </Modal>
  );
}

export default ConfirmationModal;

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
