"use client";

import { useCallback, useSyncExternalStore } from "react";

function subscribe() {
  return () => {};
}

function getPlatformModifier() {
  const platform = `${navigator.platform} ${navigator.userAgent}`;
  return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘" : "Ctrl";
}

function getServerModifier() {
  return "⌘";
}

export function usePlatformShortcuts() {
  const modifier = useSyncExternalStore(
    subscribe,
    getPlatformModifier,
    getServerModifier,
  );
  const shortcut = useCallback((key: string) => `${modifier}${key}`, [modifier]);

  return { modifier, shortcut };
}
