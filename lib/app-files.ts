import type { Appearance } from "./theme.js";

/**
 * What the files of some apps say. `exporters.ts` writes them with a theme's colors, and
 * `own-templates.ts` with a place for each color, which the hub and the plugins fill.
 */
type Colors = Record<string, string>;
export type Ink = {
  c: Colors;
  mix: (a: string, b: string, weight: number) => string;
  /** Black or white, whichever can be read on it. */
  readable: (on: string) => string;
};

export const claude = (name: string, mode: Appearance, { c, mix }: Ink) =>
  JSON.stringify({ name, base: mode, overrides: {
    claude: c.accent,
    claudeShimmer: mix(c.accent, c.foreground, 0.35),
    text: c.foreground,
    inverseText: c.background,
    inactive: c.muted,
    inactiveShimmer: mix(c.muted, c.foreground, 0.35),
    subtle: mix(c.border, c.muted, 0.4),
    suggestion: c.accent,
    permission: c.accent,
    permissionShimmer: mix(c.accent, c.foreground, 0.35),
    remember: c.info,
    success: c.success,
    error: c.error,
    warning: c.warning,
    warningShimmer: mix(c.warning, c.foreground, 0.35),
    merged: c.chart5,
    promptBorder: mix(c.border, c.muted, 0.5),
    promptBorderShimmer: c.muted,
    planMode: c.info,
    autoAccept: c.chart5,
    bashBorder: c.accent3,
    ide: c.info,
    fastMode: c.warning,
    fastModeShimmer: mix(c.warning, c.foreground, 0.35),
    diffAdded: mix(c.background, c.success, 0.2),
    diffRemoved: mix(c.background, c.error, 0.2),
    diffAddedDimmed: mix(c.background, c.success, 0.1),
    diffRemovedDimmed: mix(c.background, c.error, 0.1),
    diffAddedWord: mix(c.background, c.success, 0.4),
    diffRemovedWord: mix(c.background, c.error, 0.4),
    userMessageBackground: c.elevated,
    userMessageBackgroundHover: c.hover,
    bashMessageBackgroundColor: c.elevated,
    memoryBackgroundColor: c.elevated,
    selectionBg: c.selection,
    composerSidebarBackground: c.surface,
    rate_limit_fill: c.accent,
    rate_limit_empty: c.border,
    briefLabelYou: c.info,
    briefLabelClaude: c.accent,
    red_FOR_SUBAGENTS_ONLY: c.error,
    green_FOR_SUBAGENTS_ONLY: c.success,
    yellow_FOR_SUBAGENTS_ONLY: c.warning,
    blue_FOR_SUBAGENTS_ONLY: c.ansi4,
    purple_FOR_SUBAGENTS_ONLY: c.ansi5,
    cyan_FOR_SUBAGENTS_ONLY: c.ansi6,
    orange_FOR_SUBAGENTS_ONLY: c.syntaxNumber,
    pink_FOR_SUBAGENTS_ONLY: c.ansi13,
  } }, null, 2);

/** In the older of its two formats. The newer wants nine steps of every hue. */
const opencode = ({ c, mix }: Ink): Colors => ({
  primary: c.accent,
  secondary: c.accent,
  accent: c.accent2,
  error: c.error,
  warning: c.warning,
  success: c.success,
  info: c.info,
  text: c.foreground,
  textMuted: c.muted,
  selectedListItemText: c.accentForeground,
  background: c.background,
  backgroundPanel: c.surface,
  backgroundElement: c.elevated,
  border: c.border,
  borderActive: c.focus,
  borderSubtle: c.border,
  diffAdded: c.success,
  diffRemoved: c.error,
  diffContext: c.muted,
  diffHunkHeader: c.info,
  diffHighlightAdded: c.success,
  diffHighlightRemoved: c.error,
  diffAddedBg: mix(c.background, c.success, 0.16),
  diffRemovedBg: mix(c.background, c.error, 0.16),
  diffContextBg: c.surface,
  diffLineNumber: c.muted,
  diffAddedLineNumberBg: mix(c.background, c.success, 0.22),
  diffRemovedLineNumberBg: mix(c.background, c.error, 0.22),
  markdownText: c.foreground,
  markdownHeading: c.accent,
  markdownLink: c.info,
  markdownLinkText: c.accent,
  markdownCode: c.syntaxString,
  markdownBlockQuote: c.muted,
  markdownEmph: c.warning,
  markdownStrong: c.foreground,
  markdownHorizontalRule: c.border,
  markdownListItem: c.accent,
  markdownListEnumeration: c.accent,
  markdownImage: c.info,
  markdownImageText: c.accent,
  markdownCodeBlock: c.foreground,
  syntaxComment: c.syntaxComment,
  syntaxKeyword: c.syntaxKeyword,
  syntaxFunction: c.syntaxFunction,
  syntaxVariable: c.foreground,
  syntaxString: c.syntaxString,
  syntaxNumber: c.syntaxNumber,
  syntaxType: c.syntaxType,
  syntaxOperator: c.accent,
  syntaxPunctuation: c.muted,
});
export const opencodeFile = (light: Ink, dark: Ink) => {
  const dim = opencode(dark);
  const both = Object.entries(opencode(light)).map(([name, color]) => [name, { light: color, dark: dim[name] }]);
  return JSON.stringify({ theme: Object.fromEntries(both) }, null, 2);
};

export const yazi = ({ c, readable }: Ink) => `[app]
overall = { fg = "${c.foreground}", bg = "${c.background}" }

[mgr]
cwd = { fg = "${c.info}" }
find_keyword = { fg = "${c.warning}", bold = true, underline = true }
find_position = { fg = "${c.ansi5}", bg = "reset", bold = true }
marker_copied = { fg = "${c.success}", bg = "${c.success}" }
marker_cut = { fg = "${c.error}", bg = "${c.error}" }
marker_marked = { fg = "${c.info}", bg = "${c.info}" }
marker_selected = { fg = "${c.warning}", bg = "${c.warning}" }
count_copied = { fg = "${readable(c.success)}", bg = "${c.success}" }
count_cut = { fg = "${readable(c.error)}", bg = "${c.error}" }
count_selected = { fg = "${readable(c.warning)}", bg = "${c.warning}" }
border_style = { fg = "${c.border}" }

[tabs]
active = { fg = "${c.accentForeground}", bg = "${c.accentFill}", bold = true }
inactive = { fg = "${c.muted}", bg = "${c.surface}" }

[mode]
normal_main = { fg = "${c.accentForeground}", bg = "${c.accentFill}", bold = true }
normal_alt = { fg = "${c.foreground}", bg = "${c.hover}" }
select_main = { fg = "${readable(c.info)}", bg = "${c.info}", bold = true }
select_alt = { fg = "${c.foreground}", bg = "${c.hover}" }
unset_main = { fg = "${readable(c.error)}", bg = "${c.error}", bold = true }
unset_alt = { fg = "${c.foreground}", bg = "${c.hover}" }

[indicator]
parent = { bg = "${c.hover}" }
current = { fg = "${c.selectionForeground}", bg = "${c.selection}" }
preview = { underline = true }

[status]
overall = { fg = "${c.foreground}", bg = "${c.surface}" }
perm_sep = { fg = "${c.muted}" }
perm_type = { fg = "${c.success}" }
perm_read = { fg = "${c.warning}" }
perm_write = { fg = "${c.error}" }
perm_exec = { fg = "${c.info}" }
progress_label = { fg = "${c.foreground}", bold = true }
progress_normal = { fg = "${c.success}", bg = "${c.surface}" }
progress_error = { fg = "${c.error}", bg = "${c.surface}" }

[which]
border = { fg = "${c.accent}" }
cand = { fg = "${c.info}" }
rest = { fg = "${c.muted}" }
desc = { fg = "${c.foreground}" }
separator_style = { fg = "${c.border}" }

[confirm]
border = { fg = "${c.accent}" }
title = { fg = "${c.accent}" }

[spot]
border = { fg = "${c.accent}" }
title = { fg = "${c.accent}" }
tbl_col = { fg = "${c.info}" }
tbl_cell = { fg = "${c.selectionForeground}", bg = "${c.selection}" }

[notify]
title_info = { fg = "${c.success}" }
title_warn = { fg = "${c.warning}" }
title_error = { fg = "${c.error}" }

[pick]
border = { fg = "${c.accent}" }
active = { fg = "${c.accent}", bold = true }

[input]
border = { fg = "${c.accent}" }

[cmp]
border = { fg = "${c.accent}" }

[tasks]
border = { fg = "${c.accent}" }
hovered = { fg = "${c.accent}", bold = true }

[help]
border = { fg = "${c.accent}" }
chord = { fg = "${c.info}" }

[filetype]
rules = [
  { mime = "**/image/*", fg = "${c.warning}" },
  { mime = "**/{audio,video}/*", fg = "${c.ansi5}" },
  { mime = "**/application/{zip,rar,7z*,tar,gzip,xz,zstd,bzip*,lzma,compress,archive}", fg = "${c.error}" },
  { mime = "**/application/{pdf,doc,rtf}", fg = "${c.info}" },
  { url = "*", is = "orphan", fg = "${c.error}" },
  { url = "*", is = "exec", fg = "${c.success}" },
  { url = "*/", fg = "${c.accent}" },
  { url = "*", fg = "${c.foreground}" },
]
`;

export function micro(name: string, { c, mix, readable }: Ink) {
  const on = (front: string, back: string) => `${front},${back}`;
  const line = mix(c.background, c.foreground, 0.05);
  const links = {
    default: on(c.foreground, c.background),
    comment: c.syntaxComment,
    identifier: c.syntaxFunction,
    constant: c.syntaxNumber,
    "constant.string": c.syntaxString,
    statement: c.syntaxKeyword,
    symbol: c.accent,
    "symbol.brackets": c.muted,
    preproc: c.syntaxKeyword,
    type: c.syntaxType,
    special: c.info,
    underlined: `underline ${c.info}`,
    error: `bold ${c.error}`,
    todo: `bold ${c.warning}`,
    selection: on(c.selectionForeground, c.selection),
    statusline: on(c.foreground, c.surface),
    "statusline.inactive": on(c.muted, c.surface),
    "statusline.suggestions": on(c.foreground, c.elevated),
    tabbar: on(c.muted, c.surface),
    "tabbar.active": on(c.foreground, c.background),
    "indent-char": c.border,
    "line-number": on(c.muted, c.background),
    "current-line-number": on(c.foreground, line),
    "gutter-info": c.info,
    "gutter-error": c.error,
    "gutter-warning": c.warning,
    "diff-added": c.success,
    "diff-modified": c.warning,
    "diff-deleted": c.error,
    "cursor-line": line,
    "color-column": line,
    scrollbar: c.border,
    divider: on(c.border, c.background),
    message: c.foreground,
    "error-message": on(readable(c.error), c.error),
    "match-brace": on(c.foreground, c.selection),
    hlsearch: on(c.accentForeground, c.accentFill),
    "tab-error": c.error,
    trailingws: c.error,
  };
  return `# ${name}, from ThemeSpace\n${Object.entries(links)
    .map(([name, look]) => `color-link ${name} "${look}"\n`)
    .join("")}`;
}

function vimHighlights({ c, mix }: Ink) {
  const none = "NONE";
  const line = mix(c.background, c.foreground, 0.05);
  const both = (names: string, front: string, back: string, look: string) =>
    names
      .split(" ")
      .map((name) => `  highlight ${name} guifg=${front} guibg=${back} gui=${look} cterm=${look}\n`)
      .join("");
  const text = (names: string, color: string) => both(names, color, none, none);
  const on = (names: string, front: string, back: string) => both(names, front, back, none);
  const ansi = Array.from({ length: 16 }, (_, i) => `'${c[`ansi${i}`]}'`);
  return [
    `  let g:terminal_ansi_colors = [${ansi.join(", ")}]\n`,
    on("Normal Terminal", c.foreground, c.background),
    text("Comment FoldColumn SignColumn Conceal NonText", c.syntaxComment),
    text("Statement PreProc Keyword Title", c.syntaxKeyword),
    text("String Character", c.syntaxString),
    text("Constant Number Boolean Float", c.syntaxNumber),
    text("Function Identifier Directory", c.syntaxFunction),
    text("Type", c.syntaxType),
    text("Special Question MoreMsg", c.info),
    text("Delimiter SpecialKey", c.muted),
    text("Error ErrorMsg", c.error),
    text("Todo WarningMsg", c.warning),
    text("LineNr EndOfBuffer", c.muted),
    text("VertSplit WinSeparator", c.border),
    text("Added", c.success),
    text("Changed", c.warning),
    text("Removed", c.error),
    text("ModeMsg", c.foreground),
    both("Underlined", c.info, none, "underline"),
    both("CursorLine CursorColumn ColorColumn", none, line, "NONE"),
    on("CursorLineNr", c.foreground, line),
    on("Cursor", c.accentForeground, c.accentFill),
    on("Visual", c.selectionForeground, c.selection),
    on("MatchParen", c.foreground, c.selection),
    on("Search IncSearch CurSearch", c.accentForeground, c.accentFill),
    on("StatusLine Pmenu WildMenu Folded", c.foreground, c.elevated),
    on("PmenuSel", c.accentForeground, c.accentFill),
    on("PmenuSbar", c.foreground, c.surface),
    on("PmenuThumb", c.foreground, c.border),
    on("StatusLineNC TabLine TabLineFill", c.muted, c.surface),
    on("TabLineSel", c.foreground, c.background),
    both("DiffAdd", none, mix(c.background, c.success, 0.2), "NONE"),
    both("DiffChange", none, mix(c.background, c.warning, 0.15), "NONE"),
    both("DiffText", none, mix(c.background, c.warning, 0.35), "NONE"),
    both("DiffDelete", c.error, mix(c.background, c.error, 0.2), "NONE"),
    both("SpellBad", c.error, none, "undercurl"),
    both("SpellCap SpellRare SpellLocal", c.warning, none, "undercurl"),
  ].join("");
}
/** An open Vim looks at this file once a second, and wears what it finds. */
export const vim = (name: string, id: string, light: Ink, dark: Ink) => `" ${name}, from ThemeSpace
highlight clear
if exists("syntax_on")
  syntax reset
endif
let g:colors_name = "${id}"
if has("termguicolors") && $COLORTERM =~# 'truecolor\\|24bit'
  set termguicolors
endif
" Vim takes a terminal for light until it says otherwise, and only asks some.
if exists("&t_RB") && empty(&t_RB) && has("vim_starting")
  let &t_RB = "\\e]11;?\\e\\\\"
endif
if !exists("*s:Mode")
  function s:Mode() abort
    let own = execute("verbose set background?") =~# "\\n.*\\n"
    return own || !empty(get(v:, "termrbgresp", "")) ? &background : "dark"
  endfunction
  " An open one wears a new theme by itself.
  function s:Look(...) abort
    if get(g:, "colors_name", "") ==# "${id}" && filereadable(s:file)
          \\ && (s:Mode() !=# s:mode || readfile(s:file) !=# s:worn)
      colorscheme ${id}
      redraw
    endif
  endfunction
  if exists("##TermResponseAll")
    autocmd TermResponseAll background call s:Look()
  endif
  if has("timers")
    call timer_start(1000, function("s:Look"), {"repeat": -1})
  endif
endif
let s:file = expand("<sfile>:p")
let s:worn = readfile(s:file)
let s:mode = s:Mode()
let g:themespace_mode = s:mode
if s:mode ==# "light"
${vimHighlights(light)}else
${vimHighlights(dark)}endif
`;


export const k9s = (name: string, { c }: Ink) => `# ${name}, from ThemeSpace
k9s:
  body:
    fgColor: "${c.foreground}"
    bgColor: "${c.background}"
    logoColor: "${c.accent}"
  prompt:
    fgColor: "${c.foreground}"
    bgColor: "${c.background}"
    suggestColor: "${c.muted}"
  info:
    fgColor: "${c.accent}"
    sectionColor: "${c.foreground}"
  dialog:
    fgColor: "${c.foreground}"
    bgColor: "${c.surface}"
    buttonFgColor: "${c.foreground}"
    buttonBgColor: "${c.border}"
    buttonFocusFgColor: "${c.accentForeground}"
    buttonFocusBgColor: "${c.accentFill}"
    labelFgColor: "${c.muted}"
    fieldFgColor: "${c.foreground}"
  frame:
    border:
      fgColor: "${c.border}"
      focusColor: "${c.focus}"
    menu:
      fgColor: "${c.foreground}"
      keyColor: "${c.accent}"
      numKeyColor: "${c.ansi5}"
    crumbs:
      fgColor: "${c.accentForeground}"
      bgColor: "${c.accentFill}"
      activeColor: "${c.info}"
    status:
      newColor: "${c.info}"
      modifyColor: "${c.warning}"
      addColor: "${c.success}"
      errorColor: "${c.error}"
      highlightColor: "${c.accent}"
      killColor: "${c.muted}"
      completedColor: "${c.muted}"
    title:
      fgColor: "${c.foreground}"
      bgColor: "${c.background}"
      highlightColor: "${c.accent}"
      counterColor: "${c.info}"
      filterColor: "${c.ansi5}"
  views:
    charts:
      bgColor: "${c.background}"
      defaultDialColors: ["${c.accent}", "${c.error}"]
      defaultChartColors: ["${c.accent}", "${c.error}"]
    table:
      fgColor: "${c.foreground}"
      bgColor: "${c.background}"
      cursorFgColor: "${c.foreground}"
      cursorBgColor: "${c.selection}"
      header:
        fgColor: "${c.muted}"
        bgColor: "${c.background}"
        sorterColor: "${c.accent}"
    xray:
      fgColor: "${c.foreground}"
      bgColor: "${c.background}"
      cursorColor: "${c.selection}"
      graphicColor: "${c.accent}"
    yaml:
      keyColor: "${c.accent}"
      colonColor: "${c.muted}"
      valueColor: "${c.foreground}"
    logs:
      fgColor: "${c.foreground}"
      bgColor: "${c.background}"
      indicator:
        fgColor: "${c.foreground}"
        bgColor: "${c.surface}"
        toggleOnColor: "${c.success}"
        toggleOffColor: "${c.muted}"
`;

export const lazydocker = (name: string, { c }: Ink) => `# ${name}, from ThemeSpace
gui:
  theme:
    activeBorderColor:
      - "${c.accent}"
      - bold
    inactiveBorderColor:
      - "${c.muted}"
    selectedLineBgColor:
      - "${c.selection}"
    optionsTextColor:
      - "${c.accent}"
`;

export function cava(name: string, { c, mix }: Ink) {
  const steps = [c.accent, mix(c.accent, c.accent2, 0.5), c.accent2, mix(c.accent2, c.accent3, 0.5), c.accent3];
  return `; ${name}, from ThemeSpace
[color]
background = '${c.background}'
foreground = '${c.accent}'
gradient = 1
gradient_count = 5
${steps.map((color, i) => `gradient_color_${i + 1} = '${color}'\n`).join("")}`;
}

/** `code` is what its theme for code is called, which is a file beside it. */
export function gitui(code: string, { c }: Ink) {
  const all = {
    selected_tab: c.accent,
    command_fg: c.foreground,
    selection_bg: c.selection,
    selection_fg: c.selectionForeground,
    cmdbar_bg: c.elevated,
    disabled_fg: c.muted,
    diff_line_add: c.success,
    diff_line_delete: c.error,
    diff_file_added: c.success,
    diff_file_removed: c.error,
    diff_file_moved: c.accent2,
    diff_file_modified: c.warning,
    commit_hash: c.accent2,
    commit_time: c.info,
    commit_author: c.success,
    danger_fg: c.error,
    push_gauge_bg: c.accentFill,
    push_gauge_fg: c.accentForeground,
    tag_fg: c.accent3,
    branch_fg: c.warning,
    block_title_focused: c.accent,
  };
  const lines = Object.entries(all).map(([name, color]) => `    ${name}: Some("${color}"),\n`);
  return `(\n${lines.join("")}    syntax: Some("${code}"),\n)\n`;
}

/** The whole file is its theme. */
export function eza(name: string, { c }: Ink) {
  const groups: Record<string, Colors> = {
    filekinds: {
      normal: c.foreground,
      directory: c.accent,
      symlink: c.info,
      pipe: c.muted,
      block_device: c.warning,
      char_device: c.warning,
      socket: c.muted,
      special: c.accent3,
      executable: c.success,
      mount_point: c.accent2,
    },
    perms: {
      user_read: c.foreground,
      user_write: c.warning,
      user_execute_file: c.success,
      user_execute_other: c.success,
      group_read: c.foreground,
      group_write: c.warning,
      group_execute: c.success,
      other_read: c.foreground,
      other_write: c.warning,
      other_execute: c.success,
      special_user_file: c.accent3,
      special_other: c.muted,
      attribute: c.muted,
    },
    size: {
      major: c.syntaxNumber,
      minor: c.syntaxNumber,
      number_byte: c.foreground,
      number_kilo: c.foreground,
      number_mega: c.syntaxNumber,
      number_giga: c.warning,
      number_huge: c.error,
      unit_byte: c.muted,
      unit_kilo: c.muted,
      unit_mega: c.syntaxNumber,
      unit_giga: c.warning,
      unit_huge: c.error,
    },
    users: {
      user_you: c.foreground,
      user_root: c.error,
      user_other: c.accent3,
      group_yours: c.foreground,
      group_other: c.muted,
      group_root: c.error,
    },
    links: { normal: c.muted, multi_link_file: c.warning },
    git: {
      new: c.success,
      modified: c.warning,
      deleted: c.error,
      renamed: c.info,
      typechange: c.accent2,
      ignored: c.muted,
      conflicted: c.error,
    },
    git_repo: {
      branch_main: c.foreground,
      branch_other: c.accent2,
      git_clean: c.success,
      git_dirty: c.warning,
    },
    security_context: {
      colon: c.muted,
      user: c.foreground,
      role: c.accent2,
      typ: c.muted,
      range: c.accent2,
    },
    file_type: {
      image: c.accent3,
      video: c.accent3,
      music: c.accent2,
      lossless: c.accent2,
      crypto: c.warning,
      document: c.foreground,
      compressed: c.error,
      temp: c.muted,
      compiled: c.muted,
      build: c.warning,
      source: c.syntaxFunction,
    },
  };
  const alone: Colors = {
    punctuation: c.muted,
    date: c.info,
    inode: c.muted,
    blocks: c.muted,
    header: c.foreground,
    octal: c.muted,
    flags: c.muted,
    symlink_path: c.info,
    control_char: c.error,
    broken_symlink: c.error,
    broken_path_overlay: c.muted,
  };
  // The terminal's own text color shows on whatever it's behind.
  const line = ([name, color]: [string, string]) =>
    `${name}: { foreground: ${color === c.foreground ? "Default" : `"${color}"`} }\n`;
  const inside = Object.entries(groups).map(
    ([name, all]) => `${name}:\n${Object.entries(all).map((one) => `  ${line(one)}`).join("")}`,
  );
  return `# ${name}, from ThemeSpace\ncolourful: true\n${inside.join("")}${Object.entries(alone).map(line).join("")}`;
}

/**
 * GNOME's two text editors. Text Editor reads which scheme to change to when the computer
 * does, and gedit takes nothing it doesn't know.
 */
export function gtkSource(
  { id, name, mode, other }: { id: string; name: string; mode: Appearance; other?: (half: string) => string },
  app: "gnome-text-editor" | "gedit",
  { c, mix }: Ink,
) {
  const on = (color: string) => `background="${color}"`;
  const text = (color: string) => `foreground="${color}"`;
  const styles = {
    text: `${text(c.foreground)} ${on(c.background)}`,
    selection: `${text(c.selectionForeground)} ${on(c.selection)}`,
    cursor: text(c.accent),
    "current-line": on(c.surface),
    "line-numbers": `${text(c.muted)} ${on(c.background)}`,
    "current-line-number": text(c.foreground),
    "right-margin": text(c.border),
    "draw-spaces": text(c.border),
    "bracket-match": `${on(c.selection)} bold="true"`,
    "bracket-mismatch": text(c.error),
    "search-match": `${text(c.foreground)} ${on(mix(c.background, c.warning, 0.4))}`,
    "def:comment": text(c.syntaxComment),
    "def:keyword": text(c.syntaxKeyword),
    "def:statement": text(c.syntaxKeyword),
    "def:preprocessor": text(c.syntaxKeyword),
    "def:string": text(c.syntaxString),
    "def:special-char": text(c.accent2),
    "def:constant": text(c.syntaxNumber),
    "def:number": text(c.syntaxNumber),
    "def:function": text(c.syntaxFunction),
    "def:type": text(c.syntaxType),
    "def:identifier": text(c.foreground),
    "def:operator": text(c.muted),
    "def:heading": `${text(c.accent)} bold="true"`,
    "def:link-text": text(c.accent),
    "def:error": text(c.error),
    "def:warning": text(c.warning),
    "def:note": text(c.info),
    "diff:added-line": text(c.success),
    "diff:removed-line": text(c.error),
    "diff:changed-line": text(c.warning),
    "diff:location": text(c.accent2),
  };
  const lines = Object.entries(styles).map(([style, look]) => `  <style name="${style}" ${look}/>\n`);
  const property = (key: string, value: string) => `    <property name="${key}">${value}</property>\n`;
  const halves = other ? ["light", "dark"].map((half) => property(`${half}-variant`, other(half))) : [];
  const isNew = app === "gnome-text-editor";
  const about = isNew ? `  <metadata>\n${property("variant", mode)}${halves.join("")}  </metadata>\n` : "";
  const kind = isNew ? 'version="1.0"' : `kind="${mode}"`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<style-scheme id="${id}" name="${name}" ${kind}>\n${about}${lines.join("")}</style-scheme>\n`;
}
