/**
 * Client-side view of the server session.
 *
 * The account session is an HttpOnly cookie owned by the server. This module
 * asks `/api/auth/session` who is signed in and keeps only a per-tab activation
 * marker in sessionStorage, so every newly opened tab starts at login.
 *
 * The result is memoised for the life of the tab. Every workspace page mounts
 * the shell, and re-asking the server on each route change made navigation feel
 * slow: the shell showed its skeleton, waited for two round trips, then painted.
 * The cookie cannot change without a sign-in or sign-out, and both paths clear
 * this cache explicitly.
 */

export type AccountRole = "admin" | "user";

export type AccountSession = {
  username: string;
  accountId: string;
  role: AccountRole;
  signedInAt: string;
};

let cached: AccountSession | null | undefined;
let inflight: Promise<AccountSession | null> | null = null;
const TAB_SESSION_KEY = "ramsport-tab-session";
const OAUTH_TAB_PARAMETER = "tab-session";
const TAB_INSTANCE = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
let tabChannel: BroadcastChannel | null = null;

/** A duplicated browser tab can inherit sessionStorage. The channel therefore
 * lets an already active RAMSport tab reject that duplicate before it can use
 * the shared HttpOnly cookie. */
function tabAccessChannel() {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
  if (tabChannel) return tabChannel;
  tabChannel = new BroadcastChannel("ramsport-tab-access");
  tabChannel.onmessage = event => {
    const message = event.data as { type?: string; id?: string } | null;
    if (message?.type === "claim" && message.id && message.id !== TAB_INSTANCE && hasActiveTabSession()) {
      tabChannel?.postMessage({ type: "occupied", id: message.id });
    }
  };
  return tabChannel;
}

async function hasExclusiveTabSession() {
  const channel = tabAccessChannel();
  if (!channel) return true;
  return await new Promise<boolean>(resolve => {
    let occupied = false;
    const listener = (event: MessageEvent<{ type?: string; id?: string }>) => {
      if (event.data?.type === "occupied" && event.data.id === TAB_INSTANCE) occupied = true;
    };
    channel.addEventListener("message", listener);
    channel.postMessage({ type: "claim", id: TAB_INSTANCE });
    window.setTimeout(() => { channel.removeEventListener("message", listener); resolve(!occupied); }, 140);
  });
}

function activateTabSession() {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(TAB_SESSION_KEY, "active");
}

function consumeOAuthTabActivation() {
  if (typeof window === "undefined") return false;
  const url = new URL(window.location.href);
  if (url.searchParams.get(OAUTH_TAB_PARAMETER) !== "activate") return false;
  activateTabSession();
  url.searchParams.delete(OAUTH_TAB_PARAMETER);
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  return true;
}

function hasActiveTabSession() {
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem(TAB_SESSION_KEY) === "active" || consumeOAuthTabActivation();
}

/** Synchronous snapshot for the first render, so a returning visit has no flash. */
export function getCachedAccountSession(): AccountSession | null {
  if (!hasActiveTabSession()) return null;
  return cached ?? null;
}

export async function getAccountSession(): Promise<AccountSession | null> {
  if (!hasActiveTabSession()) {
    cached = null;
    inflight = null;
    return null;
  }
  if (!(await hasExclusiveTabSession())) {
    clearAccountSessionCache();
    return null;
  }
  if (cached !== undefined) return cached;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      if (!response.ok) {
        cached = null;
        return null;
      }
      const payload = await response.json() as { user?: { accountId?: string; username?: string; role?: string } };
      const user = payload.user;
      if (!user?.accountId || !user.username) {
        cached = null;
        return null;
      }
      cached = {
        username: user.username,
        accountId: user.accountId,
        role: user.role === "admin" ? "admin" : "user",
        signedInAt: new Date().toISOString(),
      };
      return cached;
    } catch {
      // A transient network error must not be cached as a signed-out state.
      return null;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

export function clearAccountSessionCache() {
  cached = undefined;
  inflight = null;
  if (typeof window !== "undefined") window.sessionStorage.removeItem(TAB_SESSION_KEY);
}

/**
 * Records the session returned by a successful sign-in.
 *
 * Signing in happens on `/login`, which mounts no shell, so the memo can still
 * hold the `null` read from an earlier signed-out page. Priming it here means
 * the first shell render after sign-in already knows who the user is instead of
 * bouncing straight back to `/login`.
 */
export function primeAccountSession(session: AccountSession) {
  activateTabSession();
  cached = session;
  inflight = null;
}
