import { readCode, showCode } from "../../../lib/codes";
import { parseTheme, type Theme } from "../../../lib/theme";

export const defaultServer = "https://themespace.app";
/** A theme and the code that stands for it. */
export type Found = {
  theme: Theme;
  code: string;
  /** Only its owner can open the code. */
  private?: boolean;
};
/** A person's sign-in. It can read their saved themes, so keep it out of settings and logs. */
export type Login = {
  server: string;
  token: string;
  /** Whose account it is, if that was known when they signed in. */
  name?: string;
};

/**
 * A copy of what someone sent a website: their name and saved themes, as they were then.
 * It's no key to their account, so nothing on the page can ask for more with it.
 */
export type Shared = {
  server: string;
  name?: string;
  themes: Found[];
};

const base = (server: string) => server.replace(/\/+$/, "");
const unreached = () =>
  new Error("Couldn't reach ThemeSpace. Check your connection and try again.");
const unanswered = () =>
  new Error("ThemeSpace couldn't answer just now. Try again in a minute.");
const limited = (signal?: AbortSignal) => {
  const limit = AbortSignal.timeout(15_000);
  return signal ? AbortSignal.any([signal, limit]) : limit;
};
/** Sent only to the server the sign-in came from. */
const withToken = (login: Login): RequestInit => ({
  credentials: "omit",
  redirect: "error",
  headers: { Authorization: `Bearer ${login.token}` },
});

const unreadable = () =>
  new Error("ThemeSpace sent something this app can't read. Try updating it.");

/** What the server answered, or null for "not found" and for a sign-in that has ended. */
async function get(
  server: string,
  path: string,
  signal?: AbortSignal,
  login?: Login,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(base(server) + path, {
      credentials: "omit",
      ...(login && withToken(login)),
      signal: limited(signal),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw unreached();
  }
  if (response.status === 404 || (login && response.status === 401)) return null;
  if (!response.ok) throw unanswered();
  return response.json().catch(() => {
    throw unreadable();
  });
}
function found(entry: unknown): Found | null {
  const { theme, code, access, private: own } = (entry ?? {}) as Record<string, unknown>;
  const read = typeof code === "string" ? readCode(code) : null;
  try {
    return read
      ? { theme: parseTheme(theme), code: read, ...((access === "private" || own === true) && { private: true }) }
      : null;
  } catch {
    return null;
  }
}

/** Nothing opens with this code, unless it's private and the person owns it. */
export class NoTheme extends Error {
  constructor(
    readonly code: string,
    /** Whether the sign-in sent with it has ended. */
    readonly ended = false,
  ) {
    super(
      ended
        ? "Your ThemeSpace sign-in ended."
        : `No shared theme has the code ${showCode(code)}.`,
    );
  }
}

/** The theme a code stands for. A private one opens with its owner's sign-in. */
export async function lookUp(
  code: string,
  server = defaultServer,
  login?: Login,
): Promise<Found> {
  const own = login && base(login.server) === base(server) ? login : undefined;
  const answer = await get(server, `/api/codes/${code}`, undefined, own);
  // The answer is the same for an ended sign-in, so ask about that.
  if (!answer) throw new NoTheme(code, !!own && !(await account(own)));
  const theme = found(answer);
  if (!theme) throw unreadable();
  return theme;
}

/** The published theme a link names by its ID. */
export async function lookUpPublished(id: string, server = defaultServer): Promise<Found> {
  const answer = await get(server, `/api/themes/${id}`);
  if (!answer) throw new Error("That theme isn't public anymore.");
  const theme = found(answer);
  if (!theme) throw unreadable();
  return theme;
}

/** The themes saved to someone's account, newest first, or null if their sign-in has ended. */
export async function savedThemes(login: Login): Promise<Found[] | null> {
  const answer = await get(login.server, "/api/library", undefined, login);
  const { items } = (answer ?? {}) as { items?: unknown };
  if (!answer) return null;
  if (!Array.isArray(items)) throw unreadable();
  return items
    .filter((item) => item?.kind === "theme")
    .map(({ item, sharing }) => found({ theme: item, ...sharing }))
    .filter((f) => f !== null);
}

/** The newest published themes that match a search, or the newest of all. */
export async function explore(
  query: string,
  server = defaultServer,
  signal?: AbortSignal,
): Promise<Found[]> {
  const wanted = query.trim();
  const path = "/api/themes" + (wanted && `?q=${encodeURIComponent(wanted)}`);
  const { themes } = ((await get(server, path, signal)) ?? {}) as { themes?: unknown };
  if (!Array.isArray(themes)) throw unreadable();
  // One this version can't read doesn't hide the rest.
  return themes.map(found).filter((f) => f !== null);
}

/** Whether ThemeSpace can hand this page a private theme. It can't in other shells. */
export const canOpenPrivate = () =>
  typeof location !== "undefined" && /^https?:$/.test(location.protocol);

/**
 * Asks the person to hand over one of their private themes, in a ThemeSpace
 * window. Null when they closed it. Call it straight from a click, or the browser
 * blocks the window.
 */
export function openPrivate(
  code: string,
  server = defaultServer,
  signal?: AbortSignal,
): Promise<Found | null> {
  return fromWindow(server, `/open/${code}`, "themespace:theme", signal, (sent) => {
    const theme = found(sent);
    if (theme?.code !== code) throw unreadable();
    return { ...theme, private: true };
  });
}

/**
 * Asks the person to send their name and saved themes, in a ThemeSpace window where they
 * sign in. Null when they closed it. Call it straight from a click.
 */
export const openAccount = (server = defaultServer, signal?: AbortSignal): Promise<Shared | null> =>
  fromWindow(server, "/open", "themespace:account", signal, (sent) => {
    const shared = readShared({ ...sent, server: base(server) });
    if (!shared) throw unreadable();
    return shared;
  });

/** What someone sent, as it was kept, or undefined when it can't be read. */
export function readShared(kept: unknown): Shared | undefined {
  const { server, name, themes } = (kept ?? {}) as Record<string, unknown>;
  if (typeof server !== "string" || !Array.isArray(themes)) return undefined;
  return {
    server,
    ...(typeof name === "string" && name && { name }),
    // One this version can't read doesn't hide the rest.
    themes: themes.map(found).filter((f) => f !== null),
  };
}

/** Opens a page of ThemeSpace's that sends this one something, and waits for it. */
function fromWindow<T>(
  server: string,
  path: string,
  type: string,
  signal: AbortSignal | undefined,
  read: (sent: Record<string, unknown>) => T,
): Promise<T | null> {
  const there = new URL(server);
  const page = new URL(base(server) + path);
  page.searchParams.set("to", location.origin);
  const opened = window.open(page, "_blank", "popup,width=520,height=680");
  if (!opened)
    return Promise.reject(
      new Error("The ThemeSpace window was blocked. Allow pop-ups for this page and try again."),
    );
  return new Promise((resolve, reject) => {
    let closed = 0;
    const watch = setInterval(() => {
      // The theme may arrive just after the window closes.
      if (opened.closed && ++closed > 2) done(() => resolve(null));
    }, 300);
    const listen = (event: MessageEvent) => {
      if (event.source !== opened || event.origin !== there.origin) return;
      if (event.data?.type !== type) return;
      done(() => {
        try {
          resolve(read(event.data));
        } catch (error) {
          reject(error);
        }
      });
    };
    const stop = () => {
      opened.close();
      done(() => resolve(null));
    };
    function done(settle: () => void) {
      clearInterval(watch);
      window.removeEventListener("message", listen);
      signal?.removeEventListener("abort", stop);
      settle();
    }
    window.addEventListener("message", listen);
    signal?.addEventListener("abort", stop);
  });
}

async function account(login: Login): Promise<{ displayName?: unknown } | null> {
  const answer = await get(login.server, "/api/session", undefined, login);
  return (answer as { user?: object } | null)?.user ?? null;
}

/** What to show someone who's signing in. */
export type Code = {
  code: string;
  /** The page to open, with the code filled in. */
  page: string;
  /** Where to type it when no browser opens. */
  address: string;
};

/**
 * Signs in with a code the person approves in their browser, for an app that isn't a
 * website. `show` gets the code; the sign-in comes when they've approved it. `app` is the
 * name they see then, and in their account's list of signed-in apps.
 */
export async function signIn(
  server: string,
  show: (code: Code) => void,
  signal?: AbortSignal,
  app?: string,
): Promise<Login> {
  const post = (path: string, body: object) =>
    fetch(`${base(server)}/api/auth/device/${path}`, {
      method: "POST",
      credentials: "omit",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: "themespace-panel", ...body }),
      signal: limited(signal),
    });
  const asked = await post("code", { scope: app }).catch((error) => {
    throw signal?.aborted ? error : unreached();
  });
  if (!asked.ok) throw unanswered();
  const grant = await asked.json().catch(() => null);
  let page: URL;
  try {
    page = new URL(grant.verification_uri_complete);
  } catch {
    throw unreadable();
  }
  // It's about to be opened, so it must be this server's.
  if (
    page.origin !== new URL(server).origin ||
    ![grant.device_code, grant.user_code].every((text) => typeof text === "string") ||
    ![grant.interval, grant.expires_in].every(Number.isFinite)
  )
    throw unreadable();
  show({
    code: showCode(grant.user_code),
    page: page.href,
    address: `${page.host}/device`,
  });
  const ends = Date.now() + grant.expires_in * 1000;
  let wait = Math.max(grant.interval * 1000, 100);
  while (Date.now() < ends) {
    await rest(wait, signal);
    // A dropped connection isn't an answer; keep asking until the code ends.
    const answer = await post("token", {
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      device_code: grant.device_code,
    })
      .then((response) => response.json())
      .catch(() => null);
    if (typeof answer?.access_token === "string") {
      const login: Login = { server: base(server), token: answer.access_token };
      // Signing in works without it.
      const name = (await account(login).catch(() => null))?.displayName;
      if (typeof name === "string") login.name = name;
      if (signal?.aborted) {
        void signOut(login);
        break;
      }
      return login;
    }
    if (answer?.error === "slow_down") wait += 5000;
    else if (answer?.error === "access_denied")
      throw new Error("You turned the sign-in down on ThemeSpace.");
    else if (/^(expired_token|invalid_grant)$/.test(answer?.error)) break;
  }
  signal?.throwIfAborted();
  throw new Error("That code has run out. Sign in again.");
}
const rest = (time: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal!.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", stop);
      resolve();
    }, time);
    if (signal?.aborted) stop();
    else signal?.addEventListener("abort", stop, { once: true });
  });

/** Ends a sign-in on the server, if it can be reached. Forget it yourself. */
export const signOut = (login: Login): Promise<void> =>
  fetch(`${base(login.server)}/api/session`, {
    ...withToken(login),
    method: "DELETE",
    signal: limited(),
  }).then(
    () => {},
    () => {},
  );
