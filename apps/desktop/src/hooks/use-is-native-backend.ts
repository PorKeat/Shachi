"use client";

import { useSyncExternalStore } from "react";
import { isNativeBackend } from "@/services/native-backend";

const subscribe = () => () => {};
const getServerSnapshot = () => false;

export function useIsNativeBackend() {
  return useSyncExternalStore(subscribe, isNativeBackend, getServerSnapshot);
}
