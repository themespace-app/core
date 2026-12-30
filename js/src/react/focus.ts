/** What has the keyboard, inside a component's shadow root too. */
export function focused(): HTMLElement | null {
  let on = document.activeElement;
  while (on?.shadowRoot?.activeElement) on = on.shadowRoot.activeElement;
  return on as HTMLElement | null;
}
/**
 * Focuses something that has just appeared. A window that closes in the same change can
 * still hold the keyboard, as React and Preact don't finish the two in the same order,
 * so this tries once more when both are done. Returns what had the keyboard before.
 */
export function takeFocus(on: HTMLElement): () => HTMLElement | null {
  let before = focused();
  on.focus();
  if (focused() !== on)
    queueMicrotask(() => {
      if (!on.isConnected) return;
      before = focused();
      on.focus();
    });
  return () => before;
}
