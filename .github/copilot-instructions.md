# QueueMaster AI Coding Guidelines

## Architecture Overview

- **Expo Router App**: File-based routing in `app/` directory. Root layout in `app/_layout.tsx` wraps with `PaperProvider` (react-native-paper) and `BottomSheetModalProvider`.
- **Tabs Navigation**: `app/(tabs)/` contains tab screens (`index.tsx`, `two.tsx`). Layout in `app/(tabs)/_layout.tsx` uses `Tabs` component with icons from `@expo/vector-icons/FontAwesome`.
- **Component Structure**: Reusable components in `components/`, constants in `constants/`, assets in `assets/`. No service layers yet; state managed via Zustand (installed but unused).
- **Why Expo Managed**: Simplifies native dependencies; uses `newArchEnabled` in `app.json` for React Native's new architecture.

## Key Patterns

- **Styling**: Always use Nativewind classes via `className` instead of inline styles or StyleSheet objects (e.g., `className="bg-blue-500 p-4"`). Babel configured in `babel.config.js` with `'nativewind/babel'`.
- **Imports**: Absolute paths with `@/` alias (e.g., `import Colors from '@/constants/Colors'`). Configured in `tsconfig.json`.
- **Theme Handling**: Use `useColorScheme()` from `@/components/useColorScheme` for light/dark mode. Colors defined in `constants/Colors.ts`.
- **SSR Compatibility**: Use `useClientOnlyValue()` for values that differ between client/server (e.g., header visibility in tabs layout).
- **UI Components**: Prefer react-native-paper components (e.g., `Button`, `TextInput`) over raw React Native for consistency.

## Developer Workflows

- **Start Development**: `npm start` or `expo start` launches Metro bundler. Use `--android`, `--ios`, or `--web` for platform-specific.
- **Build & Run**: No custom build scripts; rely on Expo CLI. For production, use `expo build` or EAS Build.
- **Debugging**: Use Expo Dev Tools (accessible via terminal output). For native debugging, attach debugger in VS Code or use Flipper (requires setup).
- **No Tests Yet**: Project lacks test setup; add Jest/React Native Testing Library if needed, following Expo's testing guide.

## Conventions

- **File Naming**: Screens in `app/` use lowercase (e.g., `index.tsx`). Components PascalCase in `components/`.
- **TypeScript Strict**: All files `.tsx`/`.ts`; strict mode enabled in `tsconfig.json`.
- **Icon Usage**: From `@expo/vector-icons`; explore at https://icons.expo.fyi/. Example: `<FontAwesome name="code" size={28} />`.
- **Modal Screens**: Placed in `app/` root (e.g., `modal.tsx`); accessed via `Link` with `asChild` for navigation.

## Dependencies & Integrations

- **UI**: react-native-paper (provider in root layout) + Nativewind (Tailwind config in `tailwind.config.js`).
- **State**: Zustand for global state (not yet implemented; plan stores in a `stores/` directory).
- **Storage/Forms**: `@react-native-async-storage/async-storage`, `react-hook-form`, `@gorhom/bottom-sheet`, `@react-native-community/datetimepicker` for features.
- **Utilities**: `lodash`, `moment`, `uuid` for data manipulation.
- **Expo Plugins**: `expo-router` for routing; `typedRoutes` enabled for type-safe navigation.

Reference: `app/_layout.tsx` for provider setup, `hooks/useAppTheme.ts` for custom theme configuration.
