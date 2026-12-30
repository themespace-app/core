import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type AllowedComponentProps,
  type ComponentCustomProps,
  type Prop,
  type PropType,
  type VNodeProps,
} from "vue";
import { useSpace } from "./space.js";
import type { MountedPanel, PanelProps } from "./web/index.js";

// Without a default, Vue makes a boolean that's left out `false`.
const part = { type: Boolean, default: undefined };
const props = {
  modes: part,
  themes: part,
  library: part,
  sliders: part,
  popup: part,
  online: part,
  server: String,
  signIn: String as PropType<PanelProps["signIn"]>,
  appName: String,
  openPage: Function as PropType<PanelProps["openPage"]>,
  className: String,
} satisfies Record<keyof PanelProps, Prop<unknown>>;

/** A settings page for themes. The app needs `app.use(themeSpacePlugin())`. */
export const AppearancePanel = defineComponent({
  name: "AppearancePanel",
  props,
  setup(props) {
    const space = useSpace(),
      box = ref<HTMLElement>();
    let panel: MountedPanel | undefined;
    onMounted(() => (panel = space.panel(box.value!, { ...props })));
    watch(
      () => ({ ...props }),
      (now) => panel?.update(now),
    );
    onBeforeUnmount(() => panel?.destroy());
    return () => h("div", { ref: box, class: "tsp-host" });
  },
  // Vue's own type for this differs between its versions.
}) as unknown as new () => {
  $props: PanelProps & VNodeProps & AllowedComponentProps & ComponentCustomProps;
};
