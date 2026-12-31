import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { signIn, signOut, type Code, type Login } from "../core/online";
import { bring, entered as itemsOf, files, type Item } from "../core/bring";
import { add as addOne, insertAll, type Added } from "../core/settings";
import { More, Right, User } from "./icons";
import { Menu, type MenuItem } from "./menu";
import { useSession, useStore, type Message } from "./provider";

export type Online = {
  online: boolean;
  server: string;
  openPage: (address: string) => void;
  appName?: string;
};
/** What to say when something is done, and whether that's the end of it. */
type Outcome = { say?: Message; closes?: boolean };

export const count = (themes: unknown[]) =>
  themes.length === 1 ? "1 theme" : `${themes.length} themes`;

/** Bringing themes in, and the account that some of them need. */
export function useAccount({ online, server, openPage, appName }: Online, onDone: () => void, onFound: () => void) {
  const store = useStore(),
    { say, editing, tryOut } = useSession();
  const here = server.replace(/\/+$/, "");
  const kept = useSyncExternalStore(store.subscribe, store.login, () => undefined);
  const login = online && kept?.server === here ? kept : undefined;
  const [busy, setBusy] = useState(false),
    /** What was brought in, before someone decides. */
    [found, setFound] = useState<Added[]>(),
    [signingIn, setSigningIn] = useState<{ shown?: Code; cancel: () => void }>();
  const leaving = useRef<AbortController>(null);
  useEffect(() => {
    leaving.current = new AbortController();
    return () => leaving.current?.abort();
  }, []);

  function leave() {
    if (login) void signOut(login);
    store.setLogin(undefined);
  }
  /** Keeps the only theme someone brought and uses it, or some of several without. */
  async function add(added: Added[]): Promise<Outcome> {
    // They may be ones that ThemeSpace ships.
    await store.catalog.load().catch(() => {});
    if (found!.length === 1) {
      const { settings, theme } = addOne(store.get(), added[0], store.catalog);
      store.set(settings);
      return { say: { text: `Now using ${theme.name}.` }, closes: true };
    }
    store.set(insertAll(store.get(), added, store.catalog).settings);
    return { say: { text: `Added ${count(added)}.` }, closes: true };
  }
  /** The app wears it, until someone keeps it. */
  function wear(added: Added): Outcome {
    if (editing) throw new Error("Save or close the theme you're making first.");
    // Together, so the window gives the keyboard back before the bar takes it.
    onDone();
    tryOut(added);
    return {};
  }
  /** Does something that ends with a message, and says why when it can't. */
  async function work(task: () => Promise<Outcome>) {
    say(undefined);
    setBusy(true);
    try {
      // Someone who closed the window still gets the theme they asked for.
      const { say: done, closes } = await task();
      if (closes) onDone();
      if (done) say(done);
    } catch (error) {
      say({ text: (error as Error).message, problem: true });
    }
    setBusy(false);
  }

  /**
   * Shows what was brought in before anything is kept. `known` is one theme that says
   * itself what it is, which the app wears at once. `entered` is what to open again
   * after signing in.
   */
  async function open(items: Item[], known: boolean, entered?: string[], by = login): Promise<Outcome> {
    const { themes, problem, locked, ended } = await bring(items, store.catalog, server, by);
    if (ended) leave();
    if (known && themes.length === 1 && !problem) {
      // It may be one that ThemeSpace ships.
      await store.catalog.load().catch(() => {});
      return wear(themes[0]);
    }
    if (themes.length) {
      setFound(themes);
      onFound();
    }
    // Someone signed in has had their own themes looked through.
    const again = locked && !store.login() ? { locked: entered } : {};
    return problem ? { say: { text: problem, problem: true, ...again } } : {};
  }
  const enterAll = (entered: string[], by?: Login) => {
    const known = entered.length === 1 && /^[\s\ufeff]*[[{]/.test(entered[0]);
    return work(() => open(itemsOf(entered, online), known, entered, by ?? login));
  };

  /** Asks for a code to approve, opens the browser at it, then opens `entered`, if there is any. */
  async function enter(entered?: string[]) {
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
      if (entered) void enterAll(entered, next);
    } catch (error) {
      if (!signal.aborted) say({ text: (error as Error).message, problem: true });
    }
    setSigningIn(undefined);
  }

  return {
    hasAccount: online,
    login,
    busy,
    signingIn,
    openPage,
    leave,
    enter,
    /** Opens everything someone typed or pasted. */
    bring: (entered: string[]) => enterAll(entered),
    bringFiles: (chosen: File[]) => work(async () => open(await files(chosen), true)),
    found,
    forget: () => setFound(undefined),
    tryFound: () => void work(async () => wear(found![0])),
    /** Keeps these of what was found. */
    addFound: (chosen: Added[]) => void work(() => add(chosen)),
    /** Their sign-in turned out to have ended. */
    ended() {
      leave();
      say({ text: "Your ThemeSpace sign-in ended.", problem: true });
    },
  };
}
export type Account = ReturnType<typeof useAccount>;

const who = ({ name }: Login) => (name ? `Signed in as ${name}` : "Signed in to ThemeSpace");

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
  const { hasAccount, login } = account;
  const first = [...(login?.name?.trim() ?? "")][0]?.toUpperCase();
  const items: MenuItem[] = [
    ...(login
      ? [
          { label: who(login) },
          { label: "Themes in your account", run: onMine },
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
    ...(login ? [{ label: "Sign out", run: account.leave, apart: true }] : []),
  ];
  return (
    <Menu
      label={hasAccount ? "Account" : "Export or import themes"}
      hint={
        login
          ? who(login)
          : hasAccount
            ? "Sign in, or export and import your themes"
            : "Export or import your themes"
      }
      className={`tsp-button tsp-round${login ? " tsp-primary" : ""}`}
      items={items}
    >
      {first ? first : hasAccount ? <User /> : <More />}
    </Menu>
  );
}

/** Whose account it is, and a way out. */
export function AccountLine({ account }: { account: Account }) {
  if (!account.login) return null;
  return (
    <div className="tsp-row tsp-account">
      <span>{who(account.login)}</span>
      <button type="button" className="tsp-button" onClick={account.leave}>
        Sign out
      </button>
    </div>
  );
}

/** Offers to open a private theme, or shows the code to approve. */
export function SignInStep({ account }: { account: Account }) {
  const { message } = useSession(),
    { signingIn } = account;
  if (message?.locked) {
    const entered = message.locked;
    return (
      <Offer
        why="If it's one of your private themes, sign in to add it."
        action="Sign in"
        onClick={() => void account.enter(entered)}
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
            : "Getting a code from ThemeSpace…"}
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
