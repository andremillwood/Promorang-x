export type Mode = "static" | "motion" | "reduced";
export const experiment = "participation_motion_v1";

export function chooseMode(reduced: boolean, split: boolean, draw: () => number): Mode {
  if (reduced) return "reduced";
  if (!split) return "motion";
  try {
    const saved = localStorage.getItem(experiment);
    if (saved === "static" || saved === "motion") return saved;
    const mode = draw() < .5 ? "static" : "motion";
    localStorage.setItem(experiment, mode);
    return mode;
  } catch { return "static"; }
}

export function installMotion() {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const update = () => {
    document.documentElement.dataset.participation = chooseMode(
      preference.matches, import.meta.env.VITE_MOTION_SPLIT === "true", Math.random
    );
  };
  update();
  preference.addEventListener?.("change", update);
  return () => preference.removeEventListener?.("change", update);
}
