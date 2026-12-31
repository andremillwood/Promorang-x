import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Users, Sparkles, Building2, Store, ArrowLeft, Eye, EyeOff, PlayCircle, Briefcase, Mail } from "lucide-react";
import authHero from "@/assets/public-home-nightlife-hero.jpg";
import { InstalledWelcome, hasInstalledWelcomeEntry, markInstalledWelcomeSeen } from "@/components/welcome/InstalledWelcome";
import { z } from "zod";
import { DEMO_EMAIL_STORAGE_KEY, DemoRole } from "@/lib/demo-session";
import { captureGrowthAttribution, markPendingSignup, trackGrowthEvent } from "@/lib/marketing-attribution";
import { trackMetaEvent } from "@/components/MetaPixel";
import { useI18n } from "@/i18n/I18nContext";
import { authIntendedCue } from "@/i18n/auth-intended-cue";
import "./AuthIntendedSignup.css";
import { localizeLens } from "@/i18n/localize";
import { isCommercialNext, persistPostAuthNext, roleFromNext, sanitizePostAuthNext } from "@/lib/post-auth-next";
import { promoCardAimFromNext, writePromoCardAim } from "@/lib/promocard-aim";
import { persistPreferredRole } from "@/lib/commercial-intent";
import {
  AFTRHRS_COPY,
  AFTRHRS_PATHS,
  clearIntendedStakeholder,
  getStakeholderLens,
  isAftrHrsAuthIntent,
  rememberIntendedStakeholder,
  resolveIntendedStakeholderRole,
} from "@promorang/shared";

type UserRole = "participant" | "creator" | "host" | "brand" | "merchant" | "agency" | "promoter";

const roleInfo: Record<UserRole, { icon: typeof Users }> = {
 participant:{icon:Users},creator:{icon:PlayCircle},host:{icon:Sparkles},brand:{icon:Building2},merchant:{icon:Store},agency:{icon:Briefcase},promoter:{icon:Users},
};

const AuthPage = () => {
  const { t: webT } = useI18n();
  const { t, locale } = useI18n();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [selectedRole, setSelectedRole] = useState<UserRole>("participant");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [demoEmail, setDemoEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showRolePicker, setShowRolePicker] = useState(false);
  const [showDemoAccess, setShowDemoAccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const authHeading = useRef<HTMLHeadingElement>(null);

  const { signIn, signUp, demoSignIn, signInWithGoogle, user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const commercialIntent = searchParams.get("intent");
  const fromState = (location.state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from;
  const nextFromState = fromState ? `${fromState.pathname || ""}${fromState.search || ""}${fromState.hash || ""}` : "";
  const nextPath = searchParams.get("next") || nextFromState;
  const returnOffer = nextPath?.startsWith("/participate/") ? sanitizePostAuthNext(nextPath) : null;
  const hostReturn = isCommercialNext(nextPath);
  const selectedPlan = searchParams.get("plan");
  const selectedSku = searchParams.get("sku");
  const intendedRole = resolveIntendedStakeholderRole({
    role: searchParams.get("role"),
    next: nextPath,
  });
  const hasBusinessIntent = hostReturn
    || ["brand", "merchant", "agency", "host"].includes(intendedRole || "")
    || ["commercial", "business", "pricing", "activation"].includes(commercialIntent || "")
    || (mode === "signup" && ["brand", "merchant", "agency", "host"].includes(selectedRole));
  const intendedLens = intendedRole ? localizeLens(getStakeholderLens(intendedRole), t) : null;
  const authSchema = z.object({
    email: z.string().email(t("auth.errorEmail")),
    password: z.string().min(6, t("auth.passwordMin")),
    fullName: z.string().min(2, t("auth.nameMin")).optional(),
  });
  const aftrHrsAuth = isAftrHrsAuthIntent(commercialIntent, nextPath);
  const unlockAim = aftrHrsAuth ? null : promoCardAimFromNext(nextPath);
  // Presentation only, restricted to a stakeholder-intended signup with the
  // existing role picker. Do not compact offer/unlock, AFTRHRS or login paths.
  const compactIntendedSignup = mode === "signup" && showRolePicker && !aftrHrsAuth && !returnOffer && !unlockAim && !!intendedLens && !!intendedRole && intendedRole !== "participant";
  const compactCue = (authIntendedCue[locale] || authIntendedCue.en)[selectedRole];
  const localizedRoleInfo: Record<UserRole, { title: string; description: string }> = {
 promoter:{title:t("activation.promoter"),description:t("activation.promoterDesc")},
    participant: { title: t("auth.participant"), description: t("persona.explorerDesc") },
    creator: { title: t("auth.creator"), description: t("persona.creatorDesc") },
    host: { title: t("auth.host"), description: t("persona.mayorDesc") },
    brand: { title: t("auth.brand"), description: t("persona.brandDesc") },
    merchant: { title: t("auth.merchant"), description: t("persona.merchantDesc") },
    agency: { title: t("auth.agency"), description: t("persona.agencyDesc") },
  };

  useEffect(() => {
    if (authLoading || !user) return;
    persistPostAuthNext(nextPath);
    navigate(aftrHrsAuth ? (sanitizePostAuthNext(nextPath) || AFTRHRS_PATHS.claimReturn) : "/post-login", { replace: true });
  }, [authLoading, user, nextPath, navigate, aftrHrsAuth]);

  useEffect(() => {
    captureGrowthAttribution();
    persistPostAuthNext(nextPath);
    const explicitRole = searchParams.get("role");
    if (!explicitRole && !nextPath) {
      clearIntendedStakeholder(sessionStorage);
    } else {
      rememberIntendedStakeholder(sessionStorage, {
        role: explicitRole || intendedRole,
        next: nextPath,
      });
    }
    const aimed = promoCardAimFromNext(nextPath);
    if (aimed) writePromoCardAim(aimed);
    setMode(searchParams.get("mode") === "signup" ? "signup" : "login");
    setShowDemoAccess(false);
    setSelectedRole("participant");
    setShowRolePicker(false);
    const requestedRole = intendedRole || roleFromNext(nextPath);
    if (!requestedRole || requestedRole === "admin") return;
    if (Object.prototype.hasOwnProperty.call(roleInfo, requestedRole)) {
      persistPreferredRole(requestedRole as UserRole);
      setSelectedRole(requestedRole as UserRole);
      setShowRolePicker(requestedRole !== "participant");
    }
  }, [nextPath, searchParams, intendedRole]);

  useEffect(() => {
    const savedDemoEmail = localStorage.getItem(DEMO_EMAIL_STORAGE_KEY);
    if (savedDemoEmail) {
      setDemoEmail(savedDemoEmail);
    }
  }, []);

  const validateForm = () => {
    try {
      if (mode === "signup") {
        authSchema.parse({ email, password, fullName });
      } else {
        authSchema.omit({ fullName: true }).parse({ email, password });
      }
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            const field = err.path[0] as string;
            newErrors[field] = field === "email"
              ? t("auth.errorEmail")
              : field === "password"
                ? t("auth.errorPassword")
                : t("auth.errorName");
          }
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      if (mode === "login") {
        const { error } = await signIn(email, password);
        if (error) {
          toast({
            title: t("auth.signInError"),
            description: error.message === "Invalid login credentials"
              ? t("auth.invalidCredentials")
              : error.message,
            variant: "destructive",
          });
        } else {
          persistPostAuthNext(nextPath);
          navigate(
            aftrHrsAuth
              ? (sanitizePostAuthNext(nextPath) || AFTRHRS_PATHS.claimReturn)
              : "/post-login",
            { replace: true },
          );
        }
      } else {
        persistPreferredRole(selectedRole);
        void trackGrowthEvent({
          eventName: "signup_started",
          journey: ["participant","creator","promoter"].includes(selectedRole) ? "participant" : "commercial",
          stage: "captured",
          properties: { role: selectedRole },
        });
        const { error } = await signUp(email, password, fullName, selectedRole);
        if (error) {
          toast({
            title: t("auth.signUpError"),
            description: error.message.includes("already registered")
              ? t("auth.alreadyRegistered")
              : error.message,
            variant: "destructive",
          });
        } else {
          markPendingSignup();
          trackMetaEvent("CompleteRegistration", {
            content_name: "Promorang account",
            status: true,
            user_role: selectedRole,
          });
          toast({
            title: t("auth.welcome"),
            description: aftrHrsAuth ? t("auth.aftrhrsCreated") : t("auth.accountCreated"),
          });
          persistPostAuthNext(nextPath);
          navigate(
            aftrHrsAuth
              ? (sanitizePostAuthNext(nextPath) || AFTRHRS_PATHS.claimReturn)
              : "/post-login",
            { replace: true },
          );
        }
      }
    } catch {
      toast({ title: mode === "login" ? t("auth.signInError") : t("auth.signUpError"), description: t("installedWelcome.authRetry"), variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const { error } = await signInWithGoogle({
        role: intendedRole || (mode === "signup" ? selectedRole : null),
        next: nextPath,
      });
      if (error) {
        toast({
          title: t("auth.googleError"),
          description: error.message,
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: t("auth.googleError"), description: t("installedWelcome.authRetry"), variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async (role: DemoRole) => {
    setIsLoading(true);
    try {
      const parsedDemoEmail = (
        demoEmail ||
        email ||
        localStorage.getItem(DEMO_EMAIL_STORAGE_KEY) ||
        ""
      ).trim().toLowerCase();
      if (!parsedDemoEmail) {
        toast({
          title: t("auth.demoEmailRequired"),
          description: t("auth.demoEmailRequiredCopy"),
          variant: "destructive",
        });
        return;
      }

      const emailResult = z.string().email().safeParse(parsedDemoEmail);
      if (!emailResult.success) {
        toast({
          title: t("auth.invalidEmail"),
          description: t("auth.invalidDemoEmail"),
          variant: "destructive",
        });
        return;
      }

      setDemoEmail(parsedDemoEmail);
      const { error } = await demoSignIn(role, parsedDemoEmail);
      if (error) {
        toast({
          title: t("auth.demoFailed"),
          description: error.message,
          variant: "destructive",
        });
      } else {
        navigate("/post-login?demo=1", { replace: true });
      }
    } catch {
      toast({ title: t("auth.demoFailed"), description: t("installedWelcome.authRetry"), variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const chooseWelcomeAction = (choice: "login" | "signup") => {
    markInstalledWelcomeSeen();
    setWelcomeDismissed(true);
    setMode(choice);
    window.requestAnimationFrame(() => authHeading.current?.focus());
  };

  if (!authLoading && !user && !welcomeDismissed && hasInstalledWelcomeEntry(nextPath, nextFromState, location.search, location.hash)) {
    return <InstalledWelcome onChoose={chooseWelcomeAction} />;
  }

  const submitting = isLoading || authLoading;

  return (
    <main className={`promorang-auth-entry${compactIntendedSignup ? " auth-intended-compact" : ""}`}>
      <div className="auth-entry-form">
        <div className="auth-entry-panel">
          <Link
            to={returnOffer ? returnOffer : nextPath?.startsWith("/aftrhrs") || nextPath?.startsWith("/moments/aftrhrs") ? "/aftrhrs" : "/"}
            className="auth-entry-back"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            {nextPath?.startsWith("/aftrhrs") || nextPath?.startsWith("/moments/aftrhrs") ? t("auth.backAftrHrs") : t("auth.back")}
          </Link>

          <div className="auth-entry-brand"><img src="/pwa-192-v2.png" alt="" width={42} height={42} /><span>PROMORANG</span></div>
          {!compactIntendedSignup && <p className="auth-entry-eyebrow">{t("installedWelcome.authEyebrow")}</p>}

          {/* Header */}
          <h1 ref={authHeading} tabIndex={-1}>
            {returnOffer ? t("growth.confirm-your-identity") : aftrHrsAuth ? AFTRHRS_COPY.authHeadline : mode === "login" ? t("auth.welcomeBack") : t("auth.join")}
          </h1>
          {!compactIntendedSignup && <p className="auth-entry-description">
            {returnOffer ? t("growth.return-to-your-selected-offer-after-signing-in-review-y") : aftrHrsAuth
              ? AFTRHRS_COPY.authBody
              : mode === "login"
              ? hasBusinessIntent && selectedRole === "brand"
                ? t("auth.brandContinueCopy")
                : hostReturn ? t("auth.hostReturnLogin") : t("auth.loginCopy")
              : unlockAim
                ? t("auth.unlockAim", { aim: unlockAim.label })
                : selectedRole === "brand"
                  ? t("auth.brandContinueCopy")
                  : hostReturn
                    ? t("auth.hostReturnSignup")
                    : t("auth.signupCopy")}
          </p>}
          {!compactIntendedSignup && intendedLens && intendedRole && intendedRole !== "participant" ? (
            <div className="auth-entry-note mb-5 p-4">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">
                {t("auth.intendedWorkspace", { role: intendedLens.workspaceLabel })}
              </p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {t("auth.intendedCopy", { role: intendedLens.workspaceLabel, detail: intendedLens.putIn.detail })}
              </p>
            </div>
          ) : null}
          {unlockAim && (
            <div className="auth-entry-note mb-5 p-4">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">{t("auth.unlockThis")}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {unlockAim.cardLine} {t("auth.unlockWatch")}
              </p>
            </div>
          )}
          {!aftrHrsAuth && hasBusinessIntent && !(intendedLens && intendedRole && intendedRole !== "participant") && (
            <div className="auth-entry-note mb-5 p-4">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">
                {selectedRole === "brand"
                  ? t("auth.brandContinueBadge")
                  : hostReturn ? t("auth.continueActivation") : t("auth.saved")}
              </p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {selectedRole === "brand"
                  ? t("auth.brandContinueCopy")
                  : hostReturn
                    ? t("auth.hostReturnCopy")
                    : selectedPlan
                      ? t("auth.continueWithPlan", { plan: selectedPlan })
                      : selectedSku
                        ? t("auth.continueWithSku", { sku: selectedSku })
                        : t("auth.continueRoute")}
              </p>
            </div>
          )}

          {/* Role Selection (Signup only) */}
          {mode === "signup" && !aftrHrsAuth && !showRolePicker && (
            <div className="auth-entry-role-summary">
              <div><p className="text-sm font-black">{t("auth.personalMembership")}</p><p className="text-xs">{t("auth.personalCopy")}</p></div>
              <button type="button" onClick={() => setShowRolePicker(true)} className="min-h-11 shrink-0 text-xs font-black text-primary">{t("auth.business")}</button>
            </div>
          )}
          {mode === "signup" && showRolePicker && (
            <div className={compactIntendedSignup ? "auth-compact-roles" : "mb-6"}>
              {compactIntendedSignup && <div className="auth-compact-current"><span className="auth-compact-workspace">{t("auth.intendedWorkspace", { role: localizedRoleInfo[selectedRole].title })}</span><p>{compactCue}</p></div>}
              <div className="mb-3 flex items-center justify-between"><Label className="text-sm font-medium">{t("auth.chooseRole")}</Label><button type="button" onClick={() => { setSelectedRole("participant"); setShowRolePicker(false); }} className="min-h-11 text-xs font-black text-primary">{t("auth.usePersonal")}</button></div>
              <div className={compactIntendedSignup ? "auth-compact-role-grid" : "grid grid-cols-2 gap-3"} role="group" aria-label={t("auth.chooseRole")}>
                {(Object.entries(roleInfo) as [UserRole, typeof roleInfo[UserRole]][]).map(
                  ([role, info]) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRole(role)}
                      aria-pressed={selectedRole === role}
                      className={compactIntendedSignup?"auth-entry-role-option auth-compact-role-button":"auth-entry-role-option min-h-[5.5rem] p-3 text-left"}
                    >
                      <info.icon aria-hidden="true" className={`w-5 h-5 mb-2 ${selectedRole === role ? "text-primary" : "text-muted-foreground"
                        }`} />
                      <p className="font-medium text-sm">{localizedRoleInfo[role].title}</p>
                      <p className={compactIntendedSignup?"sr-only":"text-xs text-muted-foreground"}>{localizedRoleInfo[role].description}</p>
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <Label htmlFor="fullName">{t("auth.name")}</Label>
                <Input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? "auth-name-error" : undefined}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t("auth.name")}
                  className={errors.fullName ? "border-destructive" : ""}
                />
                {errors.fullName && (
                  <p id="auth-name-error" role="alert" className="text-destructive text-sm mt-1">{errors.fullName}</p>
                )}
              </div>
            )}

            <div>
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "auth-email-error" : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={errors.email ? "border-destructive" : ""}
              />
              {errors.email && (
                <p id="auth-email-error" role="alert" className="text-destructive text-sm mt-1">{errors.email}</p>
              )}
            </div>

            <div>
              <Label htmlFor="password">{t("auth.password")}</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "auth-password-error" : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={errors.password ? "border-destructive pr-10" : "pr-10"}
                />
                <button
                  type="button"
                  aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p id="auth-password-error" role="alert" className="text-destructive text-sm mt-1">{errors.password}</p>
              )}
            </div>

            <Button type="submit" className="auth-entry-submit w-full" variant="hero" size="lg" disabled={submitting} aria-busy={submitting}>
              {submitting ? t("auth.wait") : mode === "login" ? t("auth.signIn") : t("auth.create")}
            </Button>
          </form>

          <div className="auth-entry-divider">{t("auth.continueWith")}</div>
          <Button
            type="button"
            variant="outline"
            className="auth-entry-google w-full"
            onClick={handleGoogleSignIn}
            disabled={submitting}
          >
            <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
              <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
            </svg>
            Google
          </Button>

          {/* Toggle Mode */}
          <p className="text-center text-muted-foreground mt-6">
            {mode === "login" ? t("auth.noAccount") : t("auth.hasAccount")}{" "}
            <button
              type="button"
              onClick={() => { setMode(mode === "login" ? "signup" : "login"); setErrors({}); }}
              disabled={submitting}
              className="min-h-11 text-primary font-semibold hover:underline"
            >
              {mode === "login" ? t("auth.signUp") : t("auth.signIn")}
            </button>
          </p>

          <nav className="auth-entry-legal">
            <Link to="/terms">{t("installedWelcome.terms")}</Link>
            <Link to="/privacy">{t("installedWelcome.privacy")}</Link>
          </nav>

          {/* Demo Accounts */}
          {hasBusinessIntent && <div className="mt-8 pt-6 border-t border-[#171512]/10">
            <button type="button" onClick={() => setShowDemoAccess(value => !value)} className="flex min-h-11 w-full items-center justify-between text-left text-sm font-black">
              <span>{t("auth.previewWorkspace")}</span><span className="text-primary">{showDemoAccess ? t("auth.hide") : t("auth.open")}</span>
            </button>
            {showDemoAccess && <div className="pt-4">
            <div className="mb-4 text-center">
              <p className="text-sm font-medium text-foreground">{t("auth.demoTitle")}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("auth.demoCopy")}
              </p>
            </div>
            <div className="mb-4">
              <Label htmlFor="demo-email">{t("auth.demoEmail")}</Label>
              <div className="relative mt-2">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="demo-email"
                  type="email"
                  value={demoEmail}
                  onChange={(event) => setDemoEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="pl-10"
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {t("auth.demoPrivacy")}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <Button
                variant="outline"
                size="default"
                onClick={() => handleDemoLogin("participant")}
                disabled={isLoading}
                className="flex flex-col items-center gap-1 h-auto py-3"
              >
                <Users className="w-5 h-5 text-primary" />
                <span className="font-medium">{t("auth.participant")}</span>
                <span className="text-xs text-muted-foreground">{webT("web.joinMoments")}</span>
              </Button>
              <Button
                variant="outline"
                size="default"
                onClick={() => handleDemoLogin("creator")}
                disabled={isLoading}
                className="flex flex-col items-center gap-1 h-auto py-3"
              >
                <PlayCircle className="w-5 h-5 text-primary" />
                <span className="font-medium">{t("auth.creator")}</span>
                <span className="text-xs text-muted-foreground">{webT("web.publishMissions")}</span>
              </Button>
              <Button
                variant="outline"
                size="default"
                onClick={() => handleDemoLogin("host")}
                disabled={isLoading}
                className="flex flex-col items-center gap-1 h-auto py-3"
              >
                <Sparkles className="w-5 h-5 text-primary" />
                <span className="font-medium">{t("auth.host")}</span>
                <span className="text-xs text-muted-foreground">{webT("web.createMoments")}</span>
              </Button>
              <Button
                variant="outline"
                size="default"
                onClick={() => handleDemoLogin("brand")}
                disabled={isLoading}
                className="flex flex-col items-center gap-1 h-auto py-3"
              >
                <Building2 className="w-5 h-5 text-primary" />
                <span className="font-medium">{t("auth.brand")}</span>
                <span className="text-xs text-muted-foreground">{webT("web.runCampaigns")}</span>
              </Button>
              <Button
                variant="outline"
                size="default"
                onClick={() => handleDemoLogin("agency")}
                disabled={isLoading}
                className="flex flex-col items-center gap-1 h-auto py-3"
              >
                <Briefcase className="w-5 h-5 text-primary" />
                <span className="font-medium">{t("auth.agency")}</span>
                <span className="text-xs text-muted-foreground">{webT("web.manageClients")}</span>
              </Button>
              <Button
                variant="outline"
                size="default"
                onClick={() => handleDemoLogin("merchant")}
                disabled={isLoading}
                className="flex flex-col items-center gap-1 h-auto py-3"
              >
                <Store className="w-5 h-5 text-primary" />
                <span className="font-medium">{t("auth.merchant")}</span>
                <span className="text-xs text-muted-foreground">{webT("merchantDash.manageVenues")}</span>
              </Button>
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              {webT("web.demoExplanation")}
            </p>
            </div>}
          </div>}
        </div>
      </div>

      <aside className="auth-entry-visual" aria-hidden="true">
        <img src={authHero} alt="" />
        <div>
          <p className="auth-entry-eyebrow">PROMORANG</p>
          <h2>{t("installedWelcome.authVisual")}</h2>
          <p>{t("installedWelcome.authVisualCopy")}</p>
        </div>
      </aside>
    </main>
  );
};

export default AuthPage;
