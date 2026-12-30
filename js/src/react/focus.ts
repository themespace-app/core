/**
 * Focuses something that has just appeared. A window that closes in the same change can
 * still hold the keyboard, as React and Preact don't finish the two in the same order,
 * so this tries once more when both are done. Returns what had the keyboard before.
 */
export function takeFocus(on: HTMLElement): () => HTMLElement | null {
  let before = document.activeElement as HTMLElement | null;
  on.focus();
  if (document.activeElement !== on)
    queueMicrotask(() => {
      if (!on.isConnected) return;
      before = document.activeElement as HTMLElement | null;
      on.focus();
    });
  return () => before;
}
