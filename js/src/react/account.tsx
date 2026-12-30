import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  canOpenPrivate,
  lookUp,
  lookUpPublished,
  NoTheme,
  openAccount,
  openPrivate,
  signIn,
  signOut,
  type Code,
  type Found,
} from "../core/online";
import { readPasted } from "../core/link";
import { add, choose, insertAll, type Added } from "../core/settings";
import { showCode } from "../../../lib/codes";
import { More, Right, User } from "./icons";
import { Menu, type MenuItem } from "./menu";
import { useSession, useStore } from "./provider";

export type Online = {
  online: boolean;
  server: string;
  /** Someone signs in with a code here, instead of a window that sends a copy of their themes. */
  signsIn: boolean;
  openPage: (address: string) => void;
  appName?: string;
};
/** What to say when something is done, and whether that's the end of it. */
type Outcome = { said?: string; closes?: boolean };

export const count = (themes: unknown[]) =>
  themes.length === 1 ? "1 theme" : `${themes.length} themes`;

/** Bringing themes in, and the account that some of them need. */
export function useAccount({ online, server, signsIn, openPage, appName }: Online, onDone: () => void, onFound: () => void) {
  const store = useStore(),
    { say, editing, tryOut } = useSession();
  const here = server.replace(/\/+$/, "");
  // Only a page on the web can be sent something. The server can't tell, so it says yes.
  const canAsk = useSyncExternalStore(() => () => {}, canOpenPrivate, () => true);
  const hasAccount = online && (signsIn || canAsk);
  const kept = useSyncExternalStore(store.subscribe, store.login, () => undefined);
  const login = online && signsIn && kept?.server === here ? kept : undefined;
  const sent = useSyncExternalStore(store.subscribe, store.shared, () => undefined);
  const shared = online && !signsIn && sent?.server === here ? sent : undefined;
  const [busy, setBusy] = useState(false),
    /** What a code or link turned out to be. */
    [found, setFound] = useState<Added>(),
    [signingIn, setSigningIn] = useState<{ shown?: Code; cancel: () => void }>();
  const leaving = useRef<AbortController>(null);
  useEffect(() => {
    leaving.current = new AbortController();
    return () => leaving.current?.abort();
  }, []);

  function leave() {
    if (login) void signOut(login);
    if (signsIn) store.setLogin(undefined);
    else store.setShared(undefined);
  }
  /** Keeps a theme and uses it. */
  async function use(added: Added) {
    // It may be one that ThemeSpace ships.
    await store.catalog.load().catch(() => {});
    const { settings, theme } = add(store.get(), added, store.catalog);
    store.set(settings);
    return `Now using ${theme.name}.`;
  }
  /** The app wears it, until someone keeps it. */
  function wear(added: Added): Outcome {
    if (editing) throw new Error("Save or close the theme you're making first.");
    // Together, so the window gives the keyboard back before the bar takes it.
    onDone();
    tryOut(added);
    return {};
  }
  /** Shows what a code or link holds before the app wears it. */
  function show({ theme, code, private: own }: Omit<Found, "code"> & { code?: string }): Outcome {
    setFound({ theme, ...(code && { code }), ...(own && { private: true }) });
    onFound();
    return {};
  }

  /** Does something that ends with a message, and says why when it can't. */
  async function work(task: () => Promise<Outcome>) {
    say(undefined);
    setBusy(true);
    try {
      // Someone who closed the window still gets the theme they asked for.
      const { said, closes } = await task();
      if (closes) onDone();
      if (said) say({ text: said });
    } catch (error) {
      const text = (error as Error).message;
      if (!(error instanceof NoTheme)) say({ text, problem: true });
      else {
        if (error.ended) leave();
        // Someone signed in has had their own themes looked through.
        const again = signsIn ? !store.login() : canOpenPrivate();
        say({ text, problem: true, ...(again && { locked: error.code }) });
      }
    }
    setBusy(false);
  }

  async function read(entered: string, addOnly = false): Promise<Outcome> {
    // Offline, the page asks for nothing else.
    if (!online && !/^[\s\ufeff]*[[{]/.test(entered)) throw new Error("That isn't a theme's JSON.");
    const pasted = readPasted(entered);
    if ("theme" in pasted) {
      if (addOnly) return { said: await use(pasted), closes: true };
      // It may be one that ThemeSpace ships.
      await store.catalog.load().catch(() => {});
      return /^\s*\{/.test(entered) ? wear(pasted) : show(pasted);
    }
    if ("themes" in pasted) {
      if (!pasted.themes.length) throw new Error("This file has no themes.");
      await store.catalog.load().catch(() => {});
      const { settings, themes } = insertAll(store.get(), pasted.themes, store.catalog);
      store.set(settings);
      const said = `Added ${themes.length === 1 ? themes[0].name : count(themes)}.`;
      return { said, closes: true };
    }
    if ("published" in pasted) return show(await lookUpPublished(pasted.published, server));
    const theme = await store.catalog.byCode(pasted.code);
    if (theme) return show({ theme, code: pasted.code });
    const own = shared?.themes.find((f) => f.code === pasted.code);
    return show(own ?? (await lookUp(pasted.code, server, login)));
  }

  /** Asks for a copy of someone's name and themes, in a ThemeSpace window. */
  async function ask() {
    const stop = new AbortController();
    // Before anything is waited for, or the browser blocks the window.
    const asked = openAccount(server, AbortSignal.any([stop.signal, leaving.current!.signal]));
    say(undefined);
    setSigningIn({ cancel: () => stop.abort() });
    try {
      const next = await asked;
      if (next) store.setShared(next);
    } catch (error) {
      say({ text: (error as Error).message, problem: true });
    }
    setSigningIn(undefined);
  }

  /** Asks for a code to approve, opens the browser at it, then opens `code`, if there's one. */
  async function enter(code?: string) {
    const stop = new AbortController(),
      signal = AbortSignal.any([stop.signal, leaving.current!.signal]);
    const cancel = () => stop.abort();
    say(undefined);
    setSigningIn({ cancel });
    try {
      const next = await signIn(
        server,
        (shown) => {
          setSigningIn({ shown, cancel });
          openPage(shown.page);
        },
        signal,
        appName,
      );
      if (login) void signOut(login);
      store.setLogin(next);
      if (code) void work(async () => show(await lookUp(code, server, next)));
    } catch (error) {
      if (!signal.aborted) say({ text: (error as Error).message, problem: true });
    }
    setSigningIn(undefined);
  }

  return {
    hasAccount,
    signsIn,
    login,
    shared,
    /** Whether there's someone whose themes can be shown. */
    isIn: !!(login ?? shared),
    busy,
    signingIn,
    openPage,
    leave,
    enter: (code?: string) => (signsIn ? enter(code) : ask()),
    /** Adds what someone typed, pasted or chose. */
    bring: (entered: string) => work(() => read(entered)),
    /** Adds a file's themes, without trying one first. */
    addAll: (entered: string) => work(() => read(entered, true)),
    found,
    forget: () => setFound(undefined),
    tryFound: () => void work(async () => wear(found!)),
    addFound: () => void work(async () => ({ said: await use(found!), closes: true })),
    /** Asks for a private theme in a ThemeSpace window. Call it straight from a click. */
    askFor(code: string) {
      const asked = openPrivate(code, server, leaving.current!.signal);
      void work(async () => {
        const found = await asked;
        return found ? show(found) : { said: "Nothing was added." };
      });
    },
    /** Their sign-in turned out to have ended. */
    ended() {
      leave();
      say({ text: "Your ThemeSpace sign-in ended.", problem: true });
    },
  };
}
export type Account = ReturnType<typeof useAccount>;

const who = ({ login, shared }: Account) => {
  const name = (login ?? shared)?.name;
  // A website has a copy of their themes, not a sign-in.
  if (shared) return name ? `Connected as ${name}` : "Connected to ThemeSpace";
  return name ? `Signed in as ${name}` : "Signed in to ThemeSpace";
};
const out = ({ shared }: Account) => (shared ? "Disconnect" : "Sign out");

/** The round button beside "Add theme": the account, and every theme in one file. */
export function AccountButton({
  account,
  any,
  onMine,
  onExport,
  onImport,
}: {
  account: Account;
  /** Whether there's anything to export. */
  any: boolean;
  onMine: () => void;
  onExport: () => void;
  onImport: () => void;
}) {
  const { hasAccount, login, shared, isIn } = account;
  const first = [...((login ?? shared)?.name?.trim() ?? "")][0]?.toUpperCase();
  const items: MenuItem[] = [
    ...(isIn
      ? [
          { label: who(account) },
          { label: "Themes in your account", run: onMine },
          ...(shared
            ? [
                {
                  label: "Update from ThemeSpace",
                  run: () => void account.enter(),
                  disabled: !!account.signingIn,
                },
              ]
            : []),
        ]
      : hasAccount
        ? [
            {
              label: "Sign in to ThemeSpace",
              run: () => void account.enter(),
              disabled: !!account.signingIn,
            },
          ]
        : []),
    { label: "Export your themes", run: onExport, disabled: !any, apart: hasAccount },
    { label: "Import themes", run: onImport },
    // Last, away from the rest.
    ...(isIn ? [{ label: out(account), run: account.leave, apart: true }] : []),
  ];
  return (
    <Menu
      label={hasAccount ? "Account" : "Export or import themes"}
      hint={
        isIn
          ? who(account)
          : hasAccount
            ? "Sign in, or export and import your themes"
            : "Export or import your themes"
      }
      className={`tsp-button tsp-round${isIn ? " tsp-primary" : ""}`}
      items={items}
    >
      {isIn && first ? first : hasAccount ? <User /> : <More />}
    </Menu>
  );
}

/** Whose account it is, and a way out. */
export function AccountLine({ account }: { account: Account }) {
  if (!account.isIn) return null;
  return (
    <div className="tsp-row tsp-account">
      <span>{who(account)}</span>
      <button type="button" className="tsp-button" onClick={account.leave}>
        {out(account)}
      </button>
    </div>
  );
}

/** Offers to open a private theme, or shows the code to approve. */
export function SignInStep({ account }: { account: Account }) {
  const { message } = useSession(),
    { signingIn } = account;
  if (message?.locked) {
    const code = message.locked;
    return account.signsIn ? (
      <Offer
        why="If it's one of your private themes, sign in to add it."
        action="Sign in"
        onClick={() => void account.enter(code)}
      />
    ) : (
      <Offer
        why="Is it one of your private themes?"
        action="Get it from ThemeSpace"
        onClick={() => account.askFor(code)}
      />
    );
  }
  if (!signingIn) return null;
  const { shown, cancel } = signingIn;
  const stop = (
    <button type="button" className="tsp-button" onClick={cancel}>
      Cancel
    </button>
  );
  return (
    <div className="tsp-step" role="status">
      <div className="tsp-row">
        <Waiting>
          {shown
            ? "Approve this code in your browser to sign in"
            : account.signsIn
              ? "Getting a code from ThemeSpace…"
              : "Continue in the ThemeSpace window"}
        </Waiting>
        {!shown && stop}
      </div>
      {shown && (
        <div className="tsp-row">
          <strong className="tsp-code">{shown.code}</strong>
          <button
            type="button"
            className="tsp-button tsp-primary"
            onClick={() => account.openPage(shown.page)}
          >
            <Right />
            Open browser
          </button>
          <CopyLink address={shown.page} />
          {stop}
        </div>
      )}
    </div>
  );
}

export function Offer({
  why,
  action,
  onClick,
}: {
  why: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <div className="tsp-step tsp-row">
      <span>{why}</span>
      <button type="button" className="tsp-button tsp-primary" onClick={onClick}>
        <Right />
        {action}
      </button>
    </div>
  );
}

export const Waiting = ({ children }: { children: ReactNode }) => (
  <span className="tsp-waiting">{children}</span>
);

/** Says so for a moment, without moving anything. */
function CopyLink({ address }: { address: string }) {
  const [said, setSaid] = useState("Copy link");
  useEffect(() => {
    if (said === "Copy link") return;
    const wait = setTimeout(() => setSaid("Copy link"), 2000);
    return () => clearTimeout(wait);
  }, [said]);
  return (
    <button
      type="button"
      className="tsp-button tsp-steady"
      onClick={() =>
        navigator.clipboard.writeText(address).then(
          () => setSaid("Copied"),
          () => setSaid("Can't copy"),
        )
      }
    >
      {said}
    </button>
  );
}
