import { component$, Slot, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import { Link } from "@builder.io/qwik-city";

export default component$(() => {
  const appearance = useSignal("");
  // The theme and the panel are the browser's, so they start there, as soon as the page is ready.
  useVisibleTask$(
    async ({ cleanup }) => {
      const { createThemeSpace } = await import("@themespace/web");
      await import("@themespace/web/element");
      const space = createThemeSpace();
      const show = () => (appearance.value = space.store.appearance());
      space.store.subscribe(show);
      show();
      cleanup(() => space.destroy());
    },
    { strategy: "document-ready" },
  );
  return (
    <>
      <nav>
        <Link href="/">Settings</Link> <Link href="/notes/">Notes</Link> <output data-appearance>{appearance.value}</output>
      </nav>
      <Slot />
    </>
  );
});
