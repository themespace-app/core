import type { Ink } from "./app-files.js";
import { ansi, clear, data, lines, of256, pairs, plain, said, type App } from "./app-kit.js";
import { rgb } from "./theme.js";

const bare = (color: string) => color.slice(1);
const note = (name: string) => `# ${said(name)}`;
const csv = (color: string) => rgb(color).join(",");
const semi = (color: string) => rgb(color).join(";");

/** One tag and what's in it, for Blender. */
const tag = (name: string, colors: Record<string, string>, inside: string[] = []) => {
  const open = `<${name}${Object.entries(colors)
    .map(([key, value]) => ` ${key}="${value}"`)
    .join("")}`;
  return inside.length ? [`${open}>`, ...inside.map((line) => `  ${line}`), `</${name}>`] : [`${open} />`];
};

const blender = ({ c, mix }: Ink) => {
  const solid = (color: string) => clear(color, 1);
  const none = clear(c.background, 0);
  const soft = (color: string, alpha = 0.25) => clear(color, alpha);
  const widget = (inner: string, over: Record<string, string> = {}) => ({
    outline: solid(c.border),
    outline_sel: solid(c.accent),
    inner: solid(inner),
    inner_sel: solid(c.accentFill),
    item: solid(c.muted),
    text: c.foreground,
    text_sel: c.accentForeground,
    ...over,
  });
  const chosen = { inner_sel: solid(c.selection), text_sel: c.selectionForeground };
  const flat = { outline: none, outline_sel: none };
  const button = mix(c.elevated, c.foreground, 0.1);
  const widgets: Record<string, Record<string, string>> = {
    regular: widget(button),
    tool: widget(button),
    toolbar_item: widget(c.elevated),
    radio: widget(button),
    text: widget(c.input, { ...chosen, item: solid(c.selection) }),
    option: widget(c.input),
    toggle: widget(button),
    num: widget(button, { ...chosen }),
    numslider: widget(button, { ...chosen, item: solid(c.accentFill) }),
    box: widget(c.surface),
    curve: widget(c.input, { item: solid(c.accent) }),
    menu: widget(c.input, { ...chosen }),
    pulldown: widget(c.elevated, { ...flat, ...chosen, inner: none }),
    menu_back: widget(c.elevated, { outline_sel: solid(c.border), ...chosen }),
    pie_menu: widget(c.elevated),
    tooltip: widget(c.elevated, { outline_sel: solid(c.border), ...chosen }),
    menu_item: widget(c.elevated, { ...flat, ...chosen, inner: none }),
    scroll: widget(c.surface, { ...flat, inner_sel: solid(c.border), item: solid(c.muted) }),
    progress: widget(c.border, { item: solid(c.accentFill) }),
    list_item: widget(c.elevated, { ...flat, ...chosen, inner: none }),
    tab: widget(c.surface, { ...flat, inner_sel: solid(c.elevated), text: c.muted, text_sel: c.foreground }),
  };
  const space = (back: string, colors = {}) =>
    tag("space", {}, tag("ThemeSpaceGeneric", { back, text: c.foreground, text_hi: c.foreground, header: solid(c.surface), ...colors }));
  const editor = (id: string, type: string, back: string, colors: Record<string, string> = {}) =>
    tag(id, {}, tag(type, colors, space(back)));
  const grid = mix(c.background, c.foreground, 0.08);
  return tag("bpy", {}, [
    ...tag("Theme", {}, [
      ...tag("user_interface", {}, [
        ...tag(
          "ThemeUserInterface",
          {
            widget_emboss: none,
            link: solid(c.info),
            editor_border: c.border,
            editor_outline: solid(c.border),
            editor_outline_active: solid(c.accent),
            widget_text_cursor: c.accent,
            panel_header: solid(c.elevated),
            panel_title: c.foreground,
            panel_text: c.foreground,
            panel_back: solid(c.elevated),
            panel_sub_back: soft(c.background, 0.35),
            panel_outline: soft(c.border),
            panel_active: solid(c.accent),
            transparent_checker_primary: mix(c.background, c.foreground, 0.18),
            transparent_checker_secondary: mix(c.background, c.foreground, 0.1),
            axis_x: c.error,
            axis_y: c.success,
            axis_z: c.info,
            axis_w: c.accent2,
            gizmo_hi: c.foreground,
            gizmo_primary: c.warning,
            gizmo_secondary: c.info,
            gizmo_view_align: c.foreground,
            gizmo_a: c.success,
            gizmo_b: c.error,
            icon_scene: solid(c.foreground),
            icon_collection: solid(c.foreground),
            icon_object: solid(c.warning),
            icon_object_data: solid(c.success),
            icon_modifier: solid(c.info),
            icon_shading: solid(c.error),
            icon_folder: solid(c.accent),
            icon_autokey: solid(c.error),
          },
          [
            ...Object.entries(widgets).flatMap(([id, colors]) =>
              tag(`wcol_${id}`, {}, tag("ThemeWidgetColors", colors)),
            ),
            ...tag(
              "wcol_state",
              {},
              tag("ThemeWidgetStateColors", {
                error: soft(c.error, 0.6),
                warning: solid(c.warning),
                info: soft(c.info, 0.4),
                success: solid(c.success),
              }),
            ),
          ],
        ),
      ]),
      ...tag("regions", {}, [
        ...tag("ThemeRegions", {}, [
          ...tag("asset_shelf", {}, tag("ThemeRegionsAssetShelf", { back: solid(c.surface), header_back: solid(c.elevated) })),
          ...tag("channels", {}, tag("ThemeRegionsChannels", { back: c.surface, text: c.foreground, text_selected: c.accent })),
          ...tag("scrubbing", {}, tag("ThemeRegionsScrubbing", { back: solid(c.surface), text: c.foreground })),
          ...tag("sidebars", {}, tag("ThemeRegionsSidebars", { back: solid(c.surface), tab_back: solid(c.surface) })),
        ]),
      ]),
      ...tag("common", {}, [
        ...tag("ThemeCommon", {}, [
          ...tag(
            "anim",
            {},
            tag("ThemeCommonAnim", {
              playhead: c.accent,
              channel: solid(c.surface),
              channel_selected: soft(c.selection, 0.6),
              keyframe: c.foreground,
              keyframe_selected: c.warning,
            }),
          ),
        ]),
      ]),
      ...tag("view_3d", {}, [
        ...tag(
          "ThemeView3D",
          {
            grid: soft(c.foreground, 0.1),
            grid_major: soft(c.foreground, 0.18),
            wire: c.background,
            wire_edit: c.background,
            object_selected: c.accent,
            object_active: c.accent2,
            camera: c.muted,
            empty: c.muted,
            light: soft(c.muted, 0.5),
            speaker: c.muted,
            vertex: c.background,
            vertex_select: c.warning,
            edge_select: c.warning,
            face_select: soft(c.warning, 0.2),
          },
          [
            ...tag("space", {}, [
              ...tag("ThemeSpaceGradient", { text: c.foreground, text_hi: c.foreground, header: clear(c.surface, 0.7) }, [
                ...tag("gradients", {}, tag("ThemeGradientColors", { background_type: "SINGLE_COLOR", high_gradient: c.background, gradient: c.background })),
              ]),
            ]),
          ],
        ),
      ]),
      ...editor("graph_editor", "ThemeGraphEditor", c.background, { grid }),
      ...editor("file_browser", "ThemeFileBrowser", c.background, { row_alternate: soft(c.foreground, 0.03) }),
      ...editor("nla_editor", "ThemeNLAEditor", c.background, { grid }),
      ...editor("dopesheet_editor", "ThemeDopeSheet", c.background, { grid }),
      ...editor("image_editor", "ThemeImageEditor", c.background),
      ...editor("sequence_editor", "ThemeSequenceEditor", c.background, { grid, preview_back: c.background }),
      ...editor("properties", "ThemeProperties", c.surface, { match: c.accent }),
      ...editor("text_editor", "ThemeTextEditor", c.background, {
        line_numbers: c.muted,
        line_numbers_background: c.surface,
        selected_text: c.selection,
        cursor: c.accent,
        syntax_builtin: c.syntaxType,
        syntax_symbols: c.accent,
        syntax_special: c.accent2,
        syntax_preprocessor: c.accent2,
        syntax_reserved: c.syntaxKeyword,
        syntax_comment: c.syntaxComment,
        syntax_string: c.syntaxString,
        syntax_numbers: c.syntaxNumber,
      }),
      ...editor("node_editor", "ThemeNodeEditor", c.background, {
        grid,
        node_selected: c.accent,
        node_active: c.foreground,
        wire: solid(c.background),
        wire_inner: c.muted,
        wire_select: solid(c.accent),
        node_backdrop: solid(c.elevated),
      }),
      ...editor("outliner", "ThemeOutliner", c.surface, {
        match: c.accent,
        selected_highlight: mix(c.surface, c.selection, 0.6),
        active: c.selection,
        selected_object: c.warning,
        active_object: c.foreground,
        row_alternate: soft(c.foreground, 0.03),
      }),
      ...editor("info", "ThemeInfo", c.background),
      ...editor("preferences", "ThemePreferences", c.surface, { match: c.accent }),
      ...editor("console", "ThemeConsole", c.background, {
        line_output: c.info,
        line_input: c.foreground,
        line_info: c.success,
        line_error: c.error,
        cursor: c.accent,
        select: soft(c.selection, 0.7),
      }),
      ...editor("topbar", "ThemeTopBar", c.surface),
      ...editor("statusbar", "ThemeStatusBar", c.surface),
      ...editor("spreadsheet", "ThemeSpreadsheet", c.background, { row_alternate: soft(c.foreground, 0.03) }),
    ]),
    // Empty, but Blender won't read a theme without it.
    "<ThemeStyle></ThemeStyle>",
  ]);
};

const gimp = ({ c, mix }: Ink) => ({
  "fg-color": c.foreground,
  "bg-color": c.surface,
  "border-color": c.border,
  "dimmed-fg-color": c.muted,
  "disabled-fg-color": c.muted,
  "disabled-button-color": mix(c.surface, c.muted, 0.6),
  "hover-color": mix(c.surface, c.accent, 0.35),
  "widget-bg-color": c.input,
  "selected-color": c.selection,
  "extreme-bg-color": c.background,
  "extreme-selected-color": c.selection,
  "strong-border-color": c.border,
  "stronger-border-color": mix(c.border, c.foreground, 0.15),
  "edge-border-color": c.border,
  "scrollbar-slider-color": c.muted,
  "scrollbar-trough-color": c.surface,
  "ruler-color": c.elevated,
});

/** Look of each kind of text in TeXstudio. */
const texstudio = ({ c, mix }: Ink): Record<string, { fg?: string; bg?: string; bold?: true }> => {
  const faint = (color: string) => mix(c.background, color, 0.2);
  const keyword = { fg: c.syntaxKeyword };
  const comment = { fg: c.syntaxComment };
  const text = { fg: c.syntaxString };
  const number = { fg: c.syntaxNumber };
  return {
    normal: { fg: c.foreground },
    background: { fg: c.foreground, bg: c.background },
    text: { fg: c.foreground },
    selection: { fg: c.selectionForeground, bg: c.selection },
    current: { bg: mix(c.background, c.foreground, 0.05) },
    "line:error": { bg: faint(c.error) },
    "line:warning": { bg: faint(c.warning) },
    "line:badbox": { bg: faint(c.info) },
    magicComment: { fg: c.accent2 },
    commentTodo: { fg: c.warning },
    comment,
    keyword,
    "extra-keyword": { fg: c.syntaxFunction },
    "math-keyword": { fg: c.syntaxType },
    link: { fg: c.info },
    "align-ampersand": { fg: c.accent2, bold: true },
    verbatim: text,
    picture: { fg: c.syntaxType },
    "picture-keyword": keyword,
    braceMatch: { fg: c.accent, bg: c.elevated, bold: true },
    braceMismatch: { fg: c.error, bold: true },
    search: { bg: mix(c.background, c.warning, 0.35) },
    replacement: { bg: mix(c.background, c.success, 0.35) },
    numbers: number,
    "math-delimiter": { fg: c.accent },
    "math-text": { fg: c.syntaxNumber },
    escapeseq: { fg: c.accent2 },
    latexSyntaxMistake: { fg: c.error, bg: faint(c.error) },
    environment: { fg: c.syntaxType },
    referencePresent: { fg: c.success },
    referenceMissing: { fg: c.error },
    referenceMultiple: { fg: c.warning },
    citationPresent: { fg: c.success },
    citationMissing: { fg: c.error },
    packagePresent: { fg: c.success },
    packageMissing: { fg: c.error },
    structure: { fg: c.accent, bg: c.surface, bold: true },
    diffDelete: { bg: faint(c.error) },
    diffAdd: { bg: faint(c.success) },
    diffReplace: { bg: faint(c.warning) },
    previewSelection: { bg: faint(c.accent) },
    "lua:keyword": keyword,
    "lua:comment": comment,
    "asymptote:keyword": keyword,
    "asymptote:type": { fg: c.syntaxType },
    "asymptote:numbers": number,
    "asymptote:string": text,
    "asymptote:comment": comment,
    "qtscript:comment": comment,
    "qtscript:string": text,
    "qtscript:number": number,
    "qtscript:keyword": keyword,
  };
};

const zotero = ({ c, mix }: Ink) => {
  const over = (amount: number) => mix(c.background, c.foreground, amount);
  return {
    "accent-blue": c.accentFill,
    "accent-blue10": clear(c.accentFill, 0.15),
    "accent-blue30": clear(c.accentFill, 0.35),
    "accent-blue50": clear(c.accentFill, 0.55),
    "accent-azure": c.info,
    "accent-gold": c.warning,
    "accent-yellow": c.warning,
    "accent-orange": c.warning,
    "accent-green": c.success,
    "accent-teal": c.info,
    "accent-red": c.error,
    "accent-white": c.accentForeground,
    "accent-wood": c.accent2,
    "accent-highlight": clear(c.warning, 0.3),
    "fill-primary": c.foreground,
    "fill-secondary": c.muted,
    "fill-tertiary": clear(c.foreground, 0.35),
    "fill-quarternary": clear(c.foreground, 0.14),
    "fill-quinary": clear(c.foreground, 0.07),
    "fill-senary": clear(c.foreground, 0.04),
    "color-background": c.background,
    "color-background30": clear(c.background, 0.3),
    "color-background50": clear(c.background, 0.5),
    "color-background70": clear(c.background, 0.7),
    "color-border": c.border,
    "color-border50": clear(c.border, 0.5),
    "color-button": c.elevated,
    "color-control": c.elevated,
    "color-invalid": c.error,
    "color-invalid-background": mix(c.background, c.error, 0.15),
    "color-menu": c.elevated,
    "color-menu-opaque": c.elevated,
    "color-panedivider": c.border,
    "color-sidepane": c.surface,
    "color-tabbar": c.surface,
    "color-toolbar": c.surface,
    "color-scrollbar": c.muted,
    "color-scrollbar-hover": c.foreground,
    "color-stripe": clear(c.foreground, 0.04),
    "color-stripe-on-background": over(0.04),
    "color-quinary-on-background": over(0.07),
    "color-quarternary-on-background": over(0.14),
    "color-quinary-on-sidepane": mix(c.surface, c.foreground, 0.07),
    "color-quarternary-on-sidepane": mix(c.surface, c.foreground, 0.14),
    "color-accent": c.accentFill,
    "color-accent-text": c.accentForeground,
  };
};

const gitk = ({ c, mix }: Ink) => {
  const list = (all: string[]) => `{${all.join(" ")}}`;
  const faint = (color: string) => mix(c.background, color, 0.15);
  return {
    uicolor: c.surface,
    uifgcolor: c.foreground,
    uifgdisabledcolor: c.muted,
    bgcolor: c.background,
    fgcolor: c.foreground,
    selectbgcolor: c.selection,
    colors: list([c.accent, c.success, c.accent2, c.warning, c.info, c.accent3]),
    diffcolors: list([c.error, c.success, c.info]),
    diffbgcolors: list([faint(c.error), faint(c.success)]),
    mergecolors: list([c.accent, c.success, c.accent2, c.warning, c.info, c.accent3]),
    markbgcolor: c.elevated,
    headbgcolor: c.success,
    headfgcolor: c.background,
    headoutlinecolor: c.success,
    remotebgcolor: c.info,
    tagbgcolor: c.warning,
    tagfgcolor: c.background,
    tagoutlinecolor: c.warning,
    reflinecolor: c.muted,
    filesepbgcolor: c.elevated,
    filesepfgcolor: c.foreground,
    linehoverbgcolor: c.elevated,
    linehoverfgcolor: c.foreground,
    linehoveroutlinecolor: c.border,
    mainheadcirclecolor: c.warning,
    workingfilescirclecolor: c.error,
    indexcirclecolor: c.success,
    circlecolors: list([c.background, c.accent, c.muted, c.accent, c.accent]),
    linkfgcolor: c.info,
    circleoutlinecolor: c.muted,
    foundbgcolor: mix(c.background, c.warning, 0.4),
    currentsearchhitbgcolor: mix(c.background, c.accent, 0.5),
  };
};

const spyder = ({ c, mix }: Ink) => {
  const text = (color: string, bold = false, italic = false) =>
    `('${color}', ${bold ? "True" : "False"}, ${italic ? "True" : "False"})`;
  return {
    background: c.background,
    currentline: mix(c.background, c.foreground, 0.08),
    currentcell: mix(c.background, c.foreground, 0.04),
    occurrence: mix(c.background, c.accent, 0.35),
    ctrlclick: c.info,
    sideareas: c.surface,
    matched_p: mix(c.background, c.success, 0.4),
    unmatched_p: mix(c.background, c.error, 0.4),
    normal: text(c.foreground),
    keyword: text(c.syntaxKeyword),
    magic: text(c.accent2),
    builtin: text(c.syntaxType),
    definition: text(c.syntaxFunction, true),
    comment: text(c.syntaxComment, false, true),
    string: text(c.syntaxString),
    number: text(c.syntaxNumber),
    instance: text(c.accent2, false, true),
  };
};

const fcitx = ({ c }: Ink, name: string): Record<string, Record<string, string>> => {
  const around = (all: string) => ({ Left: all, Right: all, Top: all, Bottom: all });
  const back = { Color: c.elevated, BorderColor: c.border, BorderWidth: "1" };
  return {
    Metadata: { Name: name, Version: "1", Author: "ThemeSpace", Description: name, ScaleWithDPI: "True" },
    InputPanel: {
      NormalColor: c.foreground,
      HighlightCandidateColor: c.selectionForeground,
      HighlightColor: c.accentForeground,
      HighlightBackgroundColor: c.accentFill,
    },
    "InputPanel/TextMargin": around("6"),
    "InputPanel/ContentMargin": around("3"),
    "InputPanel/Background": back,
    "InputPanel/Background/Margin": around("3"),
    "InputPanel/Highlight": { Color: c.selection },
    "InputPanel/Highlight/Margin": around("6"),
    "InputPanel/PrevPage": { Image: "prev.svg" },
    "InputPanel/PrevPage/ClickMargin": around("5"),
    "InputPanel/NextPage": { Image: "next.svg" },
    "InputPanel/NextPage/ClickMargin": around("5"),
    Menu: { NormalColor: c.foreground, HighlightCandidateColor: c.selectionForeground },
    "Menu/Background": back,
    "Menu/Background/Margin": around("3"),
    "Menu/ContentMargin": around("3"),
    "Menu/CheckBox": { Image: "radio.svg" },
    "Menu/SubMenu": { Image: "next.svg" },
    "Menu/Highlight": { Color: c.selection },
    "Menu/Highlight/Margin": around("6"),
    "Menu/Separator": { Color: c.border },
    "Menu/TextMargin": around("6"),
  };
};
const picture = (size: [number, number], inside: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}" viewBox="0 0 ${size[0]} ${size[1]}">${inside}</svg>\n`;
const arrow = (color: string, path: string) =>
  picture([10, 16], `<path fill="none" stroke="${color}" stroke-width="1.600" d="${path}"/>`);

/** Lines a shell reads when it starts. Every color here is digits or a name, never the theme's own text. */
const shell = (file: string, extra?: string) => [
  ["Add to your shell\u2019s settings, `~/.bashrc` or `~/.zshrc`", `. ${file}`] as [string, string],
  ...(extra ? [extra] : []),
  "Open a new terminal",
];

/** Programs to make things in, and the small ones that go with a shell. */
export const studioApps: App[] = [
  {
    id: "blender",
    name: "Blender",
    category: "Desktop",
    format: "Blender XML",
    docs: "https://docs.blender.org/manual/en/latest/editors/preferences/themes.html",
    summary: "Every editor, button, menu, and what you have selected.",
    color: "#cca370",
    limitation: "Made for Blender 5.",
    steps: ({ file }) => [
      "In Blender, open **Edit → Preferences → Themes**",
      `Click the arrow at the top, then **Install…**, and pick \`${file}.xml\``,
    ],
    each: (ink, { id }) => [[`${id}.xml`, lines(blender(ink))]],
  },
  {
    id: "gimp",
    name: "GIMP",
    category: "Desktop",
    format: "CSS",
    docs: "https://docs.gimp.org/3.0/en/gimp-prefs-theme.html",
    summary: "The window around your picture: tools, panels and menus.",
    color: "#cc9057",
    limitation: "Needs GIMP 3.",
    steps: ({ mode }) => [
      "In GIMP, open **Edit → Preferences → Folders** to see where its folder is",
      `Copy \`gimp-${mode}.css\` there and name it \`gimp.css\``,
      `Under **Interface → Theme**, pick **Default** and the ${mode} colors`,
      "Open GIMP again",
    ],
    each: (ink, { name, mode }) => [
      [
        `gimp-${mode}.css`,
        `/* ${said(name).replaceAll("*/", "")} */\n` +
          pairs(gimp(ink), (key, value) => `@define-color ${key} ${value};`),
      ],
    ],
  },
  {
    id: "zotero",
    name: "Zotero",
    category: "Productivity",
    format: "CSS",
    docs: "https://www.zotero.org/support/kb/profile_directory",
    summary: "Your library, the side panels and the tabs, in light and dark.",
    color: "#ce9774",
    steps: () => [
      "In Zotero, open **Settings → Advanced → Config Editor**",
      ["Set this to `true`", "toolkit.legacyUserProfileCustomizations.stylesheets"],
      "In the folder of your Zotero profile, make a folder called `chrome`",
      "Copy `userChrome.css` there, then open Zotero again",
      "The guide below says where that profile is",
    ],
    once: (light, dark, { name }) => {
      const side = (mode: string, ink: Ink) =>
        `@media (prefers-color-scheme: ${mode}) {\n  :root {\n` +
        pairs(zotero(ink), (key, value) => `    --${key}: ${value} !important;`) +
        "  }\n}\n";
      return [
        ["userChrome.css", `/* ${said(name).replaceAll("*/", "")} */\n${side("light", light)}${side("dark", dark)}`],
      ];
    },
  },
  {
    id: "texstudio",
    name: "TeXstudio",
    category: "Editors",
    format: "TeXstudio profile",
    docs: "https://texstudio-org.github.io/configuration.html",
    summary: "LaTeX as you write it: commands, math, comments and mistakes.",
    color: "#ba93c6",
    limitation: "The window around it follows the style you picked in its settings.",
    steps: ({ file }) => [
      "In TeXstudio, open **Options → Load Profile…**",
      `Pick \`${file}.txsprofile\``,
      "Open TeXstudio again",
    ],
    each: (ink, { id, name }) => [
      [
        `${id}.txsprofile`,
        lines([
          `; ${said(name)}`,
          "[formats]",
          "version=1.0",
          ...Object.entries(texstudio(ink)).flatMap(([part, { fg, bg, bold }]) => {
            const key = `data\\${encodeURIComponent(part)}`;
            return [
              `${key}\\bold=${!!bold}`,
              ...(fg ? [`${key}\\foreground=${fg}`] : []),
              ...(bg ? [`${key}\\background=${bg}`] : []),
            ];
          }),
        ]),
      ],
    ],
  },
  {
    id: "spyder",
    name: "Spyder",
    category: "Editors",
    format: "INI",
    docs: "https://docs.spyder-ide.org/current/options.html#appearance",
    summary: "Python code in the editor and in the console.",
    color: "#cc9057",
    steps: ({ file }) => [
      "Close Spyder",
      "Open `.spyder-py3/config/spyder.ini` in your home folder",
      "On Linux it\u2019s `~/.config/spyder-py3/config/spyder.ini`",
      "Under `[appearance]`, take out the lines that start with `selected` and `custom_names`",
      `Open \`${file}.ini\` and paste what\u2019s in it right under \`[appearance]\``,
    ],
    each: (ink, { id, name }) => [
      [
        `${id}.ini`,
        lines([note(name), `selected = ${id}`, `custom_names = ['${id}']`, `${id}/name = ${plain(name)}`]) +
          pairs(spyder(ink), (key, value) => `${id}/${key} = ${value}`),
      ],
    ],
  },
  {
    id: "focuswriter",
    name: "FocusWriter",
    category: "Editors",
    format: "FocusWriter theme",
    docs: "https://gottcode.org/focuswriter/",
    summary: "The page you write on, and what\u2019s behind it.",
    color: "#a0c080",
    steps: ({ file }) => [
      "In FocusWriter, open **Settings → Themes → Custom**",
      `Click the arrow beside **New**, then **Import**, and pick \`${file}.theme\``,
      "Choose it and close the window",
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.theme`,
        lines([
          "[General]",
          `Name=${plain(name)}`,
          `LoadColor=${c.background}`,
          "",
          "[Background]",
          `Color=${c.surface}`,
          "ImageFile=",
          "Type=0",
          "",
          "[Foreground]",
          `Color=${c.background}`,
          "Margin=65",
          "Opacity=100",
          "Padding=30",
          "Position=1",
          "RoundingDisabled=10",
          "Width=700",
          "",
          "[Text]",
          `Color=${c.foreground}`,
          `Misspelled=${c.error}`,
        ]),
      ],
    ],
  },
  {
    id: "kdiff3",
    name: "KDiff3",
    category: "Productivity",
    format: "INI",
    docs: "https://docs.kde.org/stable5/en/kdiff3/kdiff3/options.html",
    summary: "The files side by side, and where they differ.",
    color: "#739fc5",
    limitation: "The window around them follows your system.",
    steps: ({ file }) => [
      "Close KDiff3",
      `Open \`${file}.conf\` and copy what\u2019s in it`,
      "In `~/.config/kdiff3rc`, take out the old lines with these names",
      "Paste the new ones right under `[KDiff3 Options]`",
    ],
    each: ({ c, mix }, { id, name }) => [
      [
        `${id}.conf`,
        note(name) +
          "\n" +
          pairs(
            {
              FgColor: c.foreground,
              BgColor: c.background,
              DiffBgColor: mix(c.background, c.foreground, 0.08),
              ColorA: c.info,
              ColorB: c.success,
              ColorC: c.accent2,
              ColorForConflict: c.error,
              CurrentRangeBgColor: mix(c.background, c.accent, 0.18),
              CurrentRangeDiffBgColor: mix(c.background, c.accent, 0.32),
              ManualAlignmentRangeColor: mix(c.background, c.warning, 0.3),
              NewestFileColor: c.success,
              OldestFileColor: c.error,
              MidAgeFileColor: c.warning,
              MissingFileColor: c.muted,
            },
            (key, value) => `${key}=${csv(value)}`,
          ),
      ],
    ],
  },
  {
    id: "gitk",
    name: "gitk",
    category: "Productivity",
    format: "Tcl",
    docs: "https://git-scm.com/docs/gitk#_files",
    summary: "The history, its branches and tags, and what changed.",
    color: "#a0c080",
    steps: ({ file }) => [
      "Close gitk",
      `Open \`${file}.tcl\` and copy what\u2019s in it`,
      "Add it at the end of `~/.config/git/gitk`, or make that file",
      "Open gitk again",
    ],
    each: (ink, { id, name }) => [
      [
        `${id}.tcl`,
        note(name).replace(/[\\{}]/g, "") +
          "\n" +
          pairs(gitk(ink), (key, value) => `set ${key} ${value.startsWith("{") ? value : `{${value}}`}`),
      ],
    ],
  },
  {
    id: "hyprlock",
    name: "hyprlock",
    category: "Desktop",
    format: "hyprlock config",
    docs: "https://wiki.hypr.land/Hypr-Ecosystem/hyprlock/",
    summary: "A lock screen with the time and one field.",
    color: "#739fc5",
    limitation: "It\u2019s a whole lock screen. To keep your own, copy only the colors into it.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/hypr/hyprlock/\``,
      ["Add to `~/.config/hypr/hyprlock.conf`", `source = ~/.config/hypr/hyprlock/${file}.conf`],
      "Take out the `background`, `input-field` and `label` parts that file has already",
    ],
    each: ({ c }, { id, name }) => {
      const ink = (color: string) => `rgb(${bare(color)})`;
      return [
        [
          `${id}.conf`,
          lines([
            note(name).replaceAll("$", ""),
            "background {",
            "  monitor =",
            `  color = ${ink(c.background)}`,
            "}",
            "input-field {",
            "  monitor =",
            "  size = 300, 52",
            "  outline_thickness = 2",
            "  rounding = 12",
            `  outer_color = ${ink(c.border)}`,
            `  inner_color = ${ink(c.surface)}`,
            `  font_color = ${ink(c.foreground)}`,
            `  check_color = ${ink(c.accent)}`,
            `  fail_color = ${ink(c.error)}`,
            `  capslock_color = ${ink(c.warning)}`,
            "  fade_on_empty = false",
            "  placeholder_text = Password",
            "  position = 0, -60",
            "  halign = center",
            "  valign = center",
            "}",
            "label {",
            "  monitor =",
            "  text = $TIME",
            "  font_size = 72",
            `  color = ${ink(c.accent)}`,
            "  position = 0, 80",
            "  halign = center",
            "  valign = center",
            "}",
          ]),
        ],
      ];
    },
  },
  {
    id: "fcitx5",
    name: "Fcitx 5",
    category: "Desktop",
    format: "Fcitx 5 theme",
    docs: "https://fcitx-im.org/wiki/Fcitx_5_Theme",
    summary: "The words it suggests while you type, and its menu.",
    color: "#cca370",
    steps: ({ name, both }) => [
      `Copy ${both ? "both folders" : "the folder"} to \`~/.local/share/fcitx5/themes/\``,
      "Open **Fcitx 5 Configuration → Addons → Classic User Interface**",
      `Pick ${name} under **Theme**`,
    ],
    each: (ink, { id, name }) => [
      [
        `${id}/theme.conf`,
        note(name) +
          "\n" +
          Object.entries(fcitx(ink, plain(name)))
            .map(([part, all]) => `[${part}]\n` + pairs(all, (key, value) => `${key}=${value}`))
            .join("\n"),
      ],
      [`${id}/prev.svg`, arrow(ink.c.foreground, "M7 4 3 8l4 4")],
      [`${id}/next.svg`, arrow(ink.c.foreground, "M3 4l4 4-4 4")],
      [`${id}/radio.svg`, picture([16, 16], `<circle cx="8" cy="8" r="3" fill="${ink.c.accent}"/>`)],
    ],
  },
  {
    id: "cool-retro-term",
    name: "cool-retro-term",
    category: "Terminals",
    format: "cool-retro-term JSON",
    docs: "https://github.com/Swordfish90/cool-retro-term",
    summary: "An old screen that glows in your colors.",
    color: "#a0c080",
    limitation: "All text has one color, like on a real old screen.",
    steps: ({ file, name }) => [
      "In cool-retro-term, open **Edit → Settings**",
      `Under **General**, click **Import** and pick \`${file}.json\``,
      `Pick ${name} in the list and click **Load**`,
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.json`,
        data({
          name,
          backgroundColor: c.background,
          fontColor: c.foreground,
          frameColor: c.surface,
          chromaColor: 0,
          saturationColor: 0,
          contrast: 1,
          brightness: 0.5,
          flickering: 0.05,
          horizontalSync: 0.05,
          staticNoise: 0.05,
          glowingLine: 0.1,
          burnIn: 0.2,
          bloom: 0.25,
          jitter: 0.1,
          rgbShift: 0,
          screenCurvature: 0.2,
          ambientLight: 0.1,
          windowOpacity: 1,
          rasterization: 0,
          blinkingCursor: false,
        }),
      ],
    ],
  },
  {
    id: "urxvt",
    name: "rxvt-unicode",
    category: "Terminals",
    format: "X resources",
    docs: "https://man.archlinux.org/man/urxvt.1#RESOURCES",
    summary: "The terminal\u2019s text, background, cursor and 16 colors.",
    color: "#cc9057",
    steps: ({ file }) => [
      `Open \`${file}.Xresources\` and copy what\u2019s in it`,
      "Add it at the end of `~/.Xresources`, or make that file",
      ["Load it", "xrdb -merge ~/.Xresources"],
      "Open a new window",
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.Xresources`,
        `! ${said(name).replaceAll("\\", "").replaceAll("/*", "")}\n` +
          pairs(
            {
              background: c.background,
              foreground: c.foreground,
              cursorColor: c.accent,
              cursorColor2: c.background,
              highlightColor: c.selection,
              highlightTextColor: c.selectionForeground,
              borderColor: c.background,
              scrollColor: c.muted,
              troughColor: c.surface,
              ...Object.fromEntries(ansi(c).map((one, i) => [`color${i}`, one])),
            },
            (key, value) => `URxvt.${key}: ${value}`,
          ),
      ],
    ],
  },
  {
    id: "guake",
    name: "Guake",
    category: "Terminals",
    format: "dconf",
    docs: "https://guake.readthedocs.io/en/latest/user/features.html",
    summary: "The drop-down terminal\u2019s text, background and 16 colors.",
    color: "#ba93c6",
    steps: ({ file }) => [
      ["Run in the folder with the files", `dconf load /org/guake/style/font/ < ${file}.dconf`],
      "Guake shows it right away",
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.dconf`,
        lines([
          note(name),
          "[/]",
          "palette-name='Custom'",
          `palette='${[...ansi(c), c.foreground, c.background].join(":")}'`,
        ]),
      ],
    ],
  },
  {
    id: "skim",
    name: "skim",
    category: "Productivity",
    format: "Shell",
    docs: "https://github.com/skim-rs/skim#color-scheme",
    summary: "The list, the search line and matches.",
    color: "#739fc5",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/skim/\``,
      ...shell(`~/.config/skim/${file}.sh`, "Put it after a line that sets `SKIM_DEFAULT_OPTIONS`, if you have one"),
    ],
    each: ({ c }, { id, name }) => {
      const colors = {
        fg: c.foreground,
        bg: c.background,
        matched: c.accent,
        matched_bg: c.background,
        current: c.selectionForeground,
        current_bg: c.selection,
        current_match: c.accent,
        current_match_bg: c.selection,
        query: c.foreground,
        spinner: c.accent2,
        info: c.muted,
        prompt: c.accent,
        cursor: c.accent,
        selected: c.success,
        header: c.info,
        border: c.border,
      };
      const all = Object.entries(colors).map(([key, value]) => `${key}:${value}`);
      return [
        [`${id}.sh`, lines([note(name), `export SKIM_DEFAULT_OPTIONS="\${SKIM_DEFAULT_OPTIONS-} --color=${all.join(",")}"`])],
      ];
    },
  },
  {
    id: "nnn",
    name: "nnn",
    category: "Productivity",
    format: "Shell",
    docs: "https://github.com/jarun/nnn/wiki/Usage#configuration",
    summary: "Folders, files, links, and the four tabs.",
    color: "#a0c080",
    limitation: "nnn takes the nearest of 256 colors, and the background of your terminal.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/nnn/\``,
      ...shell(`~/.config/nnn/${file}.sh`),
    ],
    each: ({ c }, { id, name }) => {
      const hex = (all: string[]) => all.map((one) => of256(one).toString(16).padStart(2, "0")).join("");
      const kinds = [
        c.warning, // a disk
        c.warning, // a device
        c.accent, // a folder
        c.success, // a program
        c.foreground, // a file
        c.foreground, // one with two names
        c.info, // a link
        c.muted, // the details of a file
        c.error, // a link to nothing
        c.accent2, // a pipe
        c.accent2, // a socket
        c.error, // not known
      ];
      return [
        [
          `${id}.sh`,
          lines([
            note(name),
            `export NNN_COLORS='#${hex([c.accent, c.success, c.accent2, c.warning])}'`,
            `export NNN_FCOLORS='${hex(kinds)}'`,
          ]),
        ],
      ];
    },
  },
  {
    id: "man",
    name: "man",
    category: "Productivity",
    format: "Shell",
    docs: "https://wiki.archlinux.org/title/Color_output_in_console#man",
    summary: "Headings, options and what you search for in manuals.",
    color: "#cca370",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/man/\``,
      ...shell(`~/.config/man/${file}.sh`),
    ],
    each: ({ c }, { id, name }) => {
      const look = (key: string, codes: string) => `export LESS_TERMCAP_${key}=$'\\e[${codes}m'`;
      return [
        [
          `${id}.sh`,
          lines([
            note(name),
            look("mb", `1;38;2;${semi(c.accent2)}`),
            look("md", `1;38;2;${semi(c.accent)}`),
            look("me", "0"),
            look("us", `4;38;2;${semi(c.success)}`),
            look("ue", "0"),
            look("so", `38;2;${semi(c.selectionForeground)};48;2;${semi(c.selection)}`),
            look("se", "0"),
            "# Newer versions of man color things their own way without this.",
            "export GROFF_NO_SGR=1 MANROFFOPT=-c",
          ]),
        ],
      ];
    },
  },
  {
    id: "grep",
    name: "grep",
    category: "Productivity",
    format: "Shell",
    docs: "https://www.gnu.org/software/grep/manual/grep.html#Environment-Variables",
    summary: "What it found, and the names and numbers beside it.",
    color: "#ce9774",
    limitation: "Needs GNU grep. macOS has another one.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/grep/\``,
      ...shell(`~/.config/grep/${file}.sh`, "If nothing has color, add `alias grep='grep --color=auto'` too"),
    ],
    each: ({ c }, { id, name }) => {
      const fg = (color: string) => `38;2;${semi(color)}`;
      const colors = { mt: `1;${fg(c.accent)}`, fn: fg(c.accent2), ln: fg(c.success), bn: fg(c.success), se: fg(c.muted) };
      const all = Object.entries(colors).map(([key, value]) => `${key}=${value}`);
      return [[`${id}.sh`, lines([note(name), `export GREP_COLORS='${all.join(":")}'`])]];
    },
  },
];
