import { useOrientation } from "@/hooks/useOrientation";
import React from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { Button, Modal, Text } from "react-native-paper";

type Props = {
  visible: boolean;
  onDismiss: () => void;
};

export default function DonationModal({ visible, onDismiss }: Props) {
  const { isLandscape } = useOrientation();

  return (
    <Modal
      visible={visible}
      onDismiss={onDismiss}
      contentContainerStyle={[styles.modal, isLandscape && { width: "50%" }]}
    >
      <ScrollView className="flex-1 p-6" showsVerticalScrollIndicator={false}>
        <Text variant="titleLarge" className="text-center mb-4">
          Buy me a Coffee! ☕
        </Text>

        <Text variant="bodyMedium" className="text-center mb-6 leading-6">
          This app is built and maintained in my free time. It's free — and it
          will always be.
        </Text>

        <Text variant="bodyMedium" className="text-center mb-6 leading-6">
          But if it ever crosses your mind to help keep me awake while turning
          coffee into new features, a few bucks for a cup of coffee would be
          truly appreciated.
        </Text>

        <Text variant="bodyMedium" className="text-center mb-6 leading-6">
          Thank you! 🙌
        </Text>

        <View className="items-center mb-6">
          <Image
            source={require("../../../assets/images/donation_qr.png")}
            className="w-48 h-48 rounded-lg mb-2"
            resizeMode="contain"
          />
        </View>
      </ScrollView>

      <View className="p-4 pt-0">
        <Button mode="contained" onPress={onDismiss} className="w-full">
          Close
        </Button>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: {
    width: "90%",
    alignSelf: "center",
    backgroundColor: "white",
    borderRadius: 8,
    maxHeight: "85%",
    minHeight: 510,
  },
});
