import { FontAwesome5, FontAwesome6 } from "@expo/vector-icons";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import React from "react";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: "#0077b6", height: 80 },
        tabBarActiveTintColor: "#FFF",
        tabBarInactiveTintColor: "#C1C5C7",
        tabBarItemStyle: { marginVertical: 10 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "COURT",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="columns" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="queue"
        options={{
          title: "QUEUE",
          tabBarIcon: ({ color }) => (
            <FontAwesome6 size={28} name="cubes-stacked" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="players"
        options={{
          title: "PLAYERS",
          tabBarIcon: ({ color }) => (
            <FontAwesome5 size={25} name="users" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "SETTINGS",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={25} name="gear" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
