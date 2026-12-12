import React, { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "./AppText";

// shortcut: dismissal lasts until the app restarts, persist it once AsyncStorage is added.
const dismissed = new Set();

// "Getting started" card: tells a new user what to do first, one tap per step.
export default function GuideCard({ id, title, steps }) {
  const [hidden, setHidden] = useState(dismissed.has(id));
  if (hidden) return null;

  const close = () => {
    dismissed.add(id);
    setHidden(true);
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="sparkles-outline" size={16} color="#CCFF00" />
          <Text style={styles.title}>{title}</Text>
        </View>
        <TouchableOpacity
          onPress={close}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Hide getting started guide"
        >
          <Ionicons name="close" size={18} color="#94A3B8" />
        </TouchableOpacity>
      </View>

      {steps.map((step, i) => (
        <TouchableOpacity
          key={step.title}
          style={[styles.step, i === steps.length - 1 && { borderBottomWidth: 0 }]}
          activeOpacity={0.7}
          onPress={step.onPress}
          accessibilityRole="button"
          accessibilityLabel={`${step.title}. ${step.text}`}
        >
          <View style={styles.stepNum}>
            <Text style={styles.stepNumText}>{i + 1}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.stepText}>{step.text}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#64748B" />
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(204, 255, 0, 0.05)",
    borderColor: "rgba(204, 255, 0, 0.25)",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
    marginBottom: 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 15, fontWeight: "700", color: "#F8FAFC" },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(148, 163, 184, 0.12)",
  },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(204, 255, 0, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: { fontSize: 12, fontWeight: "800", color: "#CCFF00" },
  stepTitle: { fontSize: 14, fontWeight: "600", color: "#F8FAFC" },
  stepText: { fontSize: 12, lineHeight: 17, color: "#94A3B8", marginTop: 2 },
});
