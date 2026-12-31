import React, { createContext, useContext } from 'react';

interface SpatialModeContextValue {
  darkTheme: boolean;
  reducedMotion: boolean;
}

const SpatialModeContext = createContext<SpatialModeContextValue>({
  darkTheme: false,
  reducedMotion: false,
});

export const SpatialModeProvider: React.FC<{
  value: SpatialModeContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <SpatialModeContext.Provider value={value}>{children}</SpatialModeContext.Provider>
);

export function useSpatialMode(): SpatialModeContextValue {
  return useContext(SpatialModeContext);
}
