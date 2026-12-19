import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";

export const palettes = {
  light: {
    bg: "#f4f8fb", card: "#ffffff", text: "#12303f", textStrong: "#0a2540", muted: "#455f70", hint: "#5b7384",
    border: "#d3e1ea", borderSoft: "#e4edf3", primary: "#0b5cab", onPrimary: "#ffffff", primarySoft: "#e7f1fb",
    primarySoftBorder: "#bfd9f1", price: "#0a4a8a", error: "#b42318", errorSoft: "#fdeceb", imageBg: "#edf5fa", overlay: "rgba(5,20,24,0.92)",
    accent: "#0fa3b1", accentSoft: "#e0f6f8", success: "#0f7a4a", successSoft: "#e3f5ec", warn: "#8a5300", warnSoft: "#fff3dc", scrim: "rgba(8,25,40,0.5)"
  },
  dark: {
    bg: "#07131c", card: "#0e2130", text: "#e3eef5", textStrong: "#f2f8fc", muted: "#a9c0cf", hint: "#86a0b1",
    border: "#223a4b", borderSoft: "#1a2f3e", primary: "#5fb0f5", onPrimary: "#04182b", primarySoft: "#12324a",
    primarySoftBorder: "#1f4e74", price: "#8cc9fa", error: "#ff8a80", errorSoft: "#3d1a18", imageBg: "#16303f", overlay: "rgba(0,0,0,0.95)",
    accent: "#38c6d3", accentSoft: "#0f3540", success: "#5fd49b", successSoft: "#10382a", warn: "#f5c26b", warnSoft: "#3a2c0f", scrim: "rgba(0,0,0,0.65)"
  }
};
export type Colors = typeof palettes.light;
export type ThemeMode = "system" | "light" | "dark";

type ThemeValue = { colors: Colors; isDark: boolean; mode: ThemeMode; setMode: (m: ThemeMode) => void; toggle: () => void };
const ThemeContext = createContext<ThemeValue | null>(null);
const STORAGE_KEY = "aquapure.themeMode";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>("system");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((v) => { if (v === "light" || v === "dark" || v === "system") setModeState(v); }).catch(() => undefined);
  }, []);

  const isDark = mode === "system" ? system === "dark" : mode === "dark";
  const setMode = useCallback((m: ThemeMode) => { setModeState(m); AsyncStorage.setItem(STORAGE_KEY, m).catch(() => undefined); }, []);
  const toggle = useCallback(() => setMode(isDark ? "light" : "dark"), [isDark, setMode]);
  const value = useMemo(() => ({ colors: isDark ? palettes.dark : palettes.light, isDark, mode, setMode, toggle }), [isDark, mode, setMode, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext);
  if (!v) throw new Error("useTheme must be used inside <ThemeProvider>");
  return v;
}
