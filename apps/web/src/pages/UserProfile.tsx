import { ProgressEntry } from "@/components/participant/ParticipationProgress";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MusicReleaseShelf } from "@/music/MusicReleaseRow";
import { useState, useEffect } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { ProfileCommunity } from "@/components/people/ProfileCommunity";
import { FollowButton } from "@/components/FollowButton";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import { BrandImage } from "@/components/media/BrandImage";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { buildMomentPath } from "@/lib/discovery";
import { profileWorkspaceCopy } from "@/i18n/profile-workspace-copy";
import "./UserProfile.css";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import {
    Star,
    MapPin,
    Calendar,
    Shield,
    Share2,
    Copy,
    Link2,
    Archive,
    Settings,
    Grid,
    Bookmark,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { fetchProfileRow } from "@/lib/account-profile";
import VerifiedPioneerBadge from "@/components/pioneer/VerifiedPioneerBadge";
import { useI18n } from "@/i18n/I18nContext";

interface UserProfile {
    id: string;
    full_name: string;
    avatar_url: string | null;
    bio: string | null;
    location: string | null;
    created_at: string;
    is_verified: boolean;
    is_superhost: boolean;
}

interface ProfileStats {
    momentsHosted: number;
    momentsAttended: number | null;
    followers: number | null;
    following: number | null;
    rating?: number;
    reviewCount: number;
}

const UserProfilePage = () => {
    const { userId } = useParams<{ userId: string }>();
    const { user } = useAuth();
    const effectiveUserId = !userId || userId === "me" ? user?.id : userId;
    // Remount on account or subject change: private tabs and previous read results
    // must never survive a different viewer or profile.
    return <ProfileWorkspace key={JSON.stringify([user?.id, effectiveUserId])} effectiveUserId={effectiveUserId} />;
};

function ProfileWorkspace({ effectiveUserId }: { effectiveUserId?: string }) {
    const { t, formatNumber, locale } = useI18n();
    const copy = profileWorkspaceCopy[locale];
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const isOwnProfile = Boolean(effectiveUserId && user?.id === effectiveUserId);
    const tab = params.get("tab");
    const activeTab = isOwnProfile && (tab === "attended" || tab === "saved") ? tab : "hosted";
    const [retry, setRetry] = useState(0);
    const [tabRetry, setTabRetry] = useState(0);
    const [shareState, setShareState] = useState<"idle" | "copied" | "manual">("idle");
    const [loadedTab, setLoadedTab] = useState<string | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [stats, setStats] = useState<ProfileStats | null>(null);
    const [moments, setMoments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [tabLoading, setTabLoading] = useState(false);
    const [profileError, setProfileError] = useState<string | null>(null);
    const [statsError, setStatsError] = useState<string | null>(null);
    const [tabError, setTabError] = useState<string | null>(null);


    // 1. Fetch main user profile and aggregate stats
    useEffect(() => {
        let current = true;
        const fetchProfileData = async () => {
            if (!effectiveUserId) { setLoading(false); return; }

            setLoading(true);
            setProfileError(null);
            setStatsError(null);
            try {
                // Fetch profile from Supabase
                const { data, error } = await fetchProfileRow(supabase, effectiveUserId);

                if (!current) return;
                if (error) throw error;

                if (data) {
                    setProfile({
                        id: data.user_id || data.id || effectiveUserId,
                        full_name:
                            data.full_name || data.display_name || data.username ||
                            (isOwnProfile ? user?.user_metadata?.full_name : null) ||
                            t("profile.user"),
                        avatar_url:
                            data.avatar_url ||
                            (isOwnProfile ? user?.user_metadata?.avatar_url : null) ||
                            null,
                        bio: data.bio,
                        location: data.location,
                        created_at: data.created_at,
                        is_verified: false,
                        is_superhost: false,
                    });
                } else if (isOwnProfile && user) {
                    // The account can identify the current user, but it must not invent unsaved profile facts.
                    setProfile({
                        id: user.id,
                        full_name: user.user_metadata?.full_name || user.user_metadata?.user_name || t("profile.user"),
                        avatar_url: user.user_metadata?.avatar_url || null,
                        bio: null,
                        location: null,
                        is_verified: false,
                        is_superhost: false,
                        created_at: user.created_at
                    });
                } else {
                    setProfile(null);
                }

                try {
                    const [hostedResult, attendedResult, followersResult, followingResult] = await Promise.all([
                        supabase.from("view_public_moment_directory").select("id", { count: "exact" }).eq("host_id", effectiveUserId).eq("is_active", true).limit(500),
                        isOwnProfile
                            ? supabase.from("moment_participants").select("*", { count: "exact", head: true }).eq("user_id", effectiveUserId).eq("status", "checked_in")
                            : Promise.resolve({ count: null, error: null }),
                        isOwnProfile ? supabase.from("user_follows").select("*", { count: "exact", head: true }).eq("following_id", effectiveUserId) : Promise.resolve({count:null,error:null}),
                        isOwnProfile ? supabase.from("user_follows").select("*", { count: "exact", head: true }).eq("follower_id", effectiveUserId) : Promise.resolve({count:null,error:null}),
                    ]);

                    const statsQueryError =
                        hostedResult.error ||
                        attendedResult.error ||
                        followersResult.error ||
                        followingResult.error;
                    if (statsQueryError) throw statsQueryError;

                    const hostedMomentIds = (hostedResult.data || []).map((row: any) => row.id).filter(Boolean);
                    let ratings: number[] = [];
                    if (hostedMomentIds.length) {
                        const { data: reviewRows, error: reviewError } = await supabase
                            .from("moment_reviews")
                            .select("rating")
                            .in("moment_id", hostedMomentIds);
                        if (!reviewError) {
                            ratings = (reviewRows || [])
                                .map((row) => row.rating)
                                .filter((rating): rating is number => typeof rating === "number" && Number.isFinite(rating));
                        }
                    }
                    const rating = ratings.length
                        ? Math.round((ratings.reduce((sum, value) => sum + value, 0) / ratings.length) * 10) / 10
                        : undefined;

                    if (!current) return;
                    setStats({
                        momentsHosted: hostedResult.count ?? hostedMomentIds.length,
                        momentsAttended: isOwnProfile ? attendedResult.count ?? null : null,
                        followers: followersResult.count ?? null,
                        following: followingResult.count ?? null,
                        rating,
                        reviewCount: ratings.length,
                    });
                } catch (statsQueryError) {
                    if (!current) return;
                    console.error("Error fetching profile stats:", statsQueryError);
                    setStats(null);
                    setStatsError("Profile counts are unavailable.");
                }
            } catch (err) {
                if (!current) return;
                console.error("Error fetching profile:", err);
                setProfile(null);
                setStats(null);
                setProfileError("Profile data could not be loaded.");
            } finally {
                if (current) setLoading(false);
            }
        };

        void fetchProfileData();
        return () => { current = false; };
    }, [effectiveUserId, isOwnProfile, user?.id, retry, t]);

    // 2. Fetch tab content only from sources the current viewer is allowed to read.
    useEffect(() => {
        let current = true;
        const fetchTabMoments = async () => {
            if (!effectiveUserId) return;
            setTabLoading(true);
            setTabError(null);
            try {
                if (activeTab === "hosted") {
                    const { data, error } = await supabase
                        .from("view_public_moment_directory")
                        .select("*")
                        .eq("host_id", effectiveUserId)
                        .eq("is_active", true)
                        .order("starts_at", { ascending: false });
                    if (error) throw error;
                    if (current) setMoments(data || []);
                } else if (activeTab === "attended") {
                    const { data, error } = await supabase
                        .from("moment_participants")
                        .select("moment_id, moments(*)")
                        .eq("user_id", effectiveUserId)
                        .eq("status", "checked_in");
                    if (error) throw error;
                    if (current) setMoments((data || []).map((item: any) => item.moments).filter(Boolean));
                } else {
                    const { data: savedRows, error: savedError } = await (supabase as any)
                        .from("saved_moments")
                        .select("moment_id")
                        .eq("user_id", effectiveUserId)
                        .order("created_at", { ascending: false });
                    if (savedError) throw savedError;

                    const ids = [...new Set((savedRows || []).map((row: any) => row.moment_id).filter(Boolean))];
                    if (!ids.length) {
                        if (current) setMoments([]);
                    } else {
                        const { data, error } = await supabase.from("moments").select("*").in("id", ids);
                        if (error) throw error;
                        if (current) setMoments(data || []);
                    }
                }
            } catch (err) {
                if (!current) return;
                console.error("Error fetching moments for tab:", err);
                setMoments([]);
                setTabError("This profile section could not be loaded.");
            } finally {
                if (current) { setLoadedTab(activeTab); setTabLoading(false); }
            }
        };

        void fetchTabMoments();
        return () => { current = false; };
    }, [effectiveUserId, activeTab, isOwnProfile, tabRetry]);

    const profileHref = profile ? `/profile/${encodeURIComponent(profile.id)}` : "";
    const shareUrl = profileHref && new URL(profileHref, window.location.origin).href;
    async function shareProfile(copyOnly = false) {
        if (!shareUrl || !profile) return;
        setShareState("idle");
        try {
            if (!copyOnly && navigator.share) { await navigator.share({ title: profile.full_name, url: shareUrl }); return; }
            await navigator.clipboard.writeText(shareUrl);
            setShareState("copied");
        } catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError")) setShareState("manual");
        }
    }

    if (loading) return <div className="participation-surface profile-workspace"><div className="profile-workspace-inner profile-workspace-inner--ready" aria-busy="true"><div className="profile-header"><div className="profile-identity"><Skeleton className="h-20 w-20 rounded-full shrink-0" /><div className="space-y-2 min-w-0 flex-1"><Skeleton className="h-7 w-2/3" /><Skeleton className="h-4 w-1/2" /></div></div><Skeleton className="mt-4 h-11 w-full" /></div><div className="profile-activity"><Skeleton className="mb-4 h-12 w-full" /><div className="profile-grid"><Skeleton className="h-64 w-full rounded-xl" /><Skeleton className="h-64 w-full rounded-xl" /></div></div></div></div>;

    if (profileError || !profile) return <div className="participation-surface profile-workspace"><div className="profile-workspace-inner profile-empty" role={profileError ? "alert" : undefined}><h1>{profileError ? copy.unavailable : t("profile.notFound")}</h1>{profileError ? <Button variant="outline" onClick={() => setRetry(v => v + 1)}>{copy.retry}</Button> : <Button asChild variant="outline"><Link to="/discover">{t("saved.explore")}</Link></Button>}</div></div>;

    const sections = [
        { id: "hosted", label: t("profile.hosted"), icon: Grid },
        ...(isOwnProfile ? [{ id: "attended", label: t("profile.attended"), icon: Calendar }, { id: "saved", label: t("profile.saved"), icon: Bookmark }] : []),
    ];
    const counts = stats ? [
        { value: stats.momentsHosted, label: copy.hosted },
        ...(isOwnProfile ? [{ value: stats.momentsAttended, label: copy.checkedIn }] : []),
        { value: stats.followers, label: t("creatorProfile.followers") },
        { value: stats.following, label: t("launch.following") },
    ].filter(item => item.value != null && item.value > 0) : [];
    return (
        <div className="participation-surface profile-workspace">
            <div className="profile-workspace-inner profile-workspace-inner--ready">
                <header className="profile-header">
                    <div className="profile-identity">
                        <Avatar className="profile-avatar">
                            <AvatarImage src={profile.avatar_url || undefined} alt="" className="object-cover" />
                            <AvatarFallback>{profile.full_name.slice(0, 1).toUpperCase() || "?"}</AvatarFallback>
                        </Avatar>
                        <div className="profile-name">
                            <h1>{profile.full_name}</h1>
                            {profile.location ? <p><MapPin size={15} aria-hidden="true" />{profile.location}</p> : null}
                            <VerifiedPioneerBadge beneficiaryType="user" beneficiaryId={profile.id} />
                            {profile.is_verified ? <span><Shield size={14} aria-hidden="true" />{t("profile.verified")}</span> : null}
                            {profile.is_superhost ? <span><Star size={14} aria-hidden="true" />{t("profile.superhost")}</span> : null}
                        </div>
                    </div>
                    {profile.bio ? <p className="profile-bio">{profile.bio}</p> : null}
                    {counts.length ? <dl className="profile-counts">{counts.map(item => <div key={item.label}><dd>{formatNumber(item.value!)}</dd><dt>{item.label}</dt></div>)}</dl> : null}
                    {statsError ? <p className="profile-secondary" role="status">{copy.countsUnavailable}</p> : null}
                    {stats?.rating !== undefined ? <p className="profile-rating"><Star size={16} aria-hidden="true" />{formatNumber(stats.rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} <span>{copy.reviews.replace("{count}", formatNumber(stats.reviewCount))}</span></p> : null}
                    <div className="profile-actions" data-owner={isOwnProfile}>
                        {isOwnProfile ? <Link className="profile-primary" to="/dashboard/settings"><Settings size={18} aria-hidden="true" />{t("profile.edit")}</Link> : <FollowButton userId={profile.id} variant="compact" className="profile-primary" onFollowChange={() => setRetry(v => v + 1)} />}
                        {isOwnProfile && shareUrl ? (
                            <Dialog onOpenChange={() => setShareState("idle")}>
                                <DialogTrigger asChild>
                                    <button type="button" className="profile-secondary-action" data-profile-link>
                                        <Link2 size={18} aria-hidden />{copy.link}
                                    </button>
                                </DialogTrigger>
                                <DialogContent aria-describedby={undefined} className="max-h-[90dvh] w-[94vw] overflow-y-auto rounded-2xl sm:max-w-md">
                                    <DialogTitle>{copy.link}</DialogTitle>
                                    <section className="profile-public-link">
                                        <label htmlFor="profile-public-url">{copy.publicProfile}</label>
                                        <div>
                                            <input id="profile-public-url" readOnly dir="ltr" value={shareUrl} onFocus={e => e.currentTarget.select()} />
                                            <button aria-label={copy.copyLink} type="button" onClick={() => void shareProfile(true)}>
                                                <Copy aria-hidden size={18} />
                                            </button>
                                        </div>
                                        {shareState === "manual" && <p role="status">{copy.manual}</p>}
                                        {shareState === "copied" && <p role="status">{copy.copied}</p>}
                                    </section>
                                    <button type="button" className="profile-secondary-action" onClick={() => void shareProfile()}>
                                        <Share2 size={18} aria-hidden />{copy.share}
                                    </button>
                                </DialogContent>
                            </Dialog>
                        ) : (
                            <button type="button" className="profile-secondary-action" onClick={() => void shareProfile()}><Share2 size={18} aria-hidden="true" />{copy.share}</button>
                        )}
                        {isOwnProfile ? <Link className="profile-secondary-action" to="/vault"><Archive size={18} aria-hidden="true" />{copy.vault}</Link> : null}
                    </div>
                    {!isOwnProfile && shareState === "copied" ? <p role="status" className="profile-secondary">{copy.copied}</p> : null}
                    {!isOwnProfile && shareState === "manual" ? <label className="profile-manual-share">{copy.copyLink}<input readOnly value={shareUrl || ""} onFocus={event => event.currentTarget.select()} /></label> : null}
                </header>
                <div className="profile-activity">
                {isOwnProfile ? <ProgressEntry compact /> : null}
                {isOwnProfile && effectiveUserId ? <ProfileCommunity key={effectiveUserId} userId={effectiveUserId} /> : null}
                {effectiveUserId===profile.id ? <MusicReleaseShelf key={"music:"+profile.id} publisher={profile.id}/>:null}
                <nav className="profile-tabs" aria-label={copy.sections}>
                    {sections.map(section => <button key={section.id} type="button" aria-pressed={activeTab === section.id} className={cn(activeTab === section.id && "profile-tab-active")} onClick={() => setParams(previous => {const next = new URLSearchParams(previous); if (section.id === "hosted") next.delete("tab"); else next.set("tab", section.id); return next;})}><section.icon size={18} aria-hidden="true" />{section.label}</button>)}
                </nav>
                {isOwnProfile && activeTab === "saved" && <Link className="profile-secondary-action" to="/saved"><Bookmark size={16} aria-hidden />{t("saved.collections")}</Link>}
                {tabLoading || loadedTab !== activeTab ? <div className="profile-grid" aria-busy="true"><Skeleton className="h-64 rounded-xl" /><Skeleton className="h-64 rounded-xl" /></div> : tabError ? <div className="profile-empty" role="alert"><p>{copy.sectionUnavailable}</p><Button variant="outline" onClick={() => setTabRetry(n => n + 1)}>{copy.retry}</Button></div> : moments.length ? (
                    <div className="profile-grid">
                        {moments.filter(moment => moment.id && moment.title?.trim()).map(moment => {
                            let date = "";
                            if (moment.starts_at && moment.timezone && Number.isFinite(Date.parse(moment.starts_at))) {
                                try { date = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric", timeZone: moment.timezone }).format(new Date(moment.starts_at)); } catch { /* source timezone unavailable */ }
                            }
                            return <ParticipationLinkRow key={moment.id} to={buildMomentPath(moment)} dataKind="moment" artwork title={moment.title} media={moment.image_url ? <BrandImage selectionKey={moment.id} src={moment.image_url} title={moment.title} category={moment.category} kind="moment" /> : <div className="profile-artwork-neutral"><Calendar size={36} aria-hidden="true" /></div>} metadata={date || undefined} context={moment.venue_name || moment.location || undefined} actionLabel={t("momentCard.viewDetails")} />;
                        })}
                    </div>
                ) : <div className="profile-empty"><p>{activeTab === "hosted" ? copy.noHosted : activeTab === "attended" ? copy.noAttended : copy.noSaved}</p>{isOwnProfile && <Button asChild variant="outline"><Link to="/discover">{t("saved.explore")}</Link></Button>}</div>}
                </div>
            </div>
        </div>
    );
}

export default UserProfilePage;
