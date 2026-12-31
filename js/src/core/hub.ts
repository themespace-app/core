import type { Theme } from "../../../lib/theme";
import type { Added, Settings } from "./settings";

/** Where people get the hub. */
export const hubPage = "https://themespace.app/hub";

export type Pair = { light: Theme; dark: Theme };
export type HubStatus = {
  on: boolean;
  /** One line about it. */
  text: string;
  /** Themes that changed here and in another app. */
  clashes: { id: string; name: string }[];
  /** Whether the hub is on this computer. */
  hasHub: boolean;
  /** What someone should know. Another object each time. */
  problem?: { text: string };
};
/** `Link::answer` in the Rust crate `themespace`, which the program around the page has. */
type Bridge = (request: string) => Promise<string>;
type Answer = Omit<HubStatus, "problem"> & {
  mark: string;
  settings: unknown;
  waiting: Pair | null;
  problem: string | null;
};

/** How often to look for what other apps changed. */
const look = 500;

function findBridge(): Bridge | undefined {
  const { themespaceHub, __TAURI_INTERNALS__: tauri } = globalThis as {
    themespaceHub?: Bridge;
    __TAURI_INTERNALS__?: { invoke(command: string, given: object): Promise<string> };
  };
  if (themespaceHub) return themespaceHub;
  return tauri && ((request) => tauri.invoke("plugin:themespace|ask", { request }));
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** What the hub made of `sent`, with what the person changed since on top. */
export function rebase(told: Settings, sent: Settings, now: Settings): Settings {
  if (now === sent) return told;
  const mine = <Key extends keyof Settings>(key: Key) =>
    (same(now[key], sent[key]) ? told : now)[key];
  const find = (all: Added[], id: string) => all.find((one) => one.theme.id === id);
  const changed = (id: string) => !same(find(now.added, id), find(sent.added, id));
  const added = told.added.flatMap((one) => {
    const { id } = one.theme;
    return changed(id) ? (find(now.added, id) ?? []) : one;
  });
  const isNew = ({ theme: { id } }: Added) => changed(id) && !find(told.added, id);
  return {
    ...told,
    mode: mine("mode"),
    changes: mine("changes"),
    light: mine("light"),
    dark: mine("dark"),
    favorites: mine("favorites"),
    added: [...added, ...now.added.filter(isNew)],
  };
}

/** Keeps an app's settings in step with the person's other apps, through the program around the page. */
export function createHub(app: {
  get(): Settings;
  set(next: Settings): void;
  read(raw: unknown): Settings;
  /** Wears something without saving it, or stops. */
  wait(pair?: Pair): void;
  tell(): void;
}) {
  let bridge: Bridge | undefined,
    status: HubStatus | undefined,
    waiting: Pair | null = null,
    /** What the other side last heard, and how things looked to it. */
    known: Settings | undefined,
    mark: string | undefined,
    /** Another for each time it starts. */
    running: object | undefined,
    last: Promise<unknown> = Promise.resolve();

  /** One at a time, or an older answer could undo a newer one. */
  function queue<Got>(task: () => Promise<Got>): Promise<Got> {
    const next = last.then(task);
    last = next.catch(() => {});
    return next;
  }
  async function ask(request: object) {
    const answer = JSON.parse(await bridge!(JSON.stringify(request)));
    if (answer.error) throw new Error(answer.error);
    return answer;
  }

  async function tellHub(request: object) {
    const sent = app.get();
    const { settings, mark: seen, waiting: pair, problem, ...rest }: Answer = await ask({
      ...request,
      settings: sent,
    });
    mark = seen;
    const next = { ...rest, ...(problem && { problem: { text: problem } }) };
    if (problem || !same({ ...status, problem: undefined }, { ...next, problem: undefined })) {
      status = next;
      app.tell();
    }
    known = sent;
    if (settings) {
      const told = app.read(settings),
        now = app.get();
      known = told;
      app.set(rebase(told, sent, now));
    }
    if (!same(waiting, pair)) app.wait((waiting = pair) ?? undefined);
  }
  /** Shares what changed here, and takes in what changed elsewhere. */
  async function hear() {
    if (known === app.get() && (await ask({ do: "look" })).mark === mark) return;
    await tellHub({ do: "hear" });
  }
  const act = (request: object) =>
    queue(() => tellHub(request)).catch(() => {
      status = status && { ...status, problem: { text: "Couldn't reach the hub. Try again." } };
      app.tell();
    });

  return {
    /** How things stand. `undefined` where there's no hub to reach, as on a website. */
    status: () => status,
    /** Turns it on or off. An app that's off keeps its themes. */
    turn: (on: boolean) => act({ do: "turn", on }),
    /** Keeps this app's copy of a theme, or takes the other one. */
    settle: (id: string, mine: boolean) => act({ do: "settle", id, mine }),
    /** Opens the hub, or brings it forward. `false` when it isn't on this computer. */
    open: () =>
      queue(async () => (await ask({ do: "open" })).opened === true).catch(() => false),
    hear() {
      if (running && status) void queue(hear).catch(() => {});
    },
    start(): () => void {
      bridge = findBridge();
      if (!bridge) return () => {};
      const run = (running = {});
      let timer: ReturnType<typeof setTimeout>;
      const again = async () => {
        try {
          await queue(hear);
        } catch {
          // The program around the page doesn't have the hub's part.
          if (!status) return;
        }
        if (run === running) timer = setTimeout(again, look);
      };
      void again();
      return () => {
        clearTimeout(timer);
        if (run === running) running = undefined;
      };
    },
  };
}
