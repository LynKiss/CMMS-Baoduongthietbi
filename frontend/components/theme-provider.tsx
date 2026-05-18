"use client";

import {
  createContext,
  CSSProperties,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { App as AntApp, ConfigProvider, theme as antdTheme } from "antd";
import { COLORS, ThemeMode } from "@/lib/colors";

type ThemeContextValue = {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  colors: (typeof COLORS)[ThemeMode];
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "cmms-theme";

const buildThemeStyle = (theme: ThemeMode): CSSProperties => {
  const palette = COLORS[theme];

  return {
    ["--color-primary" as string]: palette.primary,
    ["--color-primary-soft" as string]: palette.primarySoft,
    ["--color-primary-muted" as string]: palette.primaryMuted,
    ["--color-secondary" as string]: palette.secondary,
    ["--color-background" as string]: palette.background,
    ["--color-background-alt" as string]: palette.backgroundAlt,
    ["--color-surface" as string]: palette.surface,
    ["--color-surface-muted" as string]: palette.surfaceMuted,
    ["--color-border" as string]: palette.border,
    ["--color-text" as string]: palette.text,
    ["--color-text-muted" as string]: palette.textMuted,
    ["--color-text-soft" as string]: palette.textSoft,
    ["--color-success" as string]: palette.success,
    ["--color-warning" as string]: palette.warning,
    ["--color-danger" as string]: palette.danger,
    ["--color-shadow" as string]: palette.shadow,
    ["--color-hero-glow" as string]: palette.heroGlow,
    ["--color-canvas-line" as string]: palette.canvasLine,
    ["--color-canvas-node" as string]: palette.canvasNode,
  };
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === "undefined") {
      return "light";
    }

    const storedTheme = window.localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    if (storedTheme) {
      return storedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      toggleTheme: () => setTheme((current) => (current === "light" ? "dark" : "light")),
      colors: COLORS[theme],
    }),
    [theme]
  );

  return (
    <ThemeContext.Provider value={value}>
      <ConfigProvider
        theme={{
          algorithm:
            theme === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
          token: {
            colorPrimary: value.colors.primary,
            colorBgBase: value.colors.background,
            colorTextBase: value.colors.text,
            colorBorder: value.colors.border,
            borderRadius: 14,
            fontFamily: "var(--font-jakarta), sans-serif",
          },
          components: {
            Layout: {
              bodyBg: value.colors.backgroundAlt,
              siderBg: theme === "dark" ? "#08111f" : value.colors.surface,
              headerBg: value.colors.surface,
            },
            Menu: {
              itemBg: "transparent",
              itemColor: value.colors.textMuted,
              itemSelectedBg: value.colors.primaryMuted,
              itemSelectedColor: value.colors.primary,
              itemHoverColor: value.colors.primary,
            },
          },
        }}
      >
        <AntApp>
          <div style={buildThemeStyle(theme)} className="app-theme">
            {children}
          </div>
        </AntApp>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }

  return context;
};
