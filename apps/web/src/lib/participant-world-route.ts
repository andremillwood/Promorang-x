const participantJourneyRoots = [
  "/today",
  "/dashboard",
  "/home",
  "/discover",
  "/discovery",
  "/discoveries",
  "/scenes",
  "/moments",
  "/venues",
  "/card",
  "/vault",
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

// Explicit personal navigation retains shell context without changing the active role.
const explicitPeopleNavigation = new Set(["/discover", "/card", "/vault", "/demand"]);

export function participantShellNavHref(to: string, activeRole?: string | null) {
  if (!activeRole || activeRole === "participant") return to;
  const [pathname, search = ""] = to.split("?", 2);
  if (!explicitPeopleNavigation.has(pathname)) return to;
  const params = new URLSearchParams(search);
  params.set("view", "people");
  return `${pathname}?${params}`;
}

export function isParticipantWorldRoute(
  pathname: string,
  search: string,
  activeRole?: string | null,
) {
  const view = new URLSearchParams(search).get("view");

  if (pathname === "/dashboard" && view === "studio") return false;
  if (pathname === "/dashboard" && view === "people") return true;
  if (view === "people" && explicitPeopleNavigation.has(pathname)) return true;
  if (pathname === "/today") return true;
  if (pathname === "/home") return true;

  return (
    (activeRole ?? "participant") === "participant" &&
    participantJourneyRoots.some((root) => matchesRoot(pathname, root))
  );
}
