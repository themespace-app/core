/** The runtime that's bundled in. Its types stand in for React's. */
import * as compat from "preact/compat";
import type { ReactElement, ReactPortal } from "react";

type Runtime = {
  render(tree: ReactElement, into: Element): void;
  unmountComponentAtNode(from: Element): boolean;
  createPortal(tree: ReactElement, into: Element, key?: string): ReactPortal;
};
const runtime = compat as unknown as Runtime;
export const { render, unmountComponentAtNode } = runtime;
/** Preact takes no key here, and without one it can mix up two panels. */
export function createPortal(tree: ReactElement, into: Element, key: string): ReactPortal {
  return Object.assign(runtime.createPortal(tree, into), { key });
}
