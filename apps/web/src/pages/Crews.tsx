import { TaskTabs } from "@/components/TaskTabs";
import { UsersRound, Flag, MapPinned, Network, UserPlus, PlusCircle } from "lucide-react";
import {
  DirectoryHeader,
  DirectoryAction,
} from "@/components/discovery/DirectoryHeader";
import { profileWorkspaceCopy } from "@/i18n/profile-workspace-copy";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CREW_RUN_ROLE_KEYS,
  CREW_RUN_ROLES,
  presentWorldRunTitle,
} from "@promorang/shared";
import { useAuth } from "@/contexts/AuthContext";
import { useExperienceActions, useMyCrew } from "@/hooks/usePeopleExperience";
import {
  ExperienceShell,
  QuietEmpty,
} from "@/components/people/ExperienceShell";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/i18n/I18nContext";

export default function Crews() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const crewQuery = useMyCrew();
  const { createCrew, joinCrew, setCrewRole } = useExperienceActions();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [manualInvite, setManualInvite] = useState(false);
  const [code, setCode] = useState("");
  const crew = crewQuery.data;
  const canInvite =
    crew?.viewerIsMember && crew.canInvite && Boolean(crew.inviteCode);
  const run = crew?.run;

  const copyInvite = async () => {
    if (!canInvite || !crew) return;
    try {
      await navigator.clipboard.writeText(crew.inviteCode);
      setManualInvite(false);
    } catch {
      setManualInvite(true);
      return;
    }
    toast({
      title: t("crews.inviteCopied"),
      description: t("crews.inviteCopiedCopy"),
    });
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    try {
      await createCrew.mutateAsync({ name: name.trim() });
      toast({ title: t("crews.formed"), description: t("crews.formedCopy") });
    } catch (error) {
      toast({
        title: t("crews.formFailed"),
        description: (error as Error).message,
        variant: "destructive",
      });
    }
  };

  const handleJoin = async () => {
    try {
      await joinCrew.mutateAsync(code.trim().toUpperCase());
      toast({ title: t("crews.youreIn"), description: t("crews.youreInCopy") });
    } catch (error) {
      toast({
        title: t("crews.joinFailed"),
        description: (error as Error).message,
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <ExperienceShell
        eyebrow={t("crews.eyebrow")}
        title={t("crews.who")}
        backTo="/dashboard"
      >
        <QuietEmpty
          title={t("crews.signInTitle")}
          copy={t("crews.signInCopy")}
          action={
            <Link to="/auth" className="text-sm font-bold text-primary">
              {t("common.signIn")}
            </Link>
          }
        />
      </ExperienceShell>
    );
  }

  const failed = crewQuery.isError || (crew && !crew.viewerIsMember);
  const title = (!failed && crew?.name) || t("guilds.crews");
  return (
    <ExperienceShell
      title={title}
      hero={
        <DirectoryHeader kind="scenes" title={title} area={t("crews.moveWith")}>
          <DirectoryAction to="/scenes">
            {t("publicHome.filterScenes")}
          </DirectoryAction>
          <DirectoryAction to="/profile">
            {profileWorkspaceCopy[locale].myProfile}
          </DirectoryAction>
        </DirectoryHeader>
      }
    >
      {crewQuery.isLoading ? (
        <p role="status">{t("common.loading")}</p>
      ) : failed ? (
        <div role="alert">
          <p>{t("launch.loadError")}</p>
          <button
            type="button"
            className="min-h-12 font-bold text-primary"
            disabled={crewQuery.isFetching}
            onClick={() => void crewQuery.refetch()}
          >
            {t("common.tryAgain")}
          </button>
        </div>
      ) : crew ? (
        <>
          <section className="overflow-hidden rounded-[1.6rem] border border-primary/30 bg-primary/10">
            {run?.imageUrl ? (
              <img
                src={run?.imageUrl}
                alt={presentWorldRunTitle(run?.title)}
                className="h-44 w-full object-cover sm:h-52"
              />
            ) : null}
            <div className="px-5 py-5">
              {run?.title && (
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-primary">
                  {presentWorldRunTitle(run.title)}
                </p>
              )}
              {run?.completed != null && run.total != null && (
                <p className="mt-2 text-3xl font-bold">
                  {t("crews.objectivesCounted", {
                    completed: run.completed,
                    total: run.total,
                  })}
                </p>
              )}
              <p className="mt-2 text-sm text-white/60">
                {crew.needsPeople
                  ? crew.needsPeople === 1
                    ? t("crews.needOne")
                    : t("crews.needMany", { count: crew.needsPeople })
                  : t("crews.showUp")}
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {canInvite && (
                  <button
                    type="button"
                    onClick={() => void copyInvite()}
                    className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-5 text-sm font-black text-black"
                  >
                    {t("crews.copyInvite", { code: crew.inviteCode })}
                  </button>
                )}
                {canInvite && manualInvite && (
                  <label role="status">
                    {profileWorkspaceCopy[locale].inviteManual}
                    <input
                      className="block min-h-11 w-full bg-transparent"
                      readOnly
                      value={crew.inviteCode}
                      onFocus={(event) => event.currentTarget.select()}
                    />
                  </label>
                )}
                <Link
                  to="/discover"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/15 px-5 text-sm font-bold text-white"
                >
                  {t("crews.findTonight")}
                </Link>
              </div>
            </div>
          </section>

          <TaskTabs label={title} tasks={[
            { id: "members", label: t("task.members"), icon: UsersRound, panel: (
              <section>
                <h2
                  key={crew.members?.length}
                  data-pm="progress"
                  className="text-2xl font-bold"
                >
                  {t("crews.people")}
                </h2>
                <div className="mt-3 space-y-2">
                  {crew.members?.map(
                    (member: {
                      userId: string;
                      name: string;
                      pathCue?: string | null;
                      pathTitle?: string | null;
                      runRole?: { key: string; title: string; job: string } | null;
                      house?: { key: string; title: string; color?: string } | null;
                    }) => (
                      <article
                        key={member.userId}
                        className="rounded-[1.4rem] border border-white/10 px-4 py-4"
                      >
                        <p className="text-xl font-bold">{member.name}</p>
                        <p className="mt-1 text-xs uppercase tracking-widest text-white/70">
                          {[
                            member.runRole?.title,
                            member.house
                              ? t("crews.houseSuffix", {
                                  title: member.house.title,
                                })
                              : null,
                            member.pathCue || t("crews.pathNotFormed"),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {member.userId === user.id && !member.runRole ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {CREW_RUN_ROLE_KEYS.map((role) => (
                              <button
                                key={role}
                                type="button"
                                disabled={setCrewRole.isPending}
                                onClick={() =>
                                  void setCrewRole
                                    .mutateAsync({ role })
                                    .catch((error) =>
                                      toast({
                                        title: t("crews.roleTaken"),
                                        description: (error as Error).message,
                                        variant: "destructive",
                                      }),
                                    )
                                }
                                className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-bold text-white/70"
                              >
                                {CREW_RUN_ROLES[role].title}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </article>
                    ),
                  )}
                </div>
              </section>
            ) },
            ...(run?.objectives?.length ? [{ id: "run", label: t("task.run"), icon: Flag, panel: (
              <section>
                <h2
                  key={
                    run?.objectives?.filter(
                      (item: { complete?: boolean }) => item.complete,
                    ).length
                  }
                  data-pm="progress"
                  className="text-2xl font-bold"
                >
                  {presentWorldRunTitle(run?.title)}
                </h2>
                <ol className="mt-3 space-y-2">
                  {(run?.objectives || []).map(
                    (objective: {
                      key: string;
                      title: string;
                      proof: string;
                      complete?: boolean;
                      imageUrl?: string | null;
                    }) => (
                      <li
                        key={objective.key}
                        className="overflow-hidden rounded-[1.4rem] border border-white/10"
                      >
                        {objective.imageUrl ? (
                          <img
                            src={objective.imageUrl}
                            alt={objective.title}
                            className="h-36 w-full object-cover"
                          />
                        ) : null}
                        <div className="px-4 py-4">
                          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-primary">
                            {objective.complete
                              ? t("crews.counted")
                              : t("crews.open")}
                          </p>
                          <p className="mt-1 text-xl font-bold">
                            {objective.title}
                          </p>
                          <p className="mt-1 text-sm text-white/75">
                            {objective.proof}
                          </p>
                        </div>
                      </li>
                    ),
                  )}
                </ol>
              </section>
            ) }] : []),
            ...(crew.places?.length ? [{ id: "places", label: t("task.places"), icon: MapPinned, panel: (
              <section>
                <h2 className="text-2xl font-bold">{t("crews.placesTitle")}</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {(crew.places || []).map(
                    (place: {
                      name: string;
                      area: string;
                      role: string;
                      imageUrl?: string | null;
                    }) => (
                      <article
                        key={place.name}
                        className="overflow-hidden rounded-[1.4rem] border border-white/10"
                      >
                        {place.imageUrl ? (
                          <img
                            src={place.imageUrl}
                            alt={place.name}
                            className="h-32 w-full object-cover"
                          />
                        ) : null}
                        <div className="px-4 py-3">
                          <p className="text-lg font-bold">{place.name}</p>
                          <p className="mt-1 text-xs text-white/45">
                            {place.area} · {place.role}
                          </p>
                        </div>
                      </article>
                    ),
                  )}
                </div>
              </section>
            ) }] : []),
            { id: "network", label: t("task.network"), icon: Network, panel: (
              <section className="rounded-[1.6rem] border border-white/10 px-5 py-5">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                  {t("crews.sceneScale")}
                </p>
                <h2 className="mt-2 text-2xl font-bold">{t("crews.federate")}</h2>
                <p className="mt-1 text-sm text-white/75">
                  {t("crews.federateCopy")}
                </p>
                <Link
                  to="/guilds"
                  className="mt-4 inline-block text-sm font-bold text-primary"
                >
                  {t("crews.openGuilds")}
                </Link>
              </section>
            ) },
          ]} />
        </>
      ) : (
        <div className="mx-auto w-full max-w-xl space-y-4">
          <p className="text-sm text-white/80 lg:col-span-2">
            {t("crews.copy")}
          </p>
          <TaskTabs label={title} tasks={[
            { id: "create", label: t("crews.formCta"), icon: PlusCircle, panel: (
              <section className="space-y-3 rounded-[1.6rem] border border-white/10 px-5 py-5">
                <label className="block text-sm text-white/60">
                  {t("crews.nameLabel")}
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="mt-2 h-12 w-full rounded-2xl border border-white/15 bg-white/5 px-4 text-white"
                  />
                </label>
                <button
                  type="button"
                  disabled={
                    createCrew.isPending || joinCrew.isPending || !name.trim()
                  }
                  onClick={() => void handleCreate()}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary text-sm font-black text-black disabled:opacity-60"
                >
                  {createCrew.isPending ? t("crews.forming") : t("crews.formCta")}
                </button>
              </section>
            ) },
            { id: "join", label: t("crews.joinCta"), icon: UserPlus, panel: (
              <section className="space-y-3 rounded-[1.6rem] border border-white/10 px-5 py-5">
                <label className="block text-sm text-white/60">
                  {t("crews.inviteCode")}
                  <input
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase())}
                    placeholder="CRW-XXXXXX"
                    className="mt-2 h-12 w-full rounded-2xl border border-white/15 bg-white/5 px-4 font-mono text-white uppercase"
                  />
                </label>
                <button
                  type="button"
                  disabled={
                    joinCrew.isPending || createCrew.isPending || !code.trim()
                  }
                  onClick={() => void handleJoin()}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-white/15 text-sm font-bold text-white disabled:opacity-60"
                >
                  {joinCrew.isPending ? t("crews.joining") : t("crews.joinCta")}
                </button>
              </section>
            ) },
          ]} />
        </div>
      )}
    </ExperienceShell>
  );
}
