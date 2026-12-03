import React, { createContext, useContext, useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export type AccentColor = 'royal' | 'coral' | 'electric' | 'cyan' | 'emerald' | 'vibrant';
export type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  accentColor: AccentColor;
  setAccentColor: (color: AccentColor) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [accentColor, setAccentColorState] = useState<AccentColor>(() => {
    const saved = localStorage.getItem('studentAccentColor') as AccentColor | null;
    return saved || 'electric';
  });

  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('theme') as ThemeMode | null;
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.dataset.accent = accentColor;
    localStorage.setItem('studentAccentColor', accentColor);
  }, [accentColor]);

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    localStorage.setItem('theme', themeMode);

    if (Capacitor.isNativePlatform()) {
      const syncStatusBar = async () => {
        try {
          await StatusBar.setOverlaysWebView({ overlay: false });
          await StatusBar.setBackgroundColor({
            color: themeMode === 'dark' ? '#121212' : '#FFFFFF',
          });
          await StatusBar.setStyle({
            style: themeMode === 'dark' ? Style.Dark : Style.Light,
          });
        } catch (err) {
          console.error('StatusBar sync error:', err);
        }
      };
      syncStatusBar();
    }
  }, [themeMode]);

  const setAccentColor = (color: AccentColor) => {
    setAccentColorState(color);
  };

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
  };

  const toggleThemeMode = () => {
    setThemeModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider
      value={{ accentColor, setAccentColor, themeMode, setThemeMode, toggleThemeMode }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
