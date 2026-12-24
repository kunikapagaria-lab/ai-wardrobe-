import { useSyncExternalStore } from "react";

// The 3D cabinet scene needs room to breathe; phones and small tablets get the tabbed phone closet.
const WIDE_QUERY = "(min-width: 1024px)";
const subscribe = (cb: () => void) => { const m = window.matchMedia(WIDE_QUERY); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
export const useWide = () => useSyncExternalStore(subscribe, () => window.matchMedia(WIDE_QUERY).matches, () => false);
