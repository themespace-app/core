import type { Ink } from "./app-files.js";
import {
  ansi,
  filename,
  lines,
  of256,
  pairs,
  quoted,
  said,
  type App,
} from "./app-kit.js";
import { rgb } from "./theme.js";

const bare = (color: string) => color.slice(1);
/** `#` before the theme's name is a note in all of these files. */
const note = (name: string) => `# ${said(name)}`;

/** `38;2;…`, as terminals take it. */
const paint = (fg = "", bg = "", how = "") =>
  [how, fg && `38;2;${rgb(fg).join(";")}`, bg && `48;2;${rgb(bg).join(";")}`]
    .filter(Boolean)
    .join(";");

const qt = ({ c, mix }: Ink) => {
  const roles = (text: string) => [
    text, // window text
    c.elevated, // button
    mix(c.elevated, c.foreground, 0.2), // light
    mix(c.elevated, c.foreground, 0.1), // midlight
    mix(c.border, c.background, 0.5), // dark
    c.border, // mid
    text,
    c.error, // bright text
    text, // button text
    c.background, // base
    c.surface, // window
    mix(c.background, "#000000", 0.5), // shadow
    c.accentFill, // highlight
    text === c.muted ? c.muted : c.accentForeground,
    c.info, // link
    c.accent2, // visited link
    mix(c.background, c.foreground, 0.04), // every other row
    c.foreground, // no role
    c.elevated, // tooltip
    c.foreground, // tooltip text
    c.muted, // placeholder
  ];
  const row = (text: string) => roles(text).map((one) => `#ff${bare(one)}`).join(", ");
  return {
    active_colors: row(c.foreground),
    disabled_colors: row(c.muted),
    inactive_colors: row(c.foreground),
  };
};

const qutebrowser = ({ c, mix }: Ink) => {
  const row = mix(c.background, c.foreground, 0.04);
  const all: Record<string, string> = {
    "completion.fg": c.foreground,
    "completion.odd.bg": c.background,
    "completion.even.bg": row,
    "completion.match.fg": c.accent,
    "completion.category.fg": c.accent,
    "completion.category.bg": c.surface,
    "completion.category.border.top": c.surface,
    "completion.category.border.bottom": c.border,
    "completion.item.selected.fg": c.selectionForeground,
    "completion.item.selected.bg": c.selection,
    "completion.item.selected.border.top": c.selection,
    "completion.item.selected.border.bottom": c.selection,
    "completion.item.selected.match.fg": c.selectionForeground,
    "completion.scrollbar.fg": c.muted,
    "completion.scrollbar.bg": c.background,
    "contextmenu.menu.fg": c.foreground,
    "contextmenu.menu.bg": c.elevated,
    "contextmenu.selected.fg": c.selectionForeground,
    "contextmenu.selected.bg": c.selection,
    "contextmenu.disabled.fg": c.muted,
    "contextmenu.disabled.bg": c.elevated,
    "downloads.bar.bg": c.background,
    "downloads.start.fg": c.background,
    "downloads.start.bg": c.info,
    "downloads.stop.fg": c.background,
    "downloads.stop.bg": c.success,
    "downloads.error.fg": c.background,
    "downloads.error.bg": c.error,
    "hints.fg": c.accentForeground,
    "hints.bg": c.accentFill,
    "hints.match.fg": mix(c.accentForeground, c.accentFill, 0.4),
    "keyhint.fg": c.foreground,
    "keyhint.bg": c.elevated,
    "keyhint.suffix.fg": c.accent,
    "messages.error.fg": c.error,
    "messages.error.bg": c.elevated,
    "messages.error.border": c.error,
    "messages.warning.fg": c.warning,
    "messages.warning.bg": c.elevated,
    "messages.warning.border": c.warning,
    "messages.info.fg": c.foreground,
    "messages.info.bg": c.elevated,
    "messages.info.border": c.border,
    "prompts.fg": c.foreground,
    "prompts.bg": c.elevated,
    "prompts.selected.fg": c.selectionForeground,
    "prompts.selected.bg": c.selection,
    "statusbar.normal.fg": c.foreground,
    "statusbar.normal.bg": c.surface,
    "statusbar.insert.fg": c.accentForeground,
    "statusbar.insert.bg": c.accentFill,
    "statusbar.passthrough.fg": c.background,
    "statusbar.passthrough.bg": c.info,
    "statusbar.private.fg": c.foreground,
    "statusbar.private.bg": c.elevated,
    "statusbar.command.fg": c.foreground,
    "statusbar.command.bg": c.surface,
    "statusbar.command.private.fg": c.foreground,
    "statusbar.command.private.bg": c.elevated,
    "statusbar.caret.fg": c.background,
    "statusbar.caret.bg": c.accent2,
    "statusbar.caret.selection.fg": c.background,
    "statusbar.caret.selection.bg": c.accent2,
    "statusbar.progress.bg": c.accentFill,
    "statusbar.url.fg": c.foreground,
    "statusbar.url.hover.fg": c.info,
    "statusbar.url.success.http.fg": c.warning,
    "statusbar.url.success.https.fg": c.success,
    "statusbar.url.warn.fg": c.warning,
    "statusbar.url.error.fg": c.error,
    "tabs.bar.bg": c.surface,
    "tabs.indicator.start": c.info,
    "tabs.indicator.stop": c.success,
    "tabs.indicator.error": c.error,
    "tooltip.fg": c.foreground,
    "tooltip.bg": c.elevated,
  };
  for (const kind of ["", "pinned."])
    for (const side of ["odd", "even"]) {
      all[`tabs.${kind}${side}.fg`] = c.muted;
      all[`tabs.${kind}${side}.bg`] = c.surface;
      all[`tabs.${kind}selected.${side}.fg`] = c.foreground;
      all[`tabs.${kind}selected.${side}.bg`] = c.background;
    }
  return all;
};

const aerc = ({ c }: Ink) => ({
  "*.default": "true",
  "*.normal": "true",
  "default.fg": c.foreground,
  "default.bg": c.background,
  "error.fg": c.error,
  "warning.fg": c.warning,
  "success.fg": c.success,
  "title.fg": c.accentForeground,
  "title.bg": c.accentFill,
  "title.bold": "true",
  "header.fg": c.accent,
  "header.bold": "true",
  "*error.bold": "true",
  "statusline_*.bg": c.surface,
  "statusline_default.fg": c.foreground,
  "statusline_error.fg": c.error,
  "statusline_success.fg": c.success,
  "msglist_read.fg": c.muted,
  "msglist_unread.fg": c.foreground,
  "msglist_unread.bold": "true",
  "msglist_flagged.fg": c.warning,
  "msglist_deleted.fg": c.error,
  "msglist_marked.fg": c.accent,
  "msglist_result.fg": c.info,
  "msglist_answered.fg": c.success,
  "msglist_gutter.bg": c.surface,
  "msglist_pill.bg": c.muted,
  "msglist_*.selected.fg": c.selectionForeground,
  "msglist_*.selected.bg": c.selection,
  "dirlist_unread.fg": c.accent,
  "dirlist_unread.bold": "true",
  "dirlist_recent.fg": c.success,
  "dirlist_*.selected.fg": c.selectionForeground,
  "dirlist_*.selected.bg": c.selection,
  "part_*.fg": c.muted,
  "part_*.selected.fg": c.selectionForeground,
  "part_*.selected.bg": c.selection,
  "completion_*.bg": c.elevated,
  "completion_default.fg": c.foreground,
  "completion_description.fg": c.muted,
  "completion_pill.bg": c.muted,
  "completion_*.selected.fg": c.selectionForeground,
  "completion_*.selected.bg": c.selection,
  "tab.fg": c.muted,
  "tab.bg": c.surface,
  "tab.selected.fg": c.foreground,
  "tab.selected.bg": c.background,
  "tab.selected.bold": "true",
  "stack.fg": c.foreground,
  "spinner.fg": c.accent,
  "border.fg": c.border,
  "border.bg": c.background,
  "selector_focused.fg": c.selectionForeground,
  "selector_focused.bg": c.selection,
  "selector_chooser.bold": "true",
});

const kakoune = ({ c, mix }: Ink) => {
  const on = (fg: string, bg = "", how = "") =>
    (fg ? `rgb:${bare(fg)}` : "default") +
    (bg && `,rgb:${bare(bg)}`) +
    (how && `+${how}`);
  const second = mix(c.background, c.selection, 0.6);
  return {
    value: on(c.syntaxNumber),
    type: on(c.syntaxType),
    variable: on(c.foreground),
    module: on(c.accent2),
    function: on(c.syntaxFunction),
    string: on(c.syntaxString),
    keyword: on(c.syntaxKeyword),
    operator: on(c.accent),
    attribute: on(c.accent2),
    comment: on(c.syntaxComment),
    documentation: "comment",
    meta: on(c.accent3),
    builtin: on(c.syntaxFunction),
    title: on(c.accent, "", "b"),
    header: on(c.accent2),
    mono: on(c.syntaxString),
    block: on(c.syntaxString),
    link: on(c.info, "", "u"),
    bullet: on(c.accent),
    list: on(c.foreground),
    Default: on(c.foreground, c.background),
    PrimarySelection: on(c.selectionForeground, c.selection, "fg"),
    SecondarySelection: on(c.foreground, second, "fg"),
    PrimaryCursor: on(c.accentForeground, c.accentFill, "fg"),
    SecondaryCursor: on(c.background, c.muted, "fg"),
    PrimaryCursorEol: on(c.background, c.accent2, "fg"),
    SecondaryCursorEol: on(c.background, c.muted, "fg"),
    LineNumbers: on(c.muted),
    LineNumberCursor: on(c.foreground, "", "b"),
    LineNumbersWrapped: on(c.border),
    MenuForeground: on(c.selectionForeground, c.selection),
    MenuBackground: on(c.foreground, c.elevated),
    MenuInfo: on(c.muted),
    Information: on(c.foreground, c.elevated),
    InlineInformation: on(c.muted),
    Error: on(c.background, c.error),
    DiagnosticError: on(c.error),
    DiagnosticWarning: on(c.warning),
    StatusLine: on(c.foreground, c.surface),
    StatusLineMode: on(c.warning),
    StatusLineInfo: on(c.accent),
    StatusLineValue: on(c.success),
    StatusCursor: on(c.accentForeground, c.accentFill),
    Prompt: on(c.accent),
    MatchingChar: on(c.accent, c.selection, "b"),
    Whitespace: on(c.border, "", "f"),
    WrapMarker: on(c.muted),
    BufferPadding: on(c.border),
  };
};

/** ranger's own look, with each of its colors swapped for the theme's. */
const ranger = ({ c }: Ink, name: string) =>
  lines([
    note(name),
    "from __future__ import absolute_import, division, print_function",
    "",
    "from ranger.colorschemes.default import Default",
    "",
    "# What ranger calls black, red, green and so on, as the nearest of 256 colors",
    `NORMAL = [${ansi(c).slice(0, 8).map(of256).join(", ")}]`,
    `BRIGHT = [${ansi(c).slice(8).map(of256).join(", ")}]`,
    `TEXT, BACK = ${of256(c.foreground)}, ${of256(c.background)}`,
    "",
    "",
    "def swap(color, other):",
    "    if color < 0:",
    "        return other",
    "    return (NORMAL + BRIGHT)[color] if color < 16 else color",
    "",
    "",
    "class Scheme(Default):",
    "    def use(self, context):",
    "        fg, bg, attr = Default.use(self, context)",
    "        return swap(fg, TEXT), swap(bg, BACK), attr",
  ]);

const taskwarrior = ({ c }: Ink) => {
  const on = (fg = "", bg = "", how = "") =>
    [how, fg && `color${of256(fg)}`, bg && `on color${of256(bg)}`]
      .filter(Boolean)
      .join(" ");
  return {
    "color.label": "",
    "color.label.sort": "",
    "color.alternate": on("", c.surface),
    "color.header": on(c.accent),
    "color.footnote": on(c.muted),
    "color.warning": on(c.warning, "", "bold"),
    "color.error": on(c.background, c.error),
    "color.debug": on(c.muted),
    "color.completed": on(c.muted),
    "color.deleted": on(c.muted),
    "color.active": on(c.accentForeground, c.accentFill),
    "color.recurring": on(c.accent2),
    "color.scheduled": on(c.info),
    "color.until": "",
    "color.blocked": on(c.muted),
    "color.blocking": on(c.accent3),
    "color.project.none": "",
    "color.uda.priority.H": on(c.error),
    "color.uda.priority.M": on(c.warning),
    "color.uda.priority.L": on(c.muted),
    "color.tag.next": on(c.accent, "", "bold"),
    "color.tag.none": "",
    "color.tagged": "",
    "color.due": on(c.warning),
    "color.due.today": on(c.error),
    "color.overdue": on(c.error, "", "bold"),
    "color.burndown.done": on(c.background, c.success),
    "color.burndown.pending": on(c.background, c.error),
    "color.burndown.started": on(c.background, c.warning),
    "color.history.add": on(c.background, c.error),
    "color.history.delete": on(c.background, c.warning),
    "color.history.done": on(c.background, c.success),
    "color.summary.background": on(c.foreground, c.elevated),
    "color.summary.bar": on(c.accentForeground, c.accentFill),
    "color.calendar.due": on(c.background, c.warning),
    "color.calendar.due.today": on(c.background, c.error),
    "color.calendar.holiday": on(c.background, c.accent2),
    "color.calendar.overdue": on(c.background, c.error),
    "color.calendar.scheduled": on(c.background, c.info),
    "color.calendar.today": on(c.accentForeground, c.accentFill),
    "color.calendar.weekend": on("", c.surface),
    "color.calendar.weeknumber": on(c.muted),
    "color.sync.added": on(c.success),
    "color.sync.changed": on(c.warning),
    "color.sync.rejected": on(c.error),
    "color.undo.after": on(c.success),
    "color.undo.before": on(c.error),
  };
};

const glow = ({ c }: Ink) => {
  const color = (one: string) => ({ color: one });
  return {
    document: {
      block_prefix: "\n",
      block_suffix: "\n",
      color: c.foreground,
      margin: 2,
    },
    block_quote: { indent: 1, indent_token: "│ ", color: c.muted },
    paragraph: {},
    list: { level_indent: 2 },
    heading: { block_suffix: "\n", color: c.accent, bold: true },
    h1: {
      prefix: " ",
      suffix: " ",
      color: c.accentForeground,
      background_color: c.accentFill,
      bold: true,
    },
    h2: { prefix: "## " },
    h3: { prefix: "### " },
    h4: { prefix: "#### " },
    h5: { prefix: "##### " },
    h6: { prefix: "###### ", color: c.muted, bold: false },
    text: {},
    strikethrough: { crossed_out: true },
    emph: { italic: true },
    strong: { bold: true },
    hr: { color: c.border, format: "\n--------\n" },
    item: { block_prefix: "• " },
    enumeration: { block_prefix: ". " },
    task: { ticked: "[✓] ", unticked: "[ ] " },
    link: { color: c.info, underline: true },
    link_text: { color: c.accent2, bold: true },
    image: { color: c.info, underline: true },
    image_text: { color: c.muted, format: "Image: {{.text}} →" },
    code: {
      prefix: " ",
      suffix: " ",
      color: c.syntaxString,
      background_color: c.surface,
    },
    code_block: {
      color: c.foreground,
      margin: 2,
      chroma: {
        text: color(c.foreground),
        error: color(c.error),
        comment: color(c.syntaxComment),
        comment_preproc: color(c.accent3),
        keyword: color(c.syntaxKeyword),
        keyword_reserved: color(c.syntaxKeyword),
        keyword_namespace: color(c.syntaxKeyword),
        keyword_type: color(c.syntaxType),
        operator: color(c.accent),
        punctuation: color(c.muted),
        name: color(c.foreground),
        name_builtin: color(c.syntaxFunction),
        name_tag: color(c.syntaxKeyword),
        name_attribute: color(c.accent2),
        name_class: color(c.syntaxType),
        name_constant: color(c.syntaxNumber),
        name_decorator: color(c.accent2),
        name_function: color(c.syntaxFunction),
        literal_number: color(c.syntaxNumber),
        literal_string: color(c.syntaxString),
        literal_string_escape: color(c.info),
        generic_deleted: color(c.error),
        generic_emph: { italic: true },
        generic_inserted: color(c.success),
        generic_strong: { bold: true },
        generic_subheading: color(c.muted),
        background: { background_color: c.surface },
      },
    },
    table: {},
    definition_list: {},
    definition_term: {},
    definition_description: { block_prefix: "\n→ " },
    html_block: {},
    html_span: {},
  };
};

const cmus = ({ c }: Ink) => ({
  cmdline_bg: c.background,
  cmdline_fg: c.foreground,
  error: c.error,
  info: c.warning,
  separator: c.border,
  statusline_bg: c.surface,
  statusline_fg: c.foreground,
  statusline_progress_bg: c.accentFill,
  statusline_progress_fg: c.accentForeground,
  titleline_bg: c.elevated,
  titleline_fg: c.accent,
  win_bg: c.background,
  win_fg: c.foreground,
  win_cur: c.accent,
  win_dir: c.info,
  win_cur_sel_bg: c.selection,
  win_cur_sel_fg: c.accent,
  win_sel_bg: c.selection,
  win_sel_fg: c.selectionForeground,
  win_inactive_cur_sel_bg: c.elevated,
  win_inactive_cur_sel_fg: c.accent,
  win_inactive_sel_bg: c.elevated,
  win_inactive_sel_fg: c.foreground,
  win_title_bg: c.surface,
  win_title_fg: c.accent,
  trackwin_album_bg: c.background,
  trackwin_album_fg: c.accent2,
});

const tig = ({ c }: Ink) => {
  const on = (fg: string, bg = "default", how = "") =>
    [fg, bg].map((one) => (one === "default" ? one : `color${of256(one)}`)).join(" ") +
    (how && ` ${how}`);
  const yellow = [
    "diff --",
    "--- ",
    "+++ ",
    "old mode ",
    "new mode ",
    "new file mode ",
    "deleted file mode ",
    "copy from ",
    "copy to ",
    "rename from ",
    "rename to ",
    "similarity ",
    "dissimilarity ",
    "Date: ",
    "AuthorDate: ",
    "CommitDate: ",
  ];
  return {
    default: on(c.foreground, c.background),
    cursor: on(c.selectionForeground, c.selection, "bold"),
    "cursor-blur": on(c.foreground, c.elevated),
    status: on(c.success),
    "title-focus": on(c.accentForeground, c.accentFill, "bold"),
    "title-blur": on(c.foreground, c.elevated),
    delimiter: on(c.border),
    header: on(c.accent, "default", "bold"),
    section: on(c.accent2),
    "line-number": on(c.muted),
    date: on(c.info),
    author: on(c.accent2),
    mode: on(c.muted),
    id: on(c.accent3),
    overflow: on(c.error),
    directory: on(c.info),
    file: on(c.foreground),
    "file-size": on(c.muted),
    "grep.file": on(c.info),
    "main-commit": on(c.foreground),
    "main-annotated": on(c.foreground, "default", "bold"),
    "main-head": on(c.accent, "default", "bold"),
    "main-ref": on(c.accent2),
    "main-tag": on(c.warning, "default", "bold"),
    "main-local-tag": on(c.warning),
    "main-remote": on(c.success),
    "main-tracked": on(c.success, "default", "bold"),
    "main-replace": on(c.info),
    "diff-stat": on(c.info),
    "diff-add-highlight": on(c.background, c.success),
    "diff-del-highlight": on(c.background, c.error),
    "palette-0": on(c.accent),
    ...Object.fromEntries(
      [c.ansi2, c.ansi3, c.ansi5, c.ansi6, c.ansi1, c.ansi4].map((one, i) => [
        `palette-${i + 1}`,
        on(one),
      ]),
    ),
    '"@@"': on(c.accent2),
    '"+"': on(c.success),
    '" +"': on(c.success),
    '"-"': on(c.error),
    '" -"': on(c.error),
    '"index "': on(c.muted),
    '"commit "': on(c.accent, "default", "bold"),
    '"parent "': on(c.info),
    '"tree "': on(c.info),
    '"author "': on(c.accent2),
    '"Author: "': on(c.accent2),
    '"Commit: "': on(c.accent3),
    '"Merge: "': on(c.info),
    '"Refs: "': on(c.accent3),
    ...Object.fromEntries(yellow.map((one) => [`"${one}"`, on(c.warning)])),
  };
};

const presenterm = ({ c }: Ink, name: string, mode: string) => {
  const on = (fg: string, bg = "") =>
    `{ foreground: "${bare(fg)}"${bg && `, background: "${bare(bg)}"`} }`;
  const centered = (color: string, more = "") => `{ alignment: center, colors: ${on(color)}${more} }`;
  return lines([
    "---",
    note(name),
    "default:",
    "  margin: { percent: 8 }",
    `  colors: ${on(c.foreground, c.background)}`,
    "slide_title:",
    "  alignment: center",
    "  padding_bottom: 1",
    "  padding_top: 1",
    `  colors: ${on(c.accent)}`,
    "  bold: true",
    "  font_size: 2",
    "code:",
    "  alignment: center",
    "  minimum_size: 50",
    "  minimum_margin: { percent: 8 }",
    `  theme_name: ${mode === "dark" ? "base16-eighties.dark" : "GitHub"}`,
    "  padding: { horizontal: 2, vertical: 1 }",
    "execution_output:",
    `  colors: ${on(c.foreground, c.surface)}`,
    "  status:",
    `    running: { foreground: "${bare(c.info)}" }`,
    `    success: { foreground: "${bare(c.success)}" }`,
    `    failure: { foreground: "${bare(c.error)}" }`,
    `    not_started: { foreground: "${bare(c.warning)}" }`,
    "  padding: { horizontal: 2, vertical: 1 }",
    "inline_code:",
    `  colors: ${on(c.syntaxString, c.surface)}`,
    "intro_slide:",
    `  title: ${centered(c.accent, ", font_size: 2")}`,
    `  subtitle: ${centered(c.accent2)}`,
    `  event: ${centered(c.info)}`,
    `  location: ${centered(c.accent2)}`,
    `  date: ${centered(c.muted)}`,
    `  author: ${centered(c.foreground, ", positioning: page_bottom")}`,
    "  footer: false",
    "headings:",
    `  h1: { prefix: "██", colors: ${on(c.accent)} }`,
    `  h2: { prefix: "▓▓▓", colors: ${on(c.accent2)} }`,
    `  h3: { prefix: "▒▒▒▒", colors: ${on(c.accent3)} }`,
    `  h4: { prefix: "░░░░░", colors: ${on(c.info)} }`,
    `  h5: { prefix: "░░░░░░", colors: ${on(c.muted)} }`,
    `  h6: { prefix: "░░░░░░░", colors: ${on(c.muted)} }`,
    "block_quote:",
    '  prefix: "▍ "',
    "  colors:",
    `    foreground: "${bare(c.foreground)}"`,
    `    background: "${bare(c.surface)}"`,
    `    prefix: "${bare(c.accent)}"`,
    "alert:",
    '  prefix: "▍ "',
    `  base_colors: ${on(c.foreground, c.surface)}`,
    "  styles:",
    `    note: { color: "${bare(c.info)}" }`,
    `    tip: { color: "${bare(c.success)}" }`,
    `    important: { color: "${bare(c.accent2)}" }`,
    `    warning: { color: "${bare(c.warning)}" }`,
    `    caution: { color: "${bare(c.error)}" }`,
    "typst:",
    `  colors: ${on(c.foreground, c.surface)}`,
    "footer:",
    "  style: template",
    '  right: "{current_slide} / {total_slides}"',
    "modals:",
    `  selection_colors: ${on(c.accent)}`,
    "mermaid:",
    "  background: transparent",
    `  theme: ${mode === "dark" ? "dark" : "default"}`,
  ]);
};

/** Apps for Linux and the terminal. */
export const linuxApps: App[] = [
  {
    id: "mpv",
    name: "mpv",
    category: "Desktop",
    format: "mpv config",
    docs: "https://mpv.io/manual/stable/#options-osd-color",
    summary: "Messages, the menus, and the controls under a video.",
    color: "#ba93c6",
    limitation: "Subtitles keep their own colors.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/mpv/\``,
      ["Add to `~/.config/mpv/mpv.conf`", `include="~~/${file}.conf"`],
      "On Windows they\u2019re in `%AppData%\\mpv\\`",
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.conf`,
        lines([
          note(name),
          ...Object.entries({
            "background-color": c.background,
            "osd-color": c.foreground,
            "osd-outline-color": c.background,
            "osd-selected-color": c.accent,
            "osd-selected-outline-color": c.background,
          }).map(([key, value]) => `${key}=${quoted(value)}`),
          ...Object.entries({
            background_color: c.background,
            timecode_color: c.foreground,
            title_color: c.foreground,
            time_pos_color: c.foreground,
            time_pos_outline_color: c.background,
            buttons_color: c.accent,
            top_buttons_color: c.foreground,
            small_buttonsL_color: c.foreground,
            small_buttonsR_color: c.foreground,
            held_element_color: c.muted,
          }).map(([key, value]) => `script-opts-append=${quoted(`osc-${key}=${value}`)}`),
        ]),
      ],
    ],
  },
  {
    id: "qt6ct",
    name: "Qt apps (qt5ct and qt6ct)",
    category: "Desktop",
    format: "qt5ct and qt6ct colors",
    docs: "https://github.com/trialuser02/qt6ct",
    summary: "Windows, buttons and lists in every Qt app.",
    color: "#a0c080",
    steps: ({ name, files }) => [
      `Copy ${files} to \`~/.config/qt6ct/colors/\``,
      "For Qt 5 apps, copy them to `~/.config/qt5ct/colors/` too",
      `In Qt6 Settings, open **Appearance** and pick ${name}`,
      "Open the apps again",
    ],
    each: (ink, { name }) => [
      [`${filename(name)}.conf`, "[ColorScheme]\n" + pairs(qt(ink), (key, value) => `${key}=${value}`)],
    ],
  },
  {
    id: "wofi",
    name: "Wofi",
    category: "Desktop",
    format: "CSS",
    docs: "https://man.archlinux.org/man/wofi.7",
    summary: "The launcher: its list and the search line.",
    color: "#ce9774",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/wofi/\``,
      ["Add to `~/.config/wofi/config`", `stylesheet=${file}.css`],
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.css`,
        lines([
          `/* ${said(name).replaceAll("*/", "")} */`,
          `window { background-color: ${c.background}; color: ${c.foreground}; border: 1px solid ${c.accent}; }`,
          "#outer-box { padding: 8px; }",
          `#input { background-color: ${c.input}; background-image: none; color: ${c.foreground}; border: 1px solid ${c.border}; box-shadow: none; margin-bottom: 8px; }`,
          `#input:focus { border-color: ${c.accent}; }`,
          "#entry { padding: 6px; outline: none; }",
          `#entry:selected { background-color: ${c.selection}; }`,
          `#text { color: ${c.foreground}; }`,
          `#text:selected { color: ${c.selectionForeground}; }`,
        ]),
      ],
    ],
  },
  {
    id: "polybar",
    name: "Polybar",
    category: "Desktop",
    format: "INI",
    docs: "https://github.com/polybar/polybar/wiki/Configuration",
    summary: "The colors a bar is made from.",
    color: "#739fc5",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/polybar/\``,
      [
        "Add at the top of `~/.config/polybar/config.ini`",
        `include-file = ~/.config/polybar/${file}.ini`,
      ],
      "If that file has a `[colors]` part of its own, take it out",
      ["Load the bar again", "polybar-msg cmd restart"],
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.ini`,
        `; ${said(name)}\n[colors]\n` +
          pairs(
            {
              background: c.background,
              "background-alt": c.elevated,
              foreground: c.foreground,
              primary: c.accent,
              secondary: c.accent2,
              alert: c.error,
              disabled: c.muted,
              border: c.border,
              success: c.success,
              warning: c.warning,
              info: c.info,
            },
            (key, value) => `${key} = ${value}`,
          ),
      ],
    ],
  },
  {
    id: "bspwm",
    name: "bspwm",
    category: "Desktop",
    format: "Shell script",
    docs: "https://github.com/baskerville/bspwm",
    summary: "The borders around windows.",
    color: "#cc9057",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/bspwm/\``,
      ["Add at the end of `~/.config/bspwm/bspwmrc`", `. ~/.config/bspwm/${file}.sh`],
      ["Load it again", "bspc wm -r"],
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.sh`,
        note(name) +
          "\n" +
          pairs(
            {
              focused: c.accentFill,
              active: c.muted,
              normal: c.border,
            },
            (key, value) => `bspc config ${key}_border_color "${value}"`,
          ) +
          `bspc config presel_feedback_color "${c.accent2}"\n`,
      ],
    ],
  },
  {
    id: "swaylock",
    name: "swaylock",
    category: "Desktop",
    format: "swaylock config",
    docs: "https://github.com/swaywm/swaylock/blob/master/swaylock.1.scd",
    summary: "The lock screen and its ring.",
    color: "#cca370",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/swaylock/\``,
      "Put its name in the command that locks your screen",
      ["Like this", `swaylock --config ~/.config/swaylock/${file}`],
    ],
    each: ({ c }, { id, name }) => {
      const states = (part: string, all: Record<string, string>) =>
        Object.fromEntries(
          Object.entries(all).map(([key, value]) => [
            key ? `${part}-${key}-color` : `${part}-color`,
            value,
          ]),
        );
      const same = (one: string) => ({
        "": one,
        clear: one,
        "caps-lock": one,
        ver: one,
        wrong: one,
      });
      return [
        [
          id,
          note(name) +
            "\n" +
            pairs(
              {
                color: c.background,
                "bs-hl-color": c.error,
                "caps-lock-bs-hl-color": c.error,
                "key-hl-color": c.accent,
                "caps-lock-key-hl-color": c.accent,
                "separator-color": c.background,
                "layout-bg-color": c.surface,
                "layout-border-color": c.border,
                "layout-text-color": c.foreground,
                ...states("inside", same(c.surface)),
                ...states("line", same(c.background)),
                ...states("ring", {
                  "": c.border,
                  clear: c.info,
                  "caps-lock": c.warning,
                  ver: c.accent,
                  wrong: c.error,
                }),
                ...states("text", {
                  "": c.foreground,
                  clear: c.info,
                  "caps-lock": c.warning,
                  ver: c.accent,
                  wrong: c.error,
                }),
              },
              (key, value) => `${key}=${bare(value)}`,
            ),
        ],
      ];
    },
  },
  {
    id: "qutebrowser",
    name: "qutebrowser",
    category: "Browsers",
    format: "Python",
    docs: "https://qutebrowser.org/doc/help/configuring.html",
    summary: "Tabs, the status bar, completion, hints and messages.",
    color: "#739fc5",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/qutebrowser/\``,
      ["Add to `~/.config/qutebrowser/config.py`", `config.source("${file}.py")`],
      ["If that file is new, add this to it too", "config.load_autoconfig()"],
      "On macOS they\u2019re in `~/.qutebrowser/`, on Windows `%AppData%\\qutebrowser\\config\\`",
      "In qutebrowser, type `:config-source`",
    ],
    each: (ink, { id, name, mode }) => [
      [
        `${id}.py`,
        note(name) +
          "\n" +
          pairs(qutebrowser(ink), (key, value) => `c.colors.${key} = "${value}"`) +
          lines([
            `c.hints.border = "1px solid ${ink.c.border}"`,
            `c.colors.webpage.preferred_color_scheme = "${mode}"`,
          ]),
      ],
    ],
  },
  {
    id: "kakoune",
    name: "Kakoune",
    category: "Editors",
    format: "Kakoune script",
    docs: "https://github.com/mawww/kakoune/blob/master/doc/pages/faces.asciidoc",
    summary: "Code, selections, menus and the status line.",
    color: "#ba93c6",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/kak/colors/\``,
      ["Add to `~/.config/kak/kakrc`", `colorscheme ${file}`],
      "Open Kakoune again",
    ],
    each: (ink, { id, name }) => [
      [
        `${id}.kak`,
        note(name) + "\n" + pairs(kakoune(ink), (key, value) => `face global ${key} ${value}`),
      ],
    ],
  },
  {
    id: "ranger",
    name: "ranger",
    category: "Productivity",
    format: "Python",
    docs: "https://github.com/ranger/ranger/wiki/Customizing-the-Colorscheme",
    summary: "Folders, files, links and the bars around them.",
    color: "#a0c080",
    limitation: "Uses the nearest of 256 colors, which every terminal has.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/ranger/colorschemes/\``,
      [
        "Add to `~/.config/ranger/rc.conf`",
        `set colorscheme ${file.replaceAll("-", "_")}`,
      ],
      "Open ranger again",
    ],
    each: (ink, { id, name }) => [[`${id.replaceAll("-", "_")}.py`, ranger(ink, name)]],
  },
  {
    id: "dircolors",
    name: "ls (dircolors)",
    category: "Productivity",
    format: "dircolors",
    docs: "https://man.archlinux.org/man/dir_colors.5",
    summary: "Folders, links and kinds of files in `ls`.",
    color: "#cca370",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/dircolors/\``,
      [
        "Add to your shell\u2019s settings, like `~/.bashrc`",
        `eval "$(dircolors -b ~/.config/dircolors/${file})"`,
      ],
      "Open a new terminal",
    ],
    each: ({ c }, { id, name }) => {
      const kinds: [string, string[]][] = [
        [c.error, ["tar", "tgz", "gz", "bz2", "xz", "zst", "zip", "7z", "rar", "deb", "rpm", "jar"]],
        [c.accent3, ["jpg", "jpeg", "png", "gif", "webp", "svg", "avif", "bmp", "tiff", "ico"]],
        [c.accent2, ["mp4", "mkv", "webm", "mov", "avi", "mp3", "flac", "ogg", "opus", "wav", "m4a"]],
        [c.warning, ["pdf", "epub", "doc", "docx", "odt", "xls", "xlsx", "ods", "ppt", "pptx", "odp"]],
        [c.muted, ["bak", "old", "orig", "swp", "tmp", "log"]],
      ];
      return [
        [
          id,
          lines([
            note(name),
            "COLOR tty",
            "TERM *",
            "RESET 0",
            `DIR ${paint(c.info, "", "01")}`,
            `LINK ${paint(c.accent2)}`,
            `ORPHAN ${paint(c.error, "", "04")}`,
            `MISSING ${paint(c.error)}`,
            `FIFO ${paint(c.warning)}`,
            `SOCK ${paint(c.accent3)}`,
            `DOOR ${paint(c.accent3)}`,
            `BLK ${paint(c.warning, "", "01")}`,
            `CHR ${paint(c.warning, "", "01")}`,
            `SETUID ${paint(c.background, c.error)}`,
            `SETGID ${paint(c.background, c.warning)}`,
            `STICKY_OTHER_WRITABLE ${paint(c.background, c.success)}`,
            `OTHER_WRITABLE ${paint(c.info, c.elevated)}`,
            `STICKY ${paint(c.background, c.info)}`,
            `EXEC ${paint(c.success)}`,
            ...kinds.flatMap(([color, all]) => all.map((one) => `.${one} ${paint(color)}`)),
          ]),
        ],
      ];
    },
  },
  {
    id: "television",
    name: "television",
    category: "Productivity",
    format: "TOML",
    docs: "https://github.com/alexpasmantier/television/tree/main/themes",
    summary: "The search line, results, matches and the preview.",
    color: "#ce9774",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/television/themes/\``,
      ["Under `[ui]` in `~/.config/television/config.toml`, set", `theme = "${file}"`],
      "Open television again",
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.toml`,
        note(name) +
          "\n" +
          pairs(
            {
              background: c.background,
              border_fg: c.border,
              text_fg: c.foreground,
              dimmed_text_fg: c.muted,
              input_text_fg: c.accent,
              result_count_fg: c.muted,
              result_name_fg: c.info,
              result_line_number_fg: c.warning,
              result_value_fg: c.foreground,
              selection_fg: c.success,
              selection_bg: c.selection,
              match_fg: c.accent,
              preview_title_fg: c.accent2,
              channel_mode_fg: c.accentForeground,
              channel_mode_bg: c.accentFill,
              remote_control_mode_fg: c.background,
              remote_control_mode_bg: c.success,
              action_picker_mode_fg: c.background,
              action_picker_mode_bg: c.accent2,
            },
            (key, value) => `${key} = "${value}"`,
          ),
      ],
    ],
  },
  {
    id: "tig",
    name: "tig",
    category: "Productivity",
    format: "tigrc",
    docs: "https://jonas.github.io/tig/doc/tigrc.5.html#_color_command",
    summary: "Commits, branches, diffs and the bars between them.",
    color: "#ba93c6",
    limitation: "Uses the nearest of 256 colors, which every terminal has.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/tig/\``,
      ["Add to `~/.tigrc`", `source ~/.config/tig/${file}.tigrc`],
      "Open tig again",
    ],
    each: (ink, { id, name }) => [
      [`${id}.tigrc`, note(name) + "\n" + pairs(tig(ink), (key, value) => `color ${key} ${value}`)],
    ],
  },
  {
    id: "taskwarrior",
    name: "Taskwarrior",
    category: "Productivity",
    format: "Taskwarrior theme",
    docs: "https://taskwarrior.org/docs/themes/",
    summary: "Tasks by when they\u2019re due, the calendar and the charts.",
    color: "#739fc5",
    limitation: "Uses the nearest of 256 colors, which every terminal has.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/task/\``,
      [
        "Add to your settings, `~/.taskrc` or `~/.config/task/taskrc`",
        `include ~/.config/task/${file}.theme`,
      ],
      "If another theme is on in that file, take its line out",
    ],
    each: (ink, { id, name }) => [
      [`${id}.theme`, note(name) + "\n" + pairs(taskwarrior(ink), (key, value) => `${key}=${value}`)],
    ],
  },
  {
    id: "glow",
    name: "Glow",
    category: "Productivity",
    format: "Glamour JSON",
    docs: "https://github.com/charmbracelet/glow#styles",
    summary: "Headings, links, lists and code in Markdown.",
    color: "#cc9057",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/glow/\``,
      ["Open Glow\u2019s settings", "glow config"],
      ["Change the `style` line, with your own name in it", `style: "/home/you/.config/glow/${file}.json"`],
    ],
    each: (ink, { id }) => [[`${id}.json`, JSON.stringify(glow(ink), null, 2) + "\n"]],
  },
  {
    id: "presenterm",
    name: "presenterm",
    category: "Productivity",
    format: "YAML",
    docs: "https://mfontanini.github.io/presenterm/features/themes/introduction.html",
    summary: "Slides: titles, headings, quotes and notes.",
    color: "#a0c080",
    limitation: "Code in slides has colors of its own.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/presenterm/themes/\``,
      ["Show a file with it", `presenterm --theme ${file} slides.md`],
      ["To always use it, add to `~/.config/presenterm/config.yaml`", `defaults:\n  theme: ${file}`],
    ],
    each: (ink, { id, name, mode }) => [[`${id}.yaml`, presenterm(ink, name, mode)]],
  },
  {
    id: "aerc",
    name: "aerc",
    category: "Chat & music",
    format: "aerc styleset",
    docs: "https://man.sr.ht/~rjarry/aerc/stylesets.md",
    summary: "The list of mail, folders, tabs and a letter.",
    color: "#cca370",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/aerc/stylesets/\``,
      ["Under `[ui]` in `~/.config/aerc/aerc.conf`, set", `styleset-name=${file}`],
      "On macOS they\u2019re in `~/Library/Preferences/aerc/`",
      "Open aerc again",
    ],
    each: (ink, { id, name }) => {
      const { c } = ink;
      return [
        [
          id,
          note(name) +
            "\n" +
            pairs(aerc(ink), (key, value) => `${key}=${value}`) +
            "\n[viewer]\n" +
            pairs(
              {
                "*.default": "true",
                "*.normal": "true",
                "url.fg": c.info,
                "url.underline": "true",
                "header.fg": c.accent,
                "signature.fg": c.muted,
                "code.fg": c.syntaxString,
                "diff_meta.bold": "true",
                "diff_chunk.fg": c.accent2,
                "diff_chunk_func.fg": c.syntaxFunction,
                "diff_add.fg": c.success,
                "diff_del.fg": c.error,
                "quote_1.fg": c.accent2,
                "quote_2.fg": c.info,
                "quote_3.fg": c.accent3,
                "quote_4.fg": c.muted,
                "quote_x.fg": c.muted,
              },
              (key, value) => `${key}=${value}`,
            ),
        ],
      ];
    },
  },
  {
    id: "newsboat",
    name: "Newsboat",
    category: "Chat & music",
    format: "Newsboat config",
    docs: "https://newsboat.org/releases/2.40/docs/newsboat.html#_colors",
    summary: "Feeds, the list of articles, and the one you read.",
    color: "#ce9774",
    limitation: "Uses the nearest of 256 colors, which every terminal has.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.newsboat/\``,
      ["Add to `~/.newsboat/config`", `include ~/.newsboat/${file}`],
      "If you have `~/.config/newsboat/`, it all goes there instead",
      "Open Newsboat again",
    ],
    each: ({ c }, { id, name }) => {
      const on = (fg: string, bg = c.background, how = "") =>
        `color${of256(fg)} color${of256(bg)}${how && ` ${how}`}`;
      return [
        [
          id,
          note(name) +
            "\n" +
            pairs(
              {
                background: on(c.foreground),
                listnormal: on(c.muted),
                listnormal_unread: on(c.foreground, c.background, "bold"),
                listfocus: on(c.selectionForeground, c.selection),
                listfocus_unread: on(c.selectionForeground, c.selection, "bold"),
                title: on(c.accentForeground, c.accentFill, "bold"),
                info: on(c.foreground, c.surface),
                "hint-key": on(c.accent, c.surface, "bold"),
                "hint-keys-delimiter": on(c.muted, c.surface),
                "hint-separator": on(c.muted, c.surface),
                "hint-description": on(c.foreground, c.surface),
                article: on(c.foreground),
                "end-of-text-marker": on(c.border),
              },
              (key, value) => `color ${key} ${value}`,
            ) +
            `highlight article "^(Feed|Title|Author|Link|Date):" ${on(c.accent)}\n` +
            `highlight article "https?://[^ ]+" ${on(c.info, c.background, "underline")}\n`,
        ],
      ];
    },
  },
  {
    id: "cmus",
    name: "cmus",
    category: "Chat & music",
    format: "cmus theme",
    docs: "https://github.com/cmus/cmus/blob/master/Doc/cmus.txt",
    summary: "The library, what\u2019s playing, and the bars.",
    color: "#ba93c6",
    limitation: "Uses the nearest of 256 colors, which every terminal has.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/cmus/\``,
      ["In cmus, type", `:colorscheme ${file}`],
    ],
    each: (ink, { id, name }) => [
      [
        `${id}.theme`,
        note(name) +
          "\n" +
          pairs(cmus(ink), (key, value) => `set color_${key}=${of256(value)}`),
      ],
    ],
  },
  {
    id: "ncspot",
    name: "ncspot",
    category: "Chat & music",
    format: "TOML",
    docs: "https://github.com/hrkfdn/ncspot/blob/main/doc/users.md#theming",
    summary: "Songs, lists, the search line and what\u2019s playing.",
    color: "#a0c080",
    steps: ({ file }) => [
      `Open \`${file}.toml\` and copy what\u2019s in it`,
      "Add it at the end of `~/.config/ncspot/config.toml`, or make that file",
      "If there\u2019s a `[theme]` part already, take the old one out",
      "In ncspot, type `:reload`",
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.toml`,
        `${note(name)}\n[theme]\n` +
          pairs(
            {
              background: c.background,
              primary: c.foreground,
              secondary: c.muted,
              title: c.accent,
              playing: c.accent,
              playing_selected: c.accent,
              playing_bg: c.background,
              highlight: c.selectionForeground,
              highlight_bg: c.selection,
              highlight_inactive_bg: c.elevated,
              error: c.background,
              error_bg: c.error,
              statusbar: c.foreground,
              statusbar_progress: c.accent,
              statusbar_progress_bg: c.border,
              statusbar_bg: c.surface,
              cmdline: c.foreground,
              cmdline_bg: c.background,
              search_match: c.accent2,
            },
            (key, value) => `${key} = "${value}"`,
          ),
      ],
    ],
  },
  {
    id: "rmpc",
    name: "rmpc",
    category: "Chat & music",
    format: "RON",
    docs: "https://rmpc.mierak.dev/configuration/theme/",
    summary: "The queue, tabs, what\u2019s playing, and borders.",
    color: "#739fc5",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/rmpc/themes/\``,
      ["Make settings, if you have none", "rmpc config > ~/.config/rmpc/config.ron"],
      ["Change the `theme` line in `~/.config/rmpc/config.ron`", `theme: "${file}",`],
    ],
    each: ({ c }, { id, name }) => {
      const on = (fg: string, bg = "", how = "") =>
        `(fg: "${fg}"${bg && `, bg: "${bg}"`}${how && `, modifiers: "${how}"`})`;
      return [
        [
          `${id}.ron`,
          lines([
            `// ${said(name)}`,
            "#![enable(implicit_some)]",
            "#![enable(unwrap_newtypes)]",
            "#![enable(unwrap_variant_newtypes)]",
            "(",
            `    background_color: "${c.background}",`,
            `    text_color: "${c.foreground}",`,
            `    header_background_color: "${c.background}",`,
            `    modal_background_color: "${c.elevated}",`,
            `    preview_label_style: ${on(c.accent2)},`,
            `    preview_metadata_group_style: ${on(c.accent2, "", "Bold")},`,
            `    highlighted_item_style: ${on(c.accent, "", "Bold")},`,
            `    current_item_style: ${on(c.selectionForeground, c.selection, "Bold")},`,
            `    borders_style: ${on(c.border)},`,
            `    highlight_border_style: ${on(c.accent)},`,
            "    level_styles: (",
            `        info: ${on(c.info, c.background)},`,
            `        warn: ${on(c.warning, c.background)},`,
            `        error: ${on(c.error, c.background)},`,
            `        debug: ${on(c.success, c.background)},`,
            `        trace: ${on(c.accent3, c.background)},`,
            "    ),",
            "    progress_bar: (",
            '        symbols: ["█", "█", "█", " ", "█"],',
            `        track_style: ${on(c.border)},`,
            `        elapsed_style: ${on(c.accent)},`,
            `        thumb_style: ${on(c.accent)},`,
            "    ),",
            "    scrollbar: (",
            '        symbols: ["│", "█", "▲", "▼"],',
            `        track_style: ${on(c.border)},`,
            `        ends_style: ${on(c.muted)},`,
            `        thumb_style: ${on(c.accent)},`,
            "    ),",
            "    tab_bar: (",
            `        active_style: ${on(c.accentForeground, c.accentFill, "Bold")},`,
            `        inactive_style: ${on(c.muted)},`,
            "    ),",
            ")",
          ]),
        ],
      ];
    },
  },
];
