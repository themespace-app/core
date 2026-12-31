/** The runtime that's bundled in. Its types stand in for React's. */
import { createPortal as portal, render as draw, unmountComponentAtNode as remove } from "preact/compat";
import type { ReactElement, ReactPortal } from "react";

type Runtime = {
  render(tree: ReactElement, into: Element): void;
  unmountComponentAtNode(from: Element): boolean;
  createPortal(tree: ReactElement, into: Element, key?: string): ReactPortal;
};
// Named one by one: with all of it, Vite 6 and 7 break a label in Preact on a server.
const runtime = { createPortal: portal, render: draw, unmountComponentAtNode: remove } as unknown as Runtime;
export const { render, unmountComponentAtNode } = runtime;
/** Preact takes no key here, and without one it can mix up two panels. */
export function createPortal(tree: ReactElement, into: Element, key: string): ReactPortal {
  return Object.assign(runtime.createPortal(tree, into), { key });
}
