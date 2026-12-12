import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../components/AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useUserRole } from "../context/UserRoleContext";
import { setCurrentUserSession, loginUserApi } from "../lib/api";

export default function LoginScreen({ navigation }) {
  const { login } = useUserRole();

  const [role, setRole] = useState("student"); // "student" | "mentor"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  // Alert.alert does nothing on web, so errors are shown inline instead.
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSelectRole = (selectedRole) => {
    if (selectedRole === "admin") {
      Alert.alert(
        "👑 Admin Console (Web Only)",
        "The BuildVerse Admin Console is hosted on the desktop web application (http://localhost:8080/admin).\n\nIn this mobile app, you can log in as a Student or Mentor.",
        [{ text: "Understood" }]
      );
      return;
    }

    setRole(selectedRole);
    setError("");
    if (selectedRole === "mentor") {
      setNotice("Mentors review student pull requests, guide mentees and publish courses.");
    } else {
      setNotice("Students build projects, track tasks, take courses and earn certificates.");
    }
  };

  const handleClearSession = () => {
    setEmail("");
    setPassword("");
    setError("");
    setNotice("");
  };

  const handleSubmit = async () => {
    if (busy) return;
    if (!email.trim() || !password.trim()) {
      setError("Enter your email address and password.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address, like you@example.com.");
      return;
    }

    setError("");
    setBusy(true);
    const result = await loginUserApi(email.trim(), password.trim());
    setBusy(false);

    if (!result.success) {
      setError(
        result.message ||
          "We couldn't sign you in. Check your email and password, or create an account."
      );
      return;
    }

    const detectedRole = result.user?.role || role;
    const isMentor = detectedRole === "mentor";
    const userPayload = {
      id: result.user?.id || result.user?._id || `u_${detectedRole}_1`,
      name: result.user?.name || (isMentor ? "Mentor Architect" : "Student Engineer"),
      email: result.user?.email || email.trim(),
      role: isMentor ? "Principal Architect & Lead Mentor" : "Student Software Engineer",
      avatar: result.user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${email.trim()}`,
    };

    setCurrentUserSession(userPayload);
    login(detectedRole, userPayload);
    // AppNavigator automatically mounts StudentTabs or MentorTabs via UserRoleContext isLoggedIn state
  };

  // Opens the app with sample data only: no account, no backend access.
  const handleDemo = () => {
    const isMentor = role === "mentor";
    const demoUser = isMentor
      ? { id: "demo_mentor", name: "Elena Rostova", email: "elena.rostova@buildverse.io", role: "Lead Mentor" }
      : { id: "demo_student", name: "Alex Chen", email: "alex.chen@buildverse.io", role: "Student Software Engineer" };
    const userPayload = {
      ...demoUser,
      avatar: isMentor
        ? "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200"
        : "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200",
    };
    setCurrentUserSession(userPayload);
    login(role, userPayload);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        {/* ATMOSPHERIC GLOW BLUR */}
        <View style={styles.ambientGlow} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* FLOATING CARD CONTAINER */}
          <View style={styles.authCard}>
            {/* BRAND HEADER & CLEAR SESSION */}
            <View style={styles.brandRow}>
              <Text style={styles.brandLogo}>
                buildverse<Text style={styles.brandDot}>.</Text>
              </Text>
              <TouchableOpacity activeOpacity={0.7} onPress={handleClearSession}>
                <Text style={styles.clearSessionText}>Clear form</Text>
              </TouchableOpacity>
            </View>

            {/* HEADINGS */}
            <View style={styles.headingWrap}>
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.subtitle}>
                Choose how you use BuildVerse, then sign in.
              </Text>
            </View>

            {/* NOTICE BANNER */}
            {!!notice && (
              <View style={styles.noticeBox}>
                <Ionicons name="information-circle-outline" size={16} color="#CCFF00" />
                <Text style={styles.noticeText}>{notice}</Text>
              </View>
            )}

            {/* SELECT PORTAL ROLE BOX */}
            <View style={styles.roleBox}>
              <Text style={styles.roleBoxLabel}>I AM A</Text>
              <View style={styles.roleGrid}>
                {/* STUDENT BUTTON */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.roleBtn,
                    role === "student" && styles.roleBtnActive,
                  ]}
                  onPress={() => handleSelectRole("student")}
                >
                  <Ionicons
                    name="people"
                    size={16}
                    color={role === "student" ? "#000000" : "#94A3B8"}
                  />
                  <Text
                    style={[
                      styles.roleBtnText,
                      role === "student" && styles.roleBtnTextActive,
                    ]}
                  >
                    Student
                  </Text>
                </TouchableOpacity>

                {/* MENTOR BUTTON */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.roleBtn,
                    role === "mentor" && styles.roleBtnActive,
                  ]}
                  onPress={() => handleSelectRole("mentor")}
                >
                  <Ionicons
                    name="school"
                    size={16}
                    color={role === "mentor" ? "#000000" : "#94A3B8"}
                  />
                  <Text
                    style={[
                      styles.roleBtnText,
                      role === "mentor" && styles.roleBtnTextActive,
                    ]}
                  >
                    Mentor
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* FORM INPUTS */}
            <View style={styles.formWrap}>
              {/* EMAIL */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@buildverse.io"
                  placeholderTextColor="#64748B"
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              {/* PASSWORD */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Password</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="••••••••"
                    placeholderTextColor="#64748B"
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={18}
                      color="#94A3B8"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {!!error && (
                <View style={styles.errorBox} accessibilityRole="alert">
                  <Ionicons name="alert-circle-outline" size={16} color="#F87171" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {/* SIGN IN BUTTON */}
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.submitBtn, busy && { opacity: 0.6 }]}
                onPress={handleSubmit}
                disabled={busy}
                accessibilityRole="button"
              >
                <Text style={styles.submitBtnText}>{busy ? "Signing in…" : "Sign In →"}</Text>
              </TouchableOpacity>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.demoBtn}
                onPress={handleDemo}
                accessibilityRole="button"
                accessibilityLabel={`Explore the demo as a ${role}`}
              >
                <Ionicons name="play-circle-outline" size={18} color="#CCFF00" />
                <Text style={styles.demoBtnText}>Explore the demo as a {role}</Text>
              </TouchableOpacity>
              <Text style={styles.demoHint}>No account needed. Uses sample projects and courses.</Text>
            </View>

            {/* FOOTER */}
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate("RegisterScreen")}>
                <Text style={styles.footerLink}>Create account</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#070A0E",
  },
  container: {
    flex: 1,
  },
  ambientGlow: {
    position: "absolute",
    top: -100,
    alignSelf: "center",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(16, 185, 129, 0.08)",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    paddingVertical: 32,
  },
  authCard: {
    backgroundColor: "#0E141D",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 10,
  },
  brandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  brandLogo: {
    fontSize: 20,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  brandDot: {
    color: "#CCFF00",
  },
  clearSessionText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#94A3B8",
    textDecorationLine: "underline",
  },
  headingWrap: {
    marginBottom: 18,
  },
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: "#94A3B8",
    marginTop: 6,
    lineHeight: 18,
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(204, 255, 0, 0.08)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(204, 255, 0, 0.2)",
    padding: 10,
    marginBottom: 16,
    gap: 8,
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    color: "#CCFF00",
    fontWeight: "600",
  },
  roleBox: {
    backgroundColor: "#131923",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    padding: 12,
    marginBottom: 20,
  },
  roleBoxLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 1,
    marginBottom: 10,
  },
  roleGrid: {
    flexDirection: "row",
    gap: 8,
  },
  roleBtn: {
    flex: 1,
    backgroundColor: "#192230",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  roleBtnActive: {
    backgroundColor: "#CCFF00",
    borderColor: "#CCFF00",
    shadowColor: "#CCFF00",
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  roleBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#94A3B8",
  },
  roleBtnTextActive: {
    color: "#000000",
    fontWeight: "800",
  },
  formWrap: {
    gap: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#94A3B8",
  },
  input: {
    height: 48,
    backgroundColor: "#131923",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 16,
    fontSize: 14,
    color: "#FFFFFF",
  },
  passwordWrap: {
    position: "relative",
    justifyContent: "center",
  },
  passwordInput: {
    paddingRight: 46,
  },
  eyeBtn: {
    position: "absolute",
    right: 14,
    height: "100%",
    justifyContent: "center",
  },
  submitBtn: {
    backgroundColor: "#CCFF00",
    height: 50,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    shadowColor: "#CCFF00",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderColor: "rgba(239, 68, 68, 0.35)",
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginTop: 4,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: "#FCA5A5",
    fontWeight: "600",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#1E2638",
  },
  dividerText: {
    fontSize: 12,
    color: "#64748B",
  },
  demoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "rgba(204, 255, 0, 0.4)",
    backgroundColor: "rgba(204, 255, 0, 0.06)",
    marginTop: 14,
  },
  demoBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#CCFF00",
  },
  demoHint: {
    fontSize: 11,
    color: "#64748B",
    textAlign: "center",
    marginTop: 8,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  footerText: {
    fontSize: 13,
    color: "#94A3B8",
  },
  footerLink: {
    fontSize: 13,
    fontWeight: "800",
    color: "#CCFF00",
  },
});
