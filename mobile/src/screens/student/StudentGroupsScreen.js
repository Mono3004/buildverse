import React, { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Alert, Modal, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Text, TextInput } from "../../components/AppText";
import { Ionicons } from "@expo/vector-icons";
import GlassCard from "../../components/GlassCard";
import { darkColors, lightColors, theme, useThemeMode } from "../../theme";
import {
  createGroupApi,
  deleteGroupApi,
  fetchGroupsApi,
  joinGroupApi,
  leaveGroupApi,
  mapGroup,
} from "../../lib/socialApi";

const GROUP_CATEGORIES = ["Frontend", "Backend", "Security", "Design", "DevOps", "Engineering"];

// Offline fallback only: shown when the backend cannot be reached.
const INITIAL_GROUPS = [
  { id: "g1", key: "react-native-guild", name: "React Native Guild", members: 1284, topic: "Mobile UI, animations, gestures, Expo SDK 57", active: 42, icon: "phone-portrait" },
  { id: "g2", key: "mongodb-architecture", name: "MongoDB Architecture", members: 1907, topic: "Indexing, Mongoose schemas, clustering & replication", active: 61, icon: "server" },
  { id: "g3", key: "webgpu-engines", name: "WebGPU Engine Masters", members: 863, topic: "Rust, WGSL shaders, high-fps 3D graphics", active: 27, icon: "hardware-chip" },
  { id: "g4", key: "design-systems-guild", name: "Design Systems Guild", members: 742, topic: "Dark glassmorphism tokens & Figma component specs", active: 15, icon: "color-palette" },
  { id: "g5", key: "microservices-go", name: "Microservices & Go", members: 2310, topic: "gRPC, Kafka streams, distributed Docker orchestration", active: 88, icon: "layers" },
  { id: "g6", key: "ship-30-sprint", name: "Ship-30 Sprint Club", members: 519, topic: "30 days, 30 shipped software features & production commits", active: 34, icon: "rocket" },
];

export default function StudentGroupsScreen({ navigation }) {
  const themeMode = typeof useThemeMode === "function" ? useThemeMode() : null;
  const isDarkMode = themeMode?.isDarkMode ?? true;
  const colors = themeMode?.themeColors || (isDarkMode ? darkColors : lightColors);

  const [groups, setGroups] = useState([]);
  const [joinedKeys, setJoinedKeys] = useState([]);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // CREATE SQUAD MODAL STATE
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [newCategory, setNewCategory] = useState("Engineering");
  const [creating, setCreating] = useState(false);

  const mounted = useRef(true);

  const loadGroups = useCallback(async () => {
    const data = await fetchGroupsApi();
    if (!mounted.current) return;
    if (data) {
      // Real API data always wins, even an empty list.
      setGroups(data);
      setJoinedKeys(data.filter((g) => g.isMember).map((g) => g.key));
      setOffline(false);
    } else {
      setOffline(true);
      setGroups((prev) => (prev.length ? prev : INITIAL_GROUPS));
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      mounted.current = true;
      loadGroups();
      return () => {
        mounted.current = false;
      };
    }, [loadGroups])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadGroups();
    setRefreshing(false);
  };

  const toggleJoin = async (group) => {
    if (busyId) return;
    const isJoined = joinedKeys.includes(group.key);

    // Optimistic update
    const prevGroups = groups;
    const prevJoined = joinedKeys;
    setJoinedKeys(isJoined ? joinedKeys.filter((k) => k !== group.key) : [...joinedKeys, group.key]);
    setGroups(groups.map((g) => (g.id === group.id ? { ...g, members: Math.max(1, g.members + (isJoined ? -1 : 1)) } : g)));

    if (offline) {
      Alert.alert(
        isJoined ? "Left Squad" : "Squad Joined! 🎉",
        isJoined ? `You have left ${group.name}.` : `You are now a member of ${group.name}. Live channel unlocked in Chat!`
      );
      return;
    }

    setBusyId(group.id);
    const res = isJoined ? await leaveGroupApi(group.id) : await joinGroupApi(group.id);
    setBusyId(null);

    if (!res.ok) {
      setGroups(prevGroups);
      setJoinedKeys(prevJoined);
      Alert.alert(isJoined ? "Could not leave" : "Could not join", res.message);
      return;
    }

    // Use the server's live member count
    if (res.data && typeof res.data.memberCount === "number") {
      setGroups((prev) => prev.map((g) => (g.id === group.id ? { ...g, members: res.data.memberCount } : g)));
    }
    if (isJoined) {
      Alert.alert("Left Squad", `You have left ${group.name}.`);
    } else {
      Alert.alert("Squad Joined! 🎉", `You are now a member of ${group.name}. Live channel unlocked in Chat!`);
    }
    loadGroups();
  };

  const handleCreateGroup = async () => {
    if (!newName.trim()) {
      Alert.alert("Missing Name", "Please give your squad a name.");
      return;
    }
    if (offline) {
      Alert.alert("Offline", "Connect to the BuildVerse server to create a squad.");
      return;
    }
    setCreating(true);
    const res = await createGroupApi({
      name: newName.trim(),
      topic: newTopic.trim(),
      description: newTopic.trim(),
      category: newCategory,
    });
    setCreating(false);
    if (!res.ok) {
      Alert.alert("Could not create squad", res.message);
      return;
    }
    if (res.data) {
      const created = mapGroup({ ...res.data, isMember: true, isCreator: true, joinedCount: 1 });
      setGroups((prev) => [created, ...prev.filter((g) => g.id !== created.id)]);
      setJoinedKeys((prev) => [...prev.filter((k) => k !== created.key), created.key]);
    }
    setNewName("");
    setNewTopic("");
    setNewCategory("Engineering");
    setShowCreateModal(false);
    Alert.alert("Squad Created! 🚀", `${newName.trim()} is live. You're its first member.`);
    loadGroups();
  };

  const handleDeleteGroup = (group) => {
    if (!group.isCreator || offline) return;
    Alert.alert("Delete Squad", `Delete ${group.name}? This removes it for every member.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const prevGroups = groups;
          setGroups(groups.filter((g) => g.id !== group.id));
          const res = await deleteGroupApi(group.id);
          if (!res.ok) {
            setGroups(prevGroups);
            Alert.alert("Could not delete", res.message);
            return;
          }
          setJoinedKeys((prev) => prev.filter((k) => k !== group.key));
          loadGroups();
        },
      },
    ]);
  };

  const activeSquads = groups.filter((g) => joinedKeys.includes(g.key));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#CCFF00" colors={["#CCFF00"]} />}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.badgePill}>
            <Text style={styles.badgePillText}>GROUPS & GUILDS</Text>
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>Find Your Engineering Squad</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            Join tech guilds that meet weekly and review code together. Every joined squad unlocks a live channel in Chat.
          </Text>
        </View>

        {/* ACTIVE SQUADS BANNER */}
        <GlassCard elevated style={styles.activeCard}>
          <View style={styles.activeCardHeader}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={[styles.activeTitle, { color: colors.foreground }]}>
                Your Active Squads ({activeSquads.length})
              </Text>
              <Text style={[styles.activeSubtitle, { color: colors.muted }]}>
                Joined channels receive real-time push announcements
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.chatShortcutBtn, { backgroundColor: "#CCFF00" }]}
              onPress={() => navigation.navigate("ChatTab")}
            >
              <Ionicons name="chatbubbles" size={14} color="#000000" />
              <Text style={styles.chatShortcutText}>Chat</Text>
            </TouchableOpacity>
          </View>

          {activeSquads.length === 0 ? (
            <Text style={[styles.emptyNotice, { color: colors.muted }]}>
              You haven't joined any squad yet. Tap "Join Squad" below to get started!
            </Text>
          ) : (
            <View style={styles.activeChipsRow}>
              {activeSquads.map((squad) => (
                <View key={squad.id} style={[styles.squadPill, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
                  <Ionicons name={squad.icon} size={14} color="#CCFF00" />
                  <Text style={[styles.squadPillText, { color: colors.foreground }]}>{squad.name}</Text>
                  <View style={styles.onlineDot} />
                </View>
              ))}
            </View>
          )}
        </GlassCard>

        {/* ALL GUILDS DIRECTORY */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionHeading, { color: colors.foreground, marginBottom: 0 }]}>Discover Tech Guilds</Text>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.chatShortcutBtn, { backgroundColor: "#CCFF00" }]}
            onPress={() => setShowCreateModal(true)}
          >
            <Ionicons name="add" size={14} color="#000000" />
            <Text style={styles.chatShortcutText}>New Squad</Text>
          </TouchableOpacity>
        </View>

        {loading && groups.length === 0 ? (
          <ActivityIndicator color="#CCFF00" style={{ marginVertical: 24 }} />
        ) : null}

        {!loading && groups.length === 0 ? (
          <Text style={[styles.emptyNotice, { color: colors.muted }]}>
            No squads yet. Tap "New Squad" to start the first one!
          </Text>
        ) : null}

        <View style={styles.guildsGrid}>
          {groups.map((g) => {
            const isJoined = joinedKeys.includes(g.key);
            return (
              <GlassCard key={g.id} elevated style={styles.guildCard}>
                <View style={styles.guildTopRow}>
                  <View style={[styles.guildIconWrap, { backgroundColor: "rgba(204, 255, 0, 0.12)" }]}>
                    <Ionicons name={g.icon} size={22} color="#CCFF00" />
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={[styles.onlineBadge, { backgroundColor: "rgba(16, 185, 129, 0.15)" }]}>
                      <View style={styles.livePulse} />
                      <Text style={styles.onlineText}>{g.active} active now</Text>
                    </View>
                    {g.isCreator && !offline ? (
                      <TouchableOpacity onPress={() => handleDeleteGroup(g)} style={{ padding: 4 }}>
                        <Ionicons name="trash-outline" size={15} color={colors.danger || "#EF4444"} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>

                <Text style={[styles.guildName, { color: colors.foreground }]}>{g.name}</Text>
                <Text style={[styles.guildTopic, { color: colors.muted }]}>{g.topic}</Text>

                <View style={styles.guildFooter}>
                  <View style={styles.memberCountRow}>
                    <Ionicons name="people-outline" size={14} color={colors.muted} />
                    <Text style={[styles.memberCount, { color: colors.muted }]}>{g.members} members</Text>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={busyId === g.id}
                    onPress={() => toggleJoin(g)}
                    style={[
                      styles.joinBtn,
                      isJoined ? styles.joinedBtn : { backgroundColor: "#CCFF00" },
                    ]}
                  >
                    <Ionicons
                      name={isJoined ? "checkmark-circle" : "add"}
                      size={15}
                      color={isJoined ? "#10B981" : "#000000"}
                    />
                    <Text style={[styles.joinBtnText, isJoined && { color: "#10B981" }]}>
                      {isJoined ? "Joined ✓" : "Join Squad"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </GlassCard>
            );
          })}
        </View>
      </ScrollView>

      {/* CREATE SQUAD MODAL */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: isDarkMode ? "#18181B" : "#FFFFFF", borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>Start a New Squad</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close-circle" size={24} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.inputLabel, { color: colors.muted }]}>Squad Name *</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.elevated, borderColor: colors.border, color: colors.foreground }]}
                placeholder="e.g. Rust Systems Crew"
                placeholderTextColor={colors.subtle}
                value={newName}
                onChangeText={setNewName}
              />

              <Text style={[styles.inputLabel, { color: colors.muted }]}>Category</Text>
              <View style={styles.tagPickerRow}>
                {GROUP_CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.tagPickerChip,
                      {
                        backgroundColor: newCategory === c ? "#CCFF00" : colors.elevated,
                        borderColor: newCategory === c ? "#CCFF00" : colors.border,
                      },
                    ]}
                    onPress={() => setNewCategory(c)}
                  >
                    <Text
                      style={[
                        styles.tagPickerText,
                        { color: newCategory === c ? "#000000" : colors.muted },
                        newCategory === c && { fontWeight: "900" },
                      ]}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: colors.muted }]}>Topic / Focus</Text>
              <TextInput
                style={[styles.modalInput, styles.textArea, { backgroundColor: colors.elevated, borderColor: colors.border, color: colors.foreground }]}
                placeholder="What will the squad build and review together?"
                placeholderTextColor={colors.subtle}
                multiline
                numberOfLines={3}
                value={newTopic}
                onChangeText={setNewTopic}
              />

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={creating}
                style={[styles.submitBtn, { backgroundColor: "#CCFF00", opacity: creating ? 0.6 : 1 }]}
                onPress={handleCreateGroup}
              >
                <Text style={styles.submitBtnText}>{creating ? "Creating…" : "Create Squad 🚀"}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  badgePill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(204, 255, 0, 0.12)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(204, 255, 0, 0.25)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 8,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#CCFF00",
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
  },
  activeCard: {
    padding: 18,
    borderRadius: 20,
    marginBottom: 24,
  },
  activeCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  activeTitle: {
    fontSize: 16,
    fontWeight: "800",
  },
  activeSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  chatShortcutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  chatShortcutText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#000000",
  },
  emptyNotice: {
    fontSize: 12,
    fontStyle: "italic",
    marginTop: 4,
  },
  activeChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  squadPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  squadPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#10B981",
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 14,
  },
  guildsGrid: {
    gap: 14,
  },
  guildCard: {
    padding: 18,
    borderRadius: 20,
  },
  guildTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  guildIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  onlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  livePulse: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#10B981",
  },
  onlineText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#10B981",
  },
  guildName: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 4,
  },
  guildTopic: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 16,
  },
  guildFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
    paddingTop: 12,
  },
  memberCountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  memberCount: {
    fontSize: 12,
    fontWeight: "600",
  },
  joinBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 9999,
  },
  joinedBtn: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  joinBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#000000",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  // Create-squad modal (mirrors the Community "Create Post" modal)
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: { borderRadius: 24, borderWidth: 1.5, padding: 20, maxHeight: "90%" },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: { fontSize: 17, fontWeight: "900" },
  inputLabel: { fontSize: 12, fontWeight: "700", marginBottom: 6, marginTop: 10 },
  modalInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  textArea: { height: 70, textAlignVertical: "top" },
  tagPickerRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 4 },
  tagPickerChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
  },
  tagPickerText: { fontSize: 11 },
  submitBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: 9999,
    marginTop: 20,
    marginBottom: 10,
  },
  submitBtnText: { fontSize: 13, fontWeight: "900", color: "#000000" },
});
