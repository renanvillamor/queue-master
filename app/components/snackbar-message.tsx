import { useAppTheme } from "@/hooks/useAppTheme";
import { useEffect } from "react";
import { View } from "react-native";
import { Snackbar } from "react-native-paper";
import useSnackbarStore from "../../stores/useSnackbarStore";

function SnackbarMessage() {
  const { colors } = useAppTheme();
  const snackbarVisible = useSnackbarStore((state) => state.snackbarVisible);
  const message = useSnackbarStore((state) => state.message);
  const type = useSnackbarStore((state) => state.type);
  const hideSnackbar = useSnackbarStore((state) => state.hideSnackbar);

  useEffect(() => {
    if (snackbarVisible) {
      const timer = setTimeout(() => {
        hideSnackbar();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [snackbarVisible, hideSnackbar]);

  const getBackground = () => {
    switch (type) {
      case "info":
        return colors.primary;
      case "success":
        return colors.success;
      case "error":
        return colors.error;
      default:
        return colors.error;
    }
  };

  return (
    <View>
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => hideSnackbar()}
        action={{
          label: "OK",
          onPress: hideSnackbar,
        }}
        style={{ backgroundColor: getBackground() }}
        className="mb-20"
      >
        {message}
      </Snackbar>
    </View>
  );
}

export default SnackbarMessage;
