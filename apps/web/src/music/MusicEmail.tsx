import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/i18n/I18nContext";
import { musicCopy } from "../i18n/music-copy";
type Preference = { enabled: boolean; allowed: boolean; marketing: boolean };
const db = supabase as unknown as {
  rpc(
    name: "music_email_preference",
    args: { enabled: boolean | null; language_code: string },
  ): PromiseLike<{ data: Preference | null; error: unknown }>;
};
async function preference(enabled: boolean | null, locale: string) {
  const { data, error } = await db.rpc("music_email_preference", {
    enabled,
    language_code: locale,
  });
  if (error || !data) throw error || new Error();
  return data;
}
export function MusicEmail() {
  const { locale } = useI18n();
  const t = musicCopy(locale);
  const [prefs, set] = useState<Preference | null>(null);
  const [error, fail] = useState(false),
    [busy, wait] = useState(false);
  useEffect(() => {
    let active = true;
    preference(null, locale)
      .then((p) => {
        if (active) {
          set(p);
          fail(false);
        }
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [locale]);
  async function change() {
    wait(true);
    try {
      set(await preference(prefs ? !prefs.enabled : null, locale));
      fail(false);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <details className="my-3 text-sm">
      <summary className="cursor-pointer py-3 font-semibold">{t.mail}</summary>
      {prefs && (
        <p>
          {!prefs.allowed
            ? t.blocked
            : prefs.marketing
              ? t.fullDigest
              : t.socialDigest}
        </p>
      )}
      {error && <p role="alert">{t.error}</p>}
      {(prefs?.allowed || prefs?.enabled || (!prefs && error)) && (
        <button className="my-2" disabled={busy} onClick={change}>
          {!prefs ? t.retry : prefs.enabled ? t.stopMail : t.startMail}
        </button>
      )}
    </details>
  );
}
