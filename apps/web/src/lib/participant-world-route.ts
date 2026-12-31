const participantJourneyRoots = [
  "/today",
  "/dashboard",
  "/home",
  "/music",
  "/pulse",
  "/discover",
  "/discovery",
  "/discoveries",
  "/scenes",
  "/crews",
  "/creators",
  "/moments",
  "/venues",
  "/card",
  "/vault",
  "/progress",
  "/memories",
  "/demand",
  "/offers",
  "/drop",
  "/content-drops",
  "/search",
  "/pieces",
  "/portfolio",
  "/profile",
  "/wallet",
  "/saved",
  "/activity",
  "/earn",
  "/promoshare",
  "/growth/referrals",
];

const matchesRoot = (pathname: string, root: string) =>
  pathname === root || pathname.startsWith(`${root}/`);

export function isParticipantWorldRoute(
  pathname: string,
  search: string,
  activeRole?: string | null,
) {
  const view = new URLSearchParams(search).get("view");

  if (pathname === "/dashboard" && view === "studio") return false;
  if (pathname === "/dashboard" && view === "people") return true;
  if (pathname === "/today" || pathname === "/home") return (activeRole ?? "participant") === "participant";

  // Create launchpad and the participant Moment editor are part of Ask/Post.
  // Do not include /create/campaign or /create/bounty: those are separate operator flows.
  const participantCreate = pathname === "/create" || pathname === "/create/moment";
  return (
    (activeRole ?? "participant") === "participant" &&
    (participantCreate || participantJourneyRoots.some((root) => matchesRoot(pathname, root)))
  );
}
