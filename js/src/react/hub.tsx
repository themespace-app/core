import { useId } from "react";
import { hubPage } from "../core/hub";
import { useHub, useSession, useStore } from "./provider";

/** Everything about the hub in a row: how things stand, a button that opens it, and a switch. */
export function HubRow({ openPage }: { openPage: (address: string) => void }) {
  const store = useStore(),
    status = useHub(store),
    { say } = useSession();
  const id = useId();
  if (!status) return null;
  const { hub } = store;
  return (
    <section className="tsp-hub" aria-labelledby={id}>
      <div>
        <div>
          <strong id={id}>ThemeSpace Hub</strong>
          <span className="tsp-quiet" id={`${id}-text`}>
            {status.text}
          </span>
        </div>
        <button
          type="button"
          className="tsp-button"
          onClick={async () => {
            if (!(await hub.open())) openPage(hubPage);
          }}
        >
          {status.hasHub ? "Open hub" : "Get hub"}
        </button>
        <label className="tsp-switch">
          <input
            type="checkbox"
            role="switch"
            aria-labelledby={id}
            aria-describedby={`${id}-text`}
            checked={status.on}
            onChange={(event) => {
              say(undefined);
              void hub.turn(event.target.checked);
            }}
          />
        </label>
      </div>
      {status.clashes.map((clash) => (
        <div key={clash.id}>
          <div>
            <strong>{clash.name}</strong>
            <span className="tsp-quiet">Changed here and in another app. Only one is kept.</span>
          </div>
          <button type="button" className="tsp-button" onClick={() => void hub.settle(clash.id, true)}>
            Keep this app's
          </button>
          <button type="button" className="tsp-button" onClick={() => void hub.settle(clash.id, false)}>
            Use the other app's
          </button>
        </div>
      ))}
    </section>
  );
}
