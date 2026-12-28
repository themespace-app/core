import type { Appearance } from "./theme.js";

/**
 * The theme files of apps the website has no download for. They have a place for each
 * color, written as `app-templates.ts` says, and the hub and the plugins fill them.
 */
type Colors = Record<string, string>;

/** Every color's place, for a theme that's light or dark. */
const placesFor = (mode: Appearance): Colors =>
  new Proxy({}, { get: (_, name) => `{{${mode}.${String(name)}}}` });
const inside = (place: string) => place.slice(2, -2);
const mix = (a: string, b: string, weight: number) => `{{${inside(a)}+${inside(b)}*${weight}}}`;
/** Black or white, whichever can be read on it. */
const readable = (on: string) => `{{${inside(on)}|on}}`;

const claude = (mode: Appearance, c: Colors) =>
  JSON.stringify({ name: "{{name|json}}", base: mode, overrides: {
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
const opencode = (c: Colors): Colors => ({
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
const opencodeFile = (light: Appearance, dark: Appearance) => {
  const dim = opencode(placesFor(dark));
  const both = Object.entries(opencode(placesFor(light))).map(([name, color]) => [name, { light: color, dark: dim[name] }]);
  return JSON.stringify({ theme: Object.fromEntries(both) }, null, 2);
};

const yazi = (c: Colors) => `[app]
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

function micro(c: Colors) {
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
  return `# {{name}}, from ThemeSpace\n${Object.entries(links)
    .map(([name, look]) => `color-link ${name} "${look}"\n`)
    .join("")}`;
}

function vimHighlights(c: Colors) {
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
const vim = (light: Appearance, dark: Appearance) => `" {{name}}, from ThemeSpace
highlight clear
if exists("syntax_on")
  syntax reset
endif
let g:colors_name = "themespace"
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
    if get(g:, "colors_name", "") ==# "themespace" && filereadable(s:file)
          \\ && (s:Mode() !=# s:mode || readfile(s:file) !=# s:worn)
      colorscheme themespace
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
${vimHighlights(placesFor(light))}else
${vimHighlights(placesFor(dark))}endif
`;

type Files = [path: string, text: string][];
const each = (path: (mode: Appearance) => string, text: (mode: Appearance) => string) => ({
  system: [[path("light"), text("light")], [path("dark"), text("dark")]] as Files,
  light: [[path("light"), text("light")]] as Files,
  dark: [[path("dark"), text("dark")]] as Files,
});
const one = (path: string, text: (light: Appearance, dark: Appearance) => string) => ({
  system: [[path, text("light", "dark")]] as Files,
  light: [[path, text("light", "light")]] as Files,
  dark: [[path, text("dark", "dark")]] as Files,
});

/** By app, then by which appearances it's for, as `appTemplates` has them. */
export const ownTemplates = {
  claude: each(() => "themespace.json", (mode) => claude(mode, placesFor(mode))),
  micro: each(() => "{{slug}}.micro", (mode) => micro(placesFor(mode))),
  opencode: one("{{slug}}.json", opencodeFile),
  vim: one("themespace.vim", vim),
  yazi: each((mode) => `{{slug}}-${mode}.yazi/flavor.toml`, (mode) => yazi(placesFor(mode))),
};
