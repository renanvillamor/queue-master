import { DefaultTheme } from "react-native-paper";

export const useAppTheme = () => {
  const defaultTheme = {
    ...DefaultTheme,
    roundness: 1,
    colors: {
      ...DefaultTheme.colors,
      primary: "#0077b6",
      success: "#6A994E",
      warning: "#FB923C",
      brandPrimary: "#0077b6",
      primaryContainer: "#0077b6",
      onPrimaryContainer: "#FFFFFF",
    },
  };

  // const customDarkTheme = {
  //   ...MD3DarkTheme,
  //   roundness: 1,
  //   colors: {
  //     ...MD3DarkTheme.colors,
  //     primary: "#0077b6", //"#5AA9E6",
  //     success: "#6A994E",
  //     brandPrimary: "#0077b6",
  //   },
  // };

  // const appTheme = colorScheme === "dark" ? customDarkTheme : customLightTheme;
  const appTheme = defaultTheme;

  return appTheme;
};
