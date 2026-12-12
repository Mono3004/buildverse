import React, { forwardRef } from "react";
import { StyleSheet, Text as RNText, TextInput as RNTextInput } from "react-native";

// Same fonts as the web app: DM Sans for body, Space Grotesk for headings.
const DM = { 100: "DMSans_400Regular", 200: "DMSans_400Regular", 300: "DMSans_400Regular", 400: "DMSans_400Regular", 500: "DMSans_500Medium", 600: "DMSans_600SemiBold", 700: "DMSans_700Bold", 800: "DMSans_800ExtraBold", 900: "DMSans_800ExtraBold" };
const SG = { 500: "SpaceGrotesk_500Medium", 600: "SpaceGrotesk_600SemiBold", 700: "SpaceGrotesk_700Bold", 800: "SpaceGrotesk_700Bold", 900: "SpaceGrotesk_700Bold" };

export function fontFor(style) {
  const s = StyleSheet.flatten(style) || {};
  if (s.fontFamily) return s; // keep explicit families like monospace
  if (s.fontWeight == null && s.fontSize == null) return style; // nested text inherits the parent's font
  const w = s.fontWeight === "bold" ? 700 : Number(s.fontWeight) || 400;
  const heading = w >= 600 && (s.fontSize || 14) >= 17;
  // the family already carries the weight; a leftover fontWeight makes Android fake-bold it
  return { ...s, fontWeight: undefined, fontFamily: heading ? SG[w] || SG[700] : DM[w] };
}

export const Text = forwardRef((props, ref) => <RNText ref={ref} {...props} style={fontFor(props.style)} />);
export const TextInput = forwardRef((props, ref) => <RNTextInput ref={ref} {...props} style={fontFor(props.style)} />);
