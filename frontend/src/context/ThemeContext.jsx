import { createContext, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { revealTheme } from "../services/themeTransition.js";
import { loadSettings, saveSettings } from "../services/api.js";

const ThemeContext = createContext(null);
const valid = value => ["light", "dark", "system"].includes(value) ? value : "dark";
export function ThemeProvider({ children }) {
  const [theme, updateTheme] = useState(() => valid(loadSettings().theme));
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  const resolvedTheme = theme === "system" ? (systemDark ? "dark" : "light") : theme;
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const change = e => setSystemDark(e.matches);
    const sync = () => updateTheme(valid(loadSettings().theme));
    media.addEventListener("change", change);
    window.addEventListener("storage", sync);
    window.addEventListener("settings:changed", sync);
    return () => { media.removeEventListener("change", change); window.removeEventListener("storage", sync); window.removeEventListener("settings:changed", sync); };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);
  const setTheme = (choice, origin) => {
    const next = valid(choice);
    const resolved = next === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : next;
    revealTheme(() => {
      saveSettings({ theme: next });
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
      flushSync(() => updateTheme(next));
      window.dispatchEvent(new Event("settings:changed"));
    }, origin, resolved);
  };
  return <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
