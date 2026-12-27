import { useEffect, useRef, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { Link, NavLink, useHref, useLinkClickHandler, useLocation, useResolvedPath } from "react-router-dom";
import { localeFromPath, stripLocalePrefix } from "@/i18n/locale-routing";
import { rememberInstalledTabTransition, type TabScrollScope } from "@/lib/installed-tab-scroll";

// Limit the installed-iOS fallback to existing primary navigation from known
// browse surfaces. Nested routes such as editing, check-in and checkout are
// intentionally excluded; ordinary SPA navigation remains the default.
const browsePaths = new Set(["/", "/today", "/home", "/discover", "/card", "/vault", "/demand", "/shop", "/solutions"]);
const primaryPaths = new Set(["/", "/today", "/discover", "/card", "/vault", "/demand", "/shop", "/solutions"]);
export function isPrimaryBrowsePath(pathname: string) {
  const route = stripLocalePrefix(pathname);
  return browsePaths.has(route) || /^\/moments\/(?!(?:aftrhrs|new|create|edit|checkin|checkout)\/?$)[^/]+\/?$/.test(route);
}

export function isIOSStandalone(navigatorInfo: { userAgent: string; platform?: string; maxTouchPoints?: number; standalone?: boolean }, displayStandalone: boolean) {
  const ios = /iPhone|iPad|iPod/i.test(navigatorInfo.userAgent)
    || (navigatorInfo.platform === "MacIntel" && (navigatorInfo.maxTouchPoints ?? 0) > 1);
  return ios && (navigatorInfo.standalone === true || displayStandalone);
}

export function shouldUsePrimaryDocumentNavigation({ currentHref, href, modified, dirty, blocked }: {
  currentHref: string; href: string; modified: boolean; dirty: boolean; blocked: boolean;
}) {
  if (modified || dirty || blocked) return false;
  try {
    const current = new URL(currentHref);
    const target = new URL(href, current);
    return isPrimaryBrowsePath(current.pathname) && primaryPaths.has(stripLocalePrefix(target.pathname))
      && localeFromPath(current.pathname) === localeFromPath(target.pathname)
      && target.origin === current.origin && !target.username && !target.password && target.href !== current.href;
  } catch { return false; }
}

const editableSelector = 'input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=reset]), textarea, select, [contenteditable=true], [contenteditable=""], [contenteditable=plaintext-only]';
function isVisible(element: Element) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
}
function hasPotentialDraft(element: Element) {
  if (!isVisible(element)) return false;
  if (element instanceof HTMLInputElement) {
    if (element.disabled || element.readOnly) return false;
    if (element.type === "checkbox" || element.type === "radio") return element.checked !== element.defaultChecked;
    if (element.type === "file") return !!element.files?.length;
    if (element.type === "range" || element.type === "color") return element.value !== element.defaultValue;
    return element.value.trim().length > 0;
  }
  if (element instanceof HTMLTextAreaElement) return !element.disabled && !element.readOnly && element.value.trim().length > 0;
  if (element instanceof HTMLSelectElement) {
    if (element.disabled) return false;
    const options = Array.from(element.options);
    // The browser selects the first enabled option by default when no explicit
    // selected attribute exists. Do not mistake that untouched default for a draft.
    if (!element.multiple && !options.some(option => option.defaultSelected)) {
      const first = options.findIndex(option => !option.disabled && !(option.parentElement instanceof HTMLOptGroupElement && option.parentElement.disabled));
      return element.selectedIndex !== first;
    }
    return options.some(option => option.selected !== option.defaultSelected);
  }
  return (element.textContent || "").trim().length > 0;
}
function hasBlockedEditing() {
  const dialogs = document.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal="true"], dialog[open]');
  if (Array.from(dialogs).some(isVisible)) return true;
  if (document.activeElement?.matches(editableSelector)) return true;
  return Array.from(document.querySelectorAll(editableSelector)).some(hasPotentialDraft);
}

type PrimaryNavigationPolicy = { enabled: boolean; allowDocument: (href: string, event: MouseEvent<HTMLAnchorElement>) => boolean; rememberScroll?: (href: string) => void };
export function usePrimaryNavigationFallback(allowed: boolean, scope?: TabScrollScope): PrimaryNavigationPolicy {
  const location = useLocation();
  const routeKey = `${location.key}:${location.pathname}${location.search}${location.hash}`;
  const edit = useRef({ routeKey, dirty: false });
  if (edit.current.routeKey !== routeKey) edit.current = { routeKey, dirty: false };
  const enabled = allowed && isPrimaryBrowsePath(location.pathname) && typeof window !== "undefined"
    && isIOSStandalone(navigator, window.matchMedia?.("(display-mode: standalone)").matches === true);
  useEffect(() => {
    if (!enabled) return;
    const markEdited = (event: Event) => {
      if (event.target instanceof Element && event.target.closest(editableSelector)) edit.current.dirty = true;
    };
    document.addEventListener("input", markEdited, true);
    document.addEventListener("change", markEdited, true);
    return () => {
      document.removeEventListener("input", markEdited, true);
      document.removeEventListener("change", markEdited, true);
    };
  }, [enabled, routeKey]);
  return { enabled, allowDocument: (href, event) => enabled && shouldUsePrimaryDocumentNavigation({
    currentHref: window.location.href, href,
    modified: event.defaultPrevented || event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || (event.currentTarget.target !== "" && event.currentTarget.target !== "_self"),
    dirty: edit.current.dirty, blocked: hasBlockedEditing(),
  }), rememberScroll: scope ? href => {
    try {
      rememberInstalledTabTransition(sessionStorage, new URL(window.location.href), new URL(href, window.location.href), scope, window.scrollY);
    } catch { /* Never interfere with the verified iPhone navigation fallback. */ }
  } : undefined };
}

type PrimaryNavigationLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  to: string;
  policy: PrimaryNavigationPolicy;
  navLink?: boolean;
};
export function PrimaryNavigationLink({ to, policy, navLink, onClick, target, ...props }: PrimaryNavigationLinkProps) {
  const href = useHref(to);
  const location = useLocation();
  const resolved = useResolvedPath(to);
  const spaClick = useLinkClickHandler(to, { target });
  // Keep the normal React Router components for all other environments.
  if (!policy.enabled) {
    const Component = navLink ? NavLink : Link;
    return <Component {...props} to={to} target={target} onClick={onClick} />;
  }
  const currentPath = location.pathname.toLowerCase();
  const targetPath = resolved.pathname.toLowerCase();
  const active = navLink && (currentPath === targetPath || (targetPath !== "/" && currentPath.startsWith(`${targetPath.replace(/\/$/, "")}/`)));
  return <a {...props} aria-current={props["aria-current"] ?? (active ? "page" : undefined)} href={href} target={target} onClick={event => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    // Do not intercept a safe same-origin anchor: the browser performs one
    // native document navigation, without touching authentication storage.
    if (!policy.allowDocument(href, event)) spaClick(event);
    else policy.rememberScroll?.(href);
  }} />;
}
