"use client";

import { createContext, useContext, type ReactNode } from "react";

const MotionPreferenceContext = createContext(false);

export function MotionPreferenceProvider({
  reduced,
  children,
}: {
  reduced: boolean;
  children: ReactNode;
}) {
  return (
    <MotionPreferenceContext.Provider value={reduced}>
      {children}
    </MotionPreferenceContext.Provider>
  );
}

export function useAppReducedMotion() {
  return useContext(MotionPreferenceContext);
}
