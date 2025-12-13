module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    // For Reanimated v4 in Expo 54, the worklets plugin is included internally.
    // Do NOT add react-native-worklets/plugin separately.
    plugins: ["react-native-reanimated/plugin"],
  };
};
