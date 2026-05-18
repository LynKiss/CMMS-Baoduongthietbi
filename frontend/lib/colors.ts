export type ThemeMode = "light" | "dark";

export const COLORS = {
  light: {
    primary: "#2563eb",
    primarySoft: "#93c5fd",
    primaryMuted: "#dbeafe",
    secondary: "#0f172a",
    background: "#ffffff",
    backgroundAlt: "#f8fbff",
    surface: "#ffffff",
    surfaceMuted: "#eef4ff",
    border: "#d7e5ff",
    text: "#10213d",
    textMuted: "#52627f",
    textSoft: "#7b8baa",
    success: "#1d9a6c",
    warning: "#d97706",
    danger: "#dc2626",
    shadow: "rgba(37, 99, 235, 0.10)",
    heroGlow: "rgba(147, 197, 253, 0.32)",
    canvasLine: "rgba(59, 130, 246, 0.18)",
    canvasNode: "rgba(96, 165, 250, 0.9)",
    linkStyle: {
      color: "#6a92e8",
    }
  },
  dark: {
    primary: "#60a5fa",
    primarySoft: "#1d4ed8",
    primaryMuted: "#0f274a",
    secondary: "#dce9ff",
    background: "#07111f",
    backgroundAlt: "#0b1729",
    surface: "#0d1d33",
    surfaceMuted: "#102543",
    border: "#1d3a64",
    text: "#e8f1ff",
    textMuted: "#9eb5d8",
    textSoft: "#7f98be",
    success: "#34d399",
    warning: "#f59e0b",
    danger: "#f87171",
    shadow: "rgba(2, 8, 23, 0.4)",
    heroGlow: "rgba(37, 99, 235, 0.28)",
    canvasLine: "rgba(147, 197, 253, 0.2)",
    canvasNode: "rgba(191, 219, 254, 0.92)",
  },
} as const;

export const getThemeColors = (mode: ThemeMode) => COLORS[mode];
