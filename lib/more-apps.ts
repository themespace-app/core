import type { Ink } from "./app-files.js";
import type { Steps, StepNames } from "./install.js";
import type { Category, Target } from "./targets.js";
import { rgb, type Appearance } from "./theme.js";

/** What a theme's file is called, and what it can say about itself. */
type Named = {
  /** `tokyo-night`, or `tokyo-night-dark` for a file of one side. */
  id: string;
  /** On one line. */
  name: string;
  mode: Appearance;
  /** The theme for code that several apps read. */
  code: () => string;
};
type Files = [path: string, text: string][];
/** All there is to know about one app, in one place. */
type App = {
  id: string;
  name: string;
  category: Category;
  format: string;
  method?: Target["method"];
  docs: string;
  summary: string;
  color: string;
  limitation?: string;
  steps: (names: StepNames) => Steps;
} & (
  | { each: (ink: Ink, named: Named) => Files }
  /** One file for light and dark. A theme with one of them has that one twice. */
  | { once: (light: Ink, dark: Ink, named: Named) => Files }
);

const lines = (all: string[]) => all.join("\n") + "\n";
const pairs = (all: Record<string, string>, line: (key: string, value: string) => string) =>
  lines(Object.entries(all).map(([key, value]) => line(key, value)));
const said = (name: string) => `${name}, from ThemeSpace`;
/** See-through, `alpha` from 0 to 1. */
const clear = (color: string, alpha: number) =>
  color + Math.round(alpha * 255).toString(16).padStart(2, "0");
const ansi = (c: Ink["c"]) => Array.from({ length: 16 }, (_, i) => c[`ansi${i}`]);

const fish = ({ c }: Ink) =>
  pairs(
    {
      normal: c.foreground,
      command: c.syntaxFunction,
      keyword: c.syntaxKeyword,
      quote: c.syntaxString,
      redirection: c.accent2,
      end: c.accent,
      error: c.error,
      param: c.foreground,
      option: c.syntaxNumber,
      comment: c.syntaxComment,
      operator: c.accent,
      escape: c.info,
      autosuggestion: c.muted,
      cancel: c.error,
      cwd: c.accent,
      cwd_root: c.error,
      user: c.success,
      host: c.info,
      host_remote: c.warning,
      status: c.error,
      valid_path: "--underline",
      history_current: "--bold",
      selection: `${c.selectionForeground} --background=${c.selection}`,
      search_match: `${c.selectionForeground} --background=${c.selection}`,
    },
    (key, value) => `fish_color_${key} ${value.replaceAll("#", "")}`,
  ) +
  pairs(
    {
      progress: `${c.accentForeground} --background=${c.accentFill}`,
      prefix: `${c.accent} --bold`,
      completion: c.foreground,
      description: c.muted,
      selected_background: `--background=${c.selection}`,
      selected_completion: c.selectionForeground,
      selected_description: c.selectionForeground,
    },
    (key, value) => `fish_pager_color_${key} ${value.replaceAll("#", "")}`,
  );

/** i3's, which Sway reads too. */
const windows = ({ c }: Ink, { name }: Named): string =>
  `# ${said(name)}\n# class border background text indicator child_border\n` +
  pairs(
    {
      focused: [c.accentFill, c.accentFill, c.accentForeground, c.accent2, c.accentFill].join(" "),
      focused_inactive: [c.border, c.elevated, c.foreground, c.border, c.border].join(" "),
      unfocused: [c.border, c.surface, c.muted, c.border, c.border].join(" "),
      urgent: [c.error, c.error, c.background, c.error, c.error].join(" "),
      placeholder: [c.border, c.surface, c.foreground, c.border, c.border].join(" "),
      background: c.background,
    },
    (key, value) => `client.${key} ${value}`,
  );

const qbittorrent = ({ c, mix }: Ink) => ({
  "Palette.Window": c.surface,
  "Palette.WindowText": c.foreground,
  "Palette.Base": c.background,
  "Palette.AlternateBase": mix(c.background, c.foreground, 0.04),
  "Palette.Text": c.foreground,
  "Palette.ToolTipBase": c.elevated,
  "Palette.ToolTipText": c.foreground,
  "Palette.BrightText": c.error,
  "Palette.Highlight": c.accentFill,
  "Palette.HighlightedText": c.accentForeground,
  "Palette.Button": c.elevated,
  "Palette.ButtonText": c.foreground,
  "Palette.Link": c.info,
  "Palette.LinkVisited": c.accent2,
  "Palette.Light": mix(c.elevated, c.foreground, 0.2),
  "Palette.Midlight": mix(c.elevated, c.foreground, 0.1),
  "Palette.Mid": c.border,
  "Palette.Dark": mix(c.border, c.background, 0.5),
  "Palette.Shadow": mix(c.background, "#000000", 0.5),
  "Palette.WindowTextDisabled": c.muted,
  "Palette.TextDisabled": c.muted,
  "Palette.ToolTipTextDisabled": c.muted,
  "Palette.BrightTextDisabled": c.muted,
  "Palette.HighlightedTextDisabled": c.muted,
  "Palette.ButtonTextDisabled": c.muted,
  "Log.TimeStamp": c.muted,
  "Log.Normal": c.foreground,
  "Log.Info": c.info,
  "Log.Warning": c.warning,
  "Log.Critical": c.error,
  "Log.BannedPeer": c.error,
  "RSS.ReadArticle": c.muted,
  "RSS.UnreadArticle": c.accent,
  "TransferList.Downloading": c.success,
  "TransferList.StalledDownloading": mix(c.success, c.muted, 0.5),
  "TransferList.DownloadingMetadata": c.success,
  "TransferList.ForcedDownloadingMetadata": c.success,
  "TransferList.ForcedDownloading": c.success,
  "TransferList.Uploading": c.info,
  "TransferList.StalledUploading": mix(c.info, c.muted, 0.5),
  "TransferList.ForcedUploading": c.info,
  "TransferList.QueuedDownloading": c.warning,
  "TransferList.QueuedUploading": c.warning,
  "TransferList.CheckingDownloading": c.accent,
  "TransferList.CheckingUploading": c.accent,
  "TransferList.CheckingResumeData": c.accent,
  "TransferList.StoppedDownloading": c.muted,
  "TransferList.StoppedUploading": c.muted,
  "TransferList.Moving": c.accent,
  "TransferList.MissingFiles": c.error,
  "TransferList.Error": c.error,
  "PiecesBar.Border": c.border,
  "PiecesBar.Piece": c.accentFill,
  "PiecesBar.PartialPiece": mix(c.accentFill, c.background, 0.5),
  "PiecesBar.MissingPiece": c.background,
  ProgressBar: c.accentFill,
});

const zathura = ({ c }: Ink) => ({
  "default-bg": c.background,
  "default-fg": c.foreground,
  "statusbar-bg": c.surface,
  "statusbar-fg": c.foreground,
  "inputbar-bg": c.surface,
  "inputbar-fg": c.foreground,
  "notification-bg": c.elevated,
  "notification-fg": c.foreground,
  "notification-error-bg": c.elevated,
  "notification-error-fg": c.error,
  "notification-warning-bg": c.elevated,
  "notification-warning-fg": c.warning,
  "completion-bg": c.elevated,
  "completion-fg": c.foreground,
  "completion-group-bg": c.surface,
  "completion-group-fg": c.muted,
  "completion-highlight-bg": c.accentFill,
  "completion-highlight-fg": c.accentForeground,
  "index-bg": c.background,
  "index-fg": c.foreground,
  "index-active-bg": c.selection,
  "index-active-fg": c.selectionForeground,
  "render-loading-bg": c.background,
  "render-loading-fg": c.muted,
  "recolor-lightcolor": c.background,
  "recolor-darkcolor": c.foreground,
});
const faint = (color: string, alpha: number) => `rgba(${rgb(color).join(",")},${alpha})`;

/** `:underline` and the like stay as Emacs has them. */
const emacs = ({ c, mix }: Ink, { id, name, mode }: Named) => {
  const face = (names: string, look: Record<string, string>) => {
    const all = Object.entries(look).map(([key, value]) => `:${key} ${/^[#A-Z]/i.test(value) && value !== "t" && value !== "nil" && value !== "bold" && value !== "italic" ? `"${value}"` : value}`);
    return names.split(" ").map((one) => ` '(${one} ((t (${all.join(" ")}))))`);
  };
  const line = mix(c.background, c.foreground, 0.05);
  const faces = [
    ...face("default", { foreground: c.foreground, background: c.background }),
    ...face("cursor", { background: c.accentFill }),
    ...face("fringe", { foreground: c.muted, background: c.background }),
    ...face("region", { foreground: c.selectionForeground, background: c.selection, extend: "t" }),
    ...face("hl-line", { background: line, extend: "t" }),
    ...face("highlight", { foreground: c.selectionForeground, background: c.selection }),
    ...face("shadow line-number", { foreground: c.muted }),
    ...face("line-number-current-line", { foreground: c.foreground, background: line }),
    ...face("vertical-border window-divider", { foreground: c.border }),
    ...face("minibuffer-prompt", { foreground: c.accent, weight: "bold" }),
    ...face("link", { foreground: c.info, underline: "t" }),
    ...face("link-visited", { foreground: c.accent2, underline: "t" }),
    ...face("mode-line tab-bar-tab", { foreground: c.foreground, background: c.elevated }),
    ...face("mode-line-inactive tab-bar tab-bar-tab-inactive", { foreground: c.muted, background: c.surface }),
    ...face("header-line", { foreground: c.foreground, background: c.surface }),
    ...face("tooltip", { foreground: c.foreground, background: c.elevated }),
    ...face("isearch", { foreground: c.accentForeground, background: c.accentFill }),
    ...face("lazy-highlight match", { foreground: c.foreground, background: mix(c.background, c.warning, 0.4) }),
    ...face("show-paren-match", { foreground: c.foreground, background: c.selection, weight: "bold" }),
    ...face("show-paren-mismatch", { foreground: c.background, background: c.error }),
    ...face("trailing-whitespace", { background: c.error }),
    ...face("error", { foreground: c.error }),
    ...face("warning", { foreground: c.warning }),
    ...face("success", { foreground: c.success }),
    ...face("completions-common-part", { foreground: c.accent, weight: "bold" }),
    ...face("font-lock-comment-face font-lock-comment-delimiter-face font-lock-doc-face", { foreground: c.syntaxComment }),
    ...face("font-lock-keyword-face font-lock-preprocessor-face", { foreground: c.syntaxKeyword }),
    ...face("font-lock-string-face font-lock-regexp-face", { foreground: c.syntaxString }),
    ...face("font-lock-constant-face font-lock-number-face", { foreground: c.syntaxNumber }),
    ...face("font-lock-function-name-face font-lock-function-call-face", { foreground: c.syntaxFunction }),
    ...face("font-lock-type-face", { foreground: c.syntaxType }),
    ...face("font-lock-builtin-face font-lock-escape-face", { foreground: c.accent2 }),
    ...face("font-lock-variable-name-face font-lock-variable-use-face", { foreground: c.foreground }),
    ...face("font-lock-operator-face", { foreground: c.accent }),
    ...face("font-lock-punctuation-face", { foreground: c.muted }),
    ...face("font-lock-warning-face", { foreground: c.warning }),
    ...face("diff-added", { foreground: c.success, background: mix(c.background, c.success, 0.15), extend: "t" }),
    ...face("diff-removed", { foreground: c.error, background: mix(c.background, c.error, 0.15), extend: "t" }),
    ...face("diff-header diff-hunk-header", { foreground: c.info, background: c.surface, extend: "t" }),
    ...face("diff-file-header", { foreground: c.foreground, background: c.surface, weight: "bold", extend: "t" }),
    ...face("org-level-1 outline-1", { foreground: c.accent, weight: "bold" }),
    ...face("org-level-2 outline-2", { foreground: c.accent2, weight: "bold" }),
    ...face("org-level-3 outline-3", { foreground: c.accent3, weight: "bold" }),
    ...face("org-block org-code org-verbatim", { foreground: c.syntaxString, background: c.surface }),
    ...face("org-todo", { foreground: c.warning, weight: "bold" }),
    ...face("org-done", { foreground: c.success, weight: "bold" }),
    ...["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"].flatMap((color, i) => [
      ...face(`ansi-color-${color}`, { foreground: c[`ansi${i}`], background: c[`ansi${i}`] }),
      ...face(`ansi-color-bright-${color}`, { foreground: c[`ansi${i + 8}`], background: c[`ansi${i + 8}`] }),
    ]),
  ];
  const about = JSON.stringify(said(name));
  return lines([
    `;;; ${id}-theme.el --- ${said(name)} -*- lexical-binding: t; -*-`,
    "",
    `(deftheme ${id} ${about}`,
    `  :background-mode '${mode} :kind 'color-scheme)`,
    "",
    "(custom-theme-set-faces",
    ` '${id}`,
    ...faces.slice(0, -1),
    `${faces.at(-1)})`,
    "",
    `(provide-theme '${id})`,
    `;;; ${id}-theme.el ends here`,
  ]);
};

/** The ones others fall back to, and those that are white or green until a theme says so. */
const telegram = ({ c, mix }: Ink) => {
  const mine = mix(c.background, c.accent, 0.2);
  const mineChosen = mix(c.background, c.accent, 0.35);
  const quiet = mix(c.foreground, c.muted, 0.5);
  const people = [c.error, c.success, c.warning, c.info, c.accent3, c.ansi5, c.ansi6, c.accent2];
  return {
    windowBg: c.background,
    windowFg: c.foreground,
    windowBgOver: c.hover,
    windowBgRipple: c.elevated,
    windowFgOver: c.foreground,
    windowSubTextFg: c.muted,
    windowSubTextFgOver: quiet,
    windowBoldFg: c.foreground,
    windowBoldFgOver: c.foreground,
    windowBgActive: c.accentFill,
    windowFgActive: c.accentForeground,
    windowActiveTextFg: c.accent,
    windowShadowFg: mix(c.background, "#000000", 0.6),
    windowShadowFgFallback: c.surface,
    shadowFg: clear(mix(c.border, "#000000", 0.3), 0.5),
    imageBg: c.background,
    imageBgTransparent: c.foreground,
    activeButtonBg: c.accentFill,
    activeButtonBgOver: mix(c.accentFill, c.foreground, 0.1),
    activeButtonBgRipple: mix(c.accentFill, c.background, 0.2),
    activeButtonFg: c.accentForeground,
    activeButtonSecondaryFg: c.accentForeground,
    activeLineFg: c.accent,
    activeLineFgError: c.error,
    lightButtonBg: c.background,
    lightButtonBgOver: c.hover,
    lightButtonBgRipple: c.elevated,
    lightButtonFg: c.accent,
    attentionButtonFg: c.error,
    attentionButtonFgOver: c.error,
    attentionButtonBgOver: mix(c.background, c.error, 0.15),
    attentionButtonBgRipple: mix(c.background, c.error, 0.25),
    menuBg: c.elevated,
    menuBgOver: c.hover,
    menuBgRipple: c.selection,
    menuIconFg: c.muted,
    menuIconFgOver: quiet,
    menuSubmenuArrowFg: c.foreground,
    menuFgDisabled: mix(c.elevated, c.muted, 0.5),
    menuSeparatorFg: c.border,
    scrollBarBg: clear(c.muted, 0.4),
    scrollBarBgOver: clear(c.muted, 0.6),
    scrollBg: clear(c.muted, 0.1),
    scrollBgOver: clear(c.muted, 0.2),
    smallCloseIconFg: c.muted,
    smallCloseIconFgOver: c.foreground,
    placeholderFg: c.muted,
    placeholderFgActive: mix(c.muted, c.background, 0.3),
    inputBorderFg: c.border,
    filterInputBorderFg: c.accent,
    filterInputActiveBg: c.input,
    filterInputInactiveBg: c.input,
    checkboxFg: c.muted,
    sliderBgInactive: c.border,
    sliderBgActive: c.accentFill,
    tooltipBg: c.elevated,
    tooltipFg: c.foreground,
    tooltipBorderFg: c.border,
    titleBg: c.surface,
    titleBgActive: c.surface,
    titleShadow: clear(c.border, 0.3),
    titleButtonFg: c.muted,
    titleButtonBgOver: c.hover,
    titleButtonFgOver: c.foreground,
    titleButtonCloseBgOver: c.error,
    titleButtonCloseFgOver: c.background,
    titleFg: c.muted,
    titleFgActive: c.foreground,
    trayCounterBg: c.error,
    trayCounterBgMute: c.muted,
    trayCounterFg: c.background,
    layerBg: clear(mix(c.background, "#000000", 0.5), 0.6),
    boxBg: c.surface,
    boxTextFg: c.foreground,
    boxTextFgGood: c.success,
    secretChatFg: c.success,
    boxTextFgError: c.error,
    boxTitleFg: c.foreground,
    boxTitleAdditionalFg: c.muted,
    contactsBg: c.surface,
    dialogsBg: c.surface,
    dialogsBgOver: c.hover,
    dialogsDraftFg: c.error,
    dialogsSendingIconFg: c.muted,
    dialogsSentIconFg: c.success,
    dialogsSentIconFgOver: c.success,
    dialogsUnreadBg: c.accentFill,
    dialogsUnreadFg: c.accentForeground,
    dialogsUnreadBgMuted: c.border,
    dialogsBgActive: c.accentFill,
    dialogsNameFgActive: c.accentForeground,
    dialogsDateFgActive: c.accentForeground,
    dialogsTextFgActive: c.accentForeground,
    dialogsDraftFgActive: c.accentForeground,
    dialogsSendingIconFgActive: c.accentForeground,
    dialogsSentIconFgActive: c.accentForeground,
    dialogsOnlineBadgeFgActive: c.accentForeground,
    dialogsUnreadBgActive: c.accentForeground,
    dialogsUnreadFgActive: c.accentFill,
    searchedTextMatchBg: c.warning,
    searchedTextMatchFg: c.background,
    searchedTextCurrentMatchBg: c.accent2,
    searchedTextCurrentMatchFg: c.background,
    emojiPanBg: c.surface,
    emojiPanHeaderFg: c.muted,
    emojiIconFg: c.muted,
    historyComposeAreaBg: c.surface,
    historyOutIconFg: c.accent,
    historyOutIconFgSelected: c.accent,
    historySendingOutIconFg: c.muted,
    historySendingInIconFg: c.muted,
    historyCallArrowInFg: c.success,
    historyCallArrowInFgSelected: c.success,
    historyUnreadBarBg: c.elevated,
    historyUnreadBarFg: c.accent,
    historyLinkInFg: c.info,
    historyLinkOutFg: c.info,
    historyScrollBarBg: clear(c.muted, 0.4),
    historyScrollBarBgOver: clear(c.muted, 0.6),
    historyScrollBg: clear(c.muted, 0.1),
    historyScrollBgOver: clear(c.muted, 0.2),
    historyToDownBg: c.elevated,
    historyToDownShadow: clear(c.border, 0.3),
    ...Object.fromEntries(
      people.flatMap((color, i) => [
        [`historyPeer${i + 1}NameFg`, color],
        [`historyPeer${i + 1}UserpicBg`, color],
      ]),
    ),
    historyPeerUserpicFg: c.background,
    msgInBg: c.elevated,
    msgInBgSelected: c.selection,
    msgOutBg: mine,
    msgOutBgSelected: mineChosen,
    msgSelectOverlay: clear(c.accentFill, 0.3),
    msgStickerOverlay: clear(c.accentFill, 0.5),
    msgInServiceFg: c.accent,
    msgInServiceFgSelected: c.accent,
    msgOutServiceFg: c.accent,
    msgOutServiceFgSelected: c.accent,
    msgInShadow: clear(c.border, 0),
    msgInShadowSelected: clear(c.border, 0),
    msgOutShadow: clear(c.border, 0),
    msgOutShadowSelected: clear(c.border, 0),
    msgInDateFg: c.muted,
    msgInDateFgSelected: quiet,
    msgOutDateFg: quiet,
    msgOutDateFgSelected: quiet,
    msgServiceFg: c.foreground,
    msgServiceBg: clear(c.surface, 0.8),
    msgServiceBgSelected: c.selection,
    msgInReplyBarColor: c.accent,
    msgOutReplyBarColor: c.accent,
    msgInMonoFg: c.syntaxString,
    msgOutMonoFg: c.syntaxString,
    msgFileThumbLinkOutFg: c.accent,
    msgFileThumbLinkOutFgSelected: c.accent,
    msgFileInBg: c.accentFill,
    msgFileInBgOver: mix(c.accentFill, c.foreground, 0.1),
    msgFileInBgSelected: c.accentFill,
    msgFileOutBg: c.accentFill,
    msgFileOutBgSelected: c.accentFill,
    historyFileInIconFg: c.accentForeground,
    historyFileInIconFgSelected: c.accentForeground,
    historyFileOutIconFg: c.accentForeground,
    historyFileOutIconFgSelected: c.accentForeground,
    msgWaveformInActive: c.accent,
    msgWaveformInActiveSelected: c.accent,
    msgWaveformInInactive: c.border,
    msgWaveformInInactiveSelected: c.border,
    msgWaveformOutActive: c.accent,
    msgWaveformOutActiveSelected: c.accent,
    msgWaveformOutInactive: c.muted,
    msgWaveformOutInactiveSelected: c.muted,
    toastBg: clear(c.elevated, 0.95),
    toastFg: c.foreground,
    profileStatusFgOver: c.accent,
    sideBarBg: c.surface,
    sideBarBgActive: c.background,
    sideBarBgRipple: c.hover,
    sideBarTextFg: c.muted,
    sideBarTextFgActive: c.accent,
    sideBarIconFg: c.muted,
    sideBarIconFgActive: c.accent,
    sideBarBadgeBg: c.accentFill,
    sideBarBadgeBgMuted: c.border,
    sideBarBadgeFg: c.accentForeground,
  };
};

const xcode = ({ c, mix }: Ink) => {
  const ink = (color: string, alpha = 1) =>
    `${rgb(color).map((part) => +(part / 255).toFixed(6)).join(" ")} ${alpha}`;
  const text = (key: string, value: string) => `\t<key>${key}</key>\n\t<string>${value}</string>`;
  const syntax: Record<string, string> = {
    attribute: c.syntaxFunction,
    character: c.syntaxNumber,
    comment: c.syntaxComment,
    "comment.doc": c.syntaxComment,
    "comment.doc.keyword": c.muted,
    "declaration.other": c.syntaxFunction,
    "declaration.type": c.syntaxType,
    "identifier.class": c.syntaxType,
    "identifier.class.system": c.syntaxType,
    "identifier.constant": c.syntaxNumber,
    "identifier.constant.system": c.syntaxNumber,
    "identifier.function": c.syntaxFunction,
    "identifier.function.system": c.syntaxFunction,
    "identifier.macro": c.accent2,
    "identifier.macro.system": c.accent2,
    "identifier.type": c.syntaxType,
    "identifier.type.system": c.syntaxType,
    "identifier.variable": c.foreground,
    "identifier.variable.system": c.foreground,
    keyword: c.syntaxKeyword,
    mark: c.accent,
    "markup.code": c.syntaxString,
    number: c.syntaxNumber,
    plain: c.foreground,
    preprocessor: c.accent2,
    regex: c.syntaxString,
    "regex.capturename": c.syntaxType,
    "regex.charname": c.syntaxNumber,
    "regex.number": c.syntaxNumber,
    "regex.other": c.muted,
    string: c.syntaxString,
    url: c.info,
  };
  const console = ["DebuggerInput", "DebuggerOutput", "DebuggerPrompt", "ExectuableInput", "ExectuableOutput"];
  const markup: Record<string, [color: string, font: string, size: string]> = {
    Emphasis: [c.foreground, ".AppleSystemUIFontItalic", "10.0"],
    Link: [c.info, ".AppleSystemUIFont", "10.0"],
    Normal: [c.foreground, ".AppleSystemUIFont", "10.0"],
    OtherHeading: [c.muted, ".AppleSystemUIFont", "14.0"],
    PrimaryHeading: [c.foreground, ".AppleSystemUIFont", "24.0"],
    SecondaryHeading: [c.foreground, ".AppleSystemUIFont", "18.0"],
    Strong: [c.foreground, ".AppleSystemUIFontBold", "10.0"],
  };
  const marks = { Analyzer: c.info, Breakpoint: c.accent, Diff: c.muted, DiffConflict: c.error, Error: c.error, RuntimeIssue: c.accent2, Warning: c.warning };
  const mono = "SFMono-Regular - 12.0";
  const inside = (key: string, all: string[]) => `\t<key>${key}</key>\n\t<dict>\n${all.join("\n").replace(/^/gm, "\t")}\n\t</dict>`;
  return lines([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    "<dict>",
    ...console.flatMap((part) => [
      text(`DVTConsole${part}TextColor`, ink(part === "DebuggerPrompt" ? c.accent : c.foreground)),
      text(`DVTConsole${part}TextFont`, mono),
    ]),
    text("DVTConsoleTextBackgroundColor", ink(c.background)),
    text("DVTConsoleTextInsertionPointColor", ink(c.accent)),
    text("DVTConsoleTextSelectionColor", ink(c.selection)),
    "\t<key>DVTFontAndColorVersion</key>\n\t<integer>1</integer>",
    text("DVTMarkupTextBackgroundColor", ink(c.surface)),
    text("DVTMarkupTextBorderColor", ink(c.border)),
    text("DVTMarkupTextCodeFont", "SFMono-Regular - 10.0"),
    text("DVTMarkupTextInlineCodeColor", ink(c.syntaxString)),
    ...Object.entries(markup).flatMap(([part, [color, font, size]]) => [
      text(`DVTMarkupText${part}Color`, ink(color)),
      text(`DVTMarkupText${part}Font`, `${font} - ${size}`),
    ]),
    ...Object.entries(marks).map(([part, color]) => text(`DVTScrollbarMarker${part}Color`, ink(color))),
    text("DVTSourceTextBackground", ink(c.background)),
    text("DVTSourceTextBlockDimBackgroundColor", ink(c.muted)),
    text("DVTSourceTextCurrentLineHighlightColor", ink(mix(c.background, c.foreground, 0.05))),
    text("DVTSourceTextInsertionPointColor", ink(c.accent)),
    text("DVTSourceTextInvisiblesColor", ink(c.border)),
    text("DVTSourceTextSelectionColor", ink(c.selection)),
    inside("DVTSourceTextSyntaxColors", Object.entries(syntax).map(([key, color]) => text(`xcode.syntax.${key}`, ink(color)))),
    inside("DVTSourceTextSyntaxFonts", Object.keys(syntax).filter((key) => !key.startsWith("regex")).map((key) => text(`xcode.syntax.${key}`, mono))),
    "</dict>",
    "</plist>",
  ]);
};

const pi = ({ c, mix }: Ink, { id, mode }: Named) => ({
  $schema: "https://pi.dev/schemas/theme.schema.json",
  name: id,
  appearance: mode,
  colors: {
    accent: c.accent,
    border: c.border,
    borderAccent: c.accent,
    borderMuted: c.border,
    success: c.success,
    error: c.error,
    warning: c.warning,
    muted: c.muted,
    dim: mix(c.muted, c.background, 0.25),
    text: c.foreground,
    thinkingText: c.muted,
    selectedBg: c.selection,
    scrollbarTrack: c.surface,
    scrollbarThumb: c.muted,
    searchMatchBg: mix(c.background, c.warning, 0.4),
    searchMatchText: c.foreground,
    userMessageBg: c.elevated,
    userMessageText: c.foreground,
    customMessageBg: mix(c.background, c.accent, 0.15),
    customMessageText: c.foreground,
    customMessageLabel: c.accent,
    toolPendingBg: c.surface,
    toolSuccessBg: mix(c.background, c.success, 0.12),
    toolErrorBg: mix(c.background, c.error, 0.12),
    toolTitle: c.foreground,
    toolOutput: c.muted,
    mdHeading: c.accent,
    mdLink: c.info,
    mdLinkUrl: c.muted,
    mdCode: c.syntaxString,
    mdCodeBlock: c.foreground,
    mdCodeBlockBorder: c.border,
    mdQuote: c.muted,
    mdQuoteBorder: c.border,
    mdHr: c.border,
    mdListBullet: c.accent,
    toolDiffAdded: c.success,
    toolDiffRemoved: c.error,
    toolDiffContext: c.muted,
    syntaxComment: c.syntaxComment,
    syntaxKeyword: c.syntaxKeyword,
    syntaxFunction: c.syntaxFunction,
    syntaxVariable: c.foreground,
    syntaxString: c.syntaxString,
    syntaxNumber: c.syntaxNumber,
    syntaxType: c.syntaxType,
    syntaxOperator: c.accent,
    syntaxPunctuation: c.muted,
    thinkingOff: c.border,
    thinkingMinimal: mix(c.border, c.accent, 0.2),
    thinkingLow: mix(c.border, c.accent, 0.4),
    thinkingMedium: mix(c.border, c.accent, 0.6),
    thinkingHigh: mix(c.border, c.accent, 0.8),
    thinkingXhigh: c.accent,
    bashMode: c.accent3,
  },
});

/**
 * The numbers Notepad++ gives the parts of a language, by what they are. `5=instre1` also holds
 * the words someone adds there. https://npp-user-manual.org/docs/themes/
 */
const cLike =
  "text 11|keyword 5=instre1|type 16=type1|number 4|string 6 7 13|operator 10|escape 14|comment 1 2 3 15 17 18";
const notepadLanguages: [id: string, name: string, parts: string][] = [
  ["c", "C", `${cLike} 23 24|builtin 9`],
  ["cpp", "C++", `${cLike} 23 24|builtin 9|string 20 25`],
  ["cs", "C#", `${cLike} 23 24|builtin 9`],
  ["java", "Java", cLike],
  ["javascript", "JavaScript (embedded)", "text 41 46|keyword 47=instre1|number 45|string 48 49 53 68|operator 50|escape 52|comment 42 43 44"],
  ["javascript.js", "JavaScript", `${cLike}|builtin 19=instre2|string 20`],
  ["typescript", "TypeScript", `${cLike}|builtin 19|string 20`],
  ["swift", "Swift", `${cLike} 23 24|builtin 9`],
  ["go", "Go", `${cLike} 23 24|builtin 9 19=instre2|string 20`],
  ["rust", "Rust", "text 32 0 17|keyword 6=instre1|type 7=instre2 8=type1 9=type2 10=type3 11=type4 12=type5|number 5|string 13 14 15 21 22 23 24 25|operator 16|function 19|builtin 18|comment 1 2 3 4|error 20"],
  ["python", "Python", "text 0 11 20|keyword 5=instre1|builtin 14=instre2|number 2|string 3 4 6 7 16 17 18 19|type 8|function 9 15|operator 10|comment 1 12"],
  ["ruby", "Ruby", "text 0 11|keyword 5=instre1|number 4|string 6 7 18 24|escape 12 14|type 8 15|function 9|builtin 13 16 17|operator 10|comment 2 3 19|error 1"],
  ["perl", "Perl", "text 0 11 42|keyword 5=instre1|number 4|string 6 7 20 22 23 24 25 26 27 28 29 30|builtin 12 13 14 15 43 54 55 57 61 62 64 65 66|escape 17 18 44|function 40 41|operator 10|comment 2 3 21 31|error 1"],
  ["php", "PHP", "text 118|keyword 121=instre1|number 122|string 119 120|builtin 104 123 126|function 18|operator 127|comment 124 125"],
  ["lua", "Lua", "text 0 11|keyword 5=instre1|function 13=instre2 14=type1 15=type2|number 4|string 6 7 8|builtin 9 20|operator 10|comment 1 2 3"],
  ["html", "HTML", "text 0 21 31|keyword 1=instre1 11|type 3|string 6 7 19 24 25|number 5|escape 10 17|builtin 22=instre2 23|comment 9|error 2 4"],
  ["xml", "XML", "text 0 21 31|keyword 1 11 12 13|type 3 2 4|string 6 7 24 25|number 5|escape 10 17|builtin 22=instre1 23|comment 9"],
  ["css", "CSS", "text 0|keyword 1 12 22|type 2 10 3=instre2 4 18=type3 20=type5|function 6=instre1 7 16|number 8|string 13 14|builtin 11 23|operator 5|comment 9"],
  ["json", "JSON", "text 0|function 4|string 2|number 1|keyword 11=instre1 12=instre2|escape 5 9 10|operator 8|comment 6 7|error 3 13"],
  ["yaml", "YAML", "text 0 7|function 2|keyword 3=instre1 6|number 4|builtin 5|comment 1|error 8"],
  ["toml", "TOML", "text 0 2|function 6|type 5|keyword 3=instre1|number 4 14|string 9 10 11 12|escape 13|operator 8|comment 1|error 7"],
  ["ini", "INI", "text 0 4|type 2|function 5|operator 3|comment 1"],
  ["props", "Properties", "text 0 4|type 2|function 5|operator 3|comment 1"],
  ["sql", "SQL", "keyword 5=instre1|type 16=instre2 19=type3|number 4|string 6 7 24|operator 10|comment 1 2 3"],
  ["bash", "Shell", "text 0 8|keyword 4=instre1|number 3|string 5 6 12 13|builtin 9 10 11|operator 7|comment 2|error 1"],
  ["powershell", "PowerShell", "text 0 7|keyword 8=instre1|function 9=instre2 10=type1 11=type2|builtin 5|number 4|string 2 3 14 15|operator 6|comment 1 13 16=type4"],
  ["batch", "Batch", "text 0|keyword 2=instre1|function 5|type 3|builtin 4 6|operator 7|comment 1 8"],
  ["makefile", "Makefile", "text 0|function 5|builtin 2 3|operator 4|comment 1|error 9"],
  ["cmake", "CMake", "text 0|function 5=instre1|keyword 9 10 11 12|type 6 8=type1|builtin 7 13|number 14|string 2 3 4|comment 1"],
  ["r", "R", "text 0 9|keyword 2=instre1|function 3=instre2 4=type1|number 5|string 6 7 12 13 14|escape 15|operator 8 10 11|comment 1"],
  ["diff", "Diff", "text 0|keyword 2|function 3|builtin 4|error 5|added 6|comment 1"],
];

const notepad = ({ c, mix }: Ink, { name }: Named) => {
  const parts: Record<string, [name: string, color: string]> = {
    text: ["Text", c.foreground],
    keyword: ["Keyword", c.syntaxKeyword],
    type: ["Type", c.syntaxType],
    function: ["Function", c.syntaxFunction],
    builtin: ["Built-in", c.accent2],
    number: ["Number", c.syntaxNumber],
    string: ["String", c.syntaxString],
    escape: ["Escape", c.info],
    operator: ["Operator", c.accent],
    comment: ["Comment", c.syntaxComment],
    added: ["Added", c.success],
    error: ["Error", c.error],
  };
  const hex = (color: string) => color.slice(1, 7).toUpperCase();
  const line = mix(c.background, c.foreground, 0.05);
  const mark = (color: string) => mix(c.background, color, 0.4);
  /** What the window around the text is made of. Notepad++ finds most of it by name. */
  const window: [name: string, id: number, fg?: string, bg?: string][] = [
    ["Indent guideline style", 37, c.border, c.background],
    ["Brace highlight style", 34, c.foreground, c.selection],
    ["Bad brace colour", 35, c.error, c.background],
    ["Current line background colour", 0, undefined, line],
    ["Selected text colour", 0, c.selectionForeground, c.selection],
    ["Multi-selected text color", 0, undefined, mix(c.selection, c.background, 0.3)],
    ["Caret colour", 2069, c.foreground],
    ["Multi-edit carets color", 0, c.accent],
    ["Edge colour", 0, c.border],
    ["Line number margin", 33, c.muted, c.surface],
    ["Bookmark margin", 0, undefined, c.surface],
    ["Change History margin", 0, undefined, c.surface],
    ["Change History modified", 0, c.warning, c.warning],
    ["Change History revert modified", 0, c.accent2, c.accent2],
    ["Change History revert origin", 0, c.info, c.info],
    ["Change History saved", 0, c.success, c.success],
    ["Fold", 0, c.muted, c.background],
    ["Fold active", 0, c.accent],
    ["Fold margin", 0, c.background, c.background],
    ["White space symbol", 0, c.border],
    ["Smart Highlighting", 29, undefined, c.accent],
    ["Find Mark Style", 31, undefined, c.warning],
    ["Find status: Not found", 0, c.error],
    ["Find status: Message", 0, c.info],
    ["Find status: Search end reached", 0, c.success],
    ["Mark Style 1", 25, undefined, c.info],
    ["Mark Style 2", 24, undefined, c.warning],
    ["Mark Style 3", 23, undefined, c.error],
    ["Mark Style 4", 22, undefined, c.success],
    ["Mark Style 5", 21, undefined, c.accent3],
    ["Find matches highlight all", 28, undefined, c.warning],
    ["Tags match highlighting", 27, undefined, c.accent],
    ["Tags attribute", 26, undefined, c.accent2],
    ["Active tab focused indicator", 0, c.accent],
    ["Active tab unfocused indicator", 0, c.muted],
    ["Active tab text", 0, c.foreground],
    ["Inactive tabs", 0, c.muted, c.surface],
    ...[c.warning, c.success, c.info, c.error, c.accent3].flatMap(
      (color, i): [string, number, undefined, string][] => [
        [`Tab color ${i + 1}`, 0, undefined, mark(color)],
        [`Tab color dark mode ${i + 1}`, 0, undefined, mark(color)],
      ],
    ),
    ["URL hovered", 0, c.info],
    ["Document map", 0, c.background, c.foreground],
    ["EOL custom color", 0, c.border],
    ["Non-printing characters custom color", 0, c.muted],
  ];
  const ground = hex(c.background);
  return lines([
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<!-- ${said(name).replace(/--+/g, "-").replace(/[<>&]/g, "")} -->`,
    "<NotepadPlus>",
    "  <LexerStyles>",
    ...notepadLanguages.flatMap(([id, title, all]) => [
      `    <LexerType name="${id}" desc="${title}" ext="">`,
      ...all.split("|").flatMap((group) => {
        const [part, ...ids] = group.split(" ");
        const [label, color] = parts[part];
        return ids.map((one) => {
          const [number, words] = one.split("=");
          return `      <WordsStyle name="${label}" styleID="${number}" fgColor="${hex(color)}" bgColor="${ground}" fontName="" fontStyle="0" fontSize=""${words ? ` keywordClass="${words}"` : ""} />`;
        });
      }),
      "    </LexerType>",
    ]),
    "  </LexerStyles>",
    "  <GlobalStyles>",
    ...(
      [
        ["Default Style", 32],
        ["Global override", 0],
      ] as const
    ).map(
      ([label, id]) =>
        `    <WidgetStyle name="${label}" styleID="${id}" fgColor="${hex(c.foreground)}" bgColor="${ground}" fontName="Consolas" fontStyle="0" fontSize="10" />`,
    ),
    ...window.map(
      ([label, id, fg, bg]) =>
        `    <WidgetStyle name="${label}" styleID="${id}"${fg ? ` fgColor="${hex(fg)}"` : ""}${bg ? ` bgColor="${hex(bg)}"` : ""}${fg && bg ? ' fontName="" fontStyle="0" fontSize=""' : ""} />`,
    ),
    "  </GlobalStyles>",
    "</NotepadPlus>",
  ]);
};

const windowSteps = (app: string, folder: string, reload: string) =>
  ({ file, files }: StepNames): Steps => [
    `Copy ${files} to \`~/.config/${folder}/\``,
    [`Add to \`~/.config/${folder}/config\``, `include ~/.config/${folder}/${file}.conf`],
    "If that file has `client.` lines of its own, take them out",
    [`Reload ${app}`, reload],
  ];

export const moreApps: App[] = [
  {
    id: "fzf",
    name: "fzf",
    category: "Productivity",
    format: "Options file",
    docs: "https://github.com/junegunn/fzf/blob/master/ADVANCED.md#color-themes",
    summary: "The list, the search line, matches, and borders.",
    color: "#ba93c6",
    limitation: "Needs fzf 0.48 or newer.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/fzf/\``,
      [
        "Add to your shell\u2019s settings, like `~/.zshrc`",
        `export FZF_DEFAULT_OPTS_FILE="$HOME/.config/fzf/${file}.fzfrc"`,
      ],
      "If you have that line already, copy what\u2019s in the file into yours",
      "Open a new terminal",
    ],
    each: ({ c }, { id, name, mode }) => {
      const colors = {
        fg: c.foreground,
        bg: c.background,
        hl: c.accent,
        "fg+": c.selectionForeground,
        "bg+": c.selection,
        "hl+": c.accent,
        gutter: c.background,
        query: c.foreground,
        disabled: c.muted,
        info: c.muted,
        border: c.border,
        label: c.foreground,
        prompt: c.accent,
        pointer: c.accent,
        marker: c.success,
        spinner: c.accent2,
        header: c.info,
      };
      const all = Object.entries(colors).map(([key, value]) => `--color='${key}:${value}'`);
      return [[`${id}.fzfrc`, lines([`# ${said(name)}`, `--color=${mode}`, ...all])]];
    },
  },
  {
    id: "delta",
    name: "delta",
    category: "Productivity",
    format: "Git config",
    docs: "https://dandavison.github.io/delta/custom-themes.html",
    summary: "Added and removed lines, line numbers, and file names.",
    color: "#8cb9a9",
    limitation: "The code inside a diff takes its colors from the terminal.",
    steps: ({ slug, file }) => [
      "Copy the file to `~/.config/delta/`",
      [
        "Add to `~/.gitconfig`",
        `[include]\n    path = ~/.config/delta/${slug}.gitconfig\n[delta]\n    features = ${file}`,
      ],
      "If you have a `[delta]` part already, put `features` inside that one",
    ],
    once: (light, dark, { id, name }) => {
      const part = (mode: Appearance, { c, mix }: Ink) => [
        `[delta "${id}-${mode}"]`,
        `    ${mode} = true`,
        "    syntax-theme = ansi",
        ...Object.entries({
          "minus-style": `syntax "${mix(c.background, c.error, 0.15)}"`,
          "minus-emph-style": `syntax "${mix(c.background, c.error, 0.35)}"`,
          "plus-style": `syntax "${mix(c.background, c.success, 0.15)}"`,
          "plus-emph-style": `syntax "${mix(c.background, c.success, 0.35)}"`,
          "line-numbers-minus-style": `"${c.error}"`,
          "line-numbers-plus-style": `"${c.success}"`,
          "line-numbers-zero-style": `"${c.muted}"`,
          "line-numbers-left-style": `"${c.border}"`,
          "line-numbers-right-style": `"${c.border}"`,
          "commit-style": `"${c.warning}" bold`,
          "file-style": `"${c.accent}" bold`,
          "file-decoration-style": `"${c.border}" ul`,
          "hunk-header-style": "file line-number syntax",
          "hunk-header-file-style": `"${c.accent}"`,
          "hunk-header-line-number-style": `"${c.muted}"`,
          "hunk-header-decoration-style": `"${c.border}" box`,
          "whitespace-error-style": `reverse "${c.error}"`,
          "blame-palette": [c.background, c.surface, c.elevated].map((color) => `"${color}"`).join(" "),
          // Git reads a quote as its own, and everything after a # as a comment.
        }).map(([key, value]) => `    ${key} = '${value}'`.replaceAll('"', "").replaceAll("'", '"')),
      ];
      return [[`${id}.gitconfig`, lines([`# ${said(name)}`, ...part("light", light), ...part("dark", dark)])]];
    },
  },
  {
    id: "fish",
    name: "fish",
    category: "Terminals",
    format: ".theme",
    docs: "https://fishshell.com/docs/current/cmds/fish_config.html#theme-files",
    summary: "What you type, suggestions, and the list of completions.",
    color: "#82b4cf",
    limitation: "Light and dark follow the terminal from fish 4.3 on. Older ones show one of them.",
    steps: ({ slug }) => [
      "Copy the file to `~/.config/fish/themes/`",
      ["Add to `~/.config/fish/config.fish`", `fish_config theme choose ${slug}`],
      "Open a new terminal",
    ],
    once: (light, dark, { id, name, mode }) => {
      const part = (title: string, ink: Ink) =>
        `[${title}]\n# preferred_background: ${ink.c.background.slice(1)}\n${fish(ink)}`;
      // Older ones read all three, so the last one counts.
      const unknown = part("unknown", mode === "light" ? light : dark);
      return [[`${id}.theme`, `# name: '${name.replaceAll("'", "\u2019")}'\n\n${part("light", light)}\n${part("dark", dark)}\n${unknown}`]];
    },
  },
  {
    id: "i3",
    name: "i3",
    category: "Desktop",
    format: "i3 config",
    docs: "https://i3wm.org/docs/userguide.html#client_colors",
    summary: "Window borders and titles.",
    color: "#739fc5",
    limitation: "Needs i3 4.20 or newer. The bar has colors of its own.",
    steps: windowSteps("i3", "i3", "i3-msg reload"),
    each: (ink, named) => [[`${named.id}.conf`, windows(ink, named)]],
  },
  {
    id: "sway",
    name: "Sway",
    category: "Desktop",
    format: "Sway config",
    docs: "https://github.com/swaywm/sway/blob/master/sway/sway.5.scd",
    summary: "Window borders and titles.",
    color: "#82b4cf",
    limitation: "The bar has colors of its own.",
    steps: windowSteps("Sway", "sway", "swaymsg reload"),
    each: (ink, named) => [[`${named.id}.conf`, windows(ink, named)]],
  },
  {
    id: "xfce4-terminal",
    name: "Xfce Terminal",
    category: "Terminals",
    format: ".theme",
    docs: "https://docs.xfce.org/apps/terminal/advanced",
    summary: "A preset with all 16 colors, the cursor, and the selection.",
    color: "#96b5cc",
    steps: ({ name, files }) => [
      `Copy ${files} to \`~/.local/share/xfce4/terminal/colorschemes/\``,
      "Open Xfce Terminal again, then **Edit → Preferences → Colors**",
      `Under **Presets**, pick ${name}`,
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.theme`,
        lines([
          "[Scheme]",
          `Name=${name}`,
          `ColorForeground=${c.foreground}`,
          `ColorBackground=${c.background}`,
          `ColorCursor=${c.accentFill}`,
          `ColorCursorForeground=${c.accentForeground}`,
          "ColorCursorUseDefault=FALSE",
          // The names are the other way around: this one is the text.
          `ColorSelection=${c.selectionForeground}`,
          `ColorSelectionBackground=${c.selection}`,
          "ColorSelectionUseDefault=FALSE",
          "ColorBoldUseDefault=TRUE",
          `TabActivityColor=${c.warning}`,
          `ColorPalette=${ansi(c).join(";")}`,
        ]),
      ],
    ],
  },
  {
    id: "tilix",
    name: "Tilix",
    category: "Terminals",
    format: "JSON",
    docs: "https://gnunn1.github.io/tilix-web/manual/colorschemes/",
    summary: "A color scheme with all 16 colors, the cursor, and the selection.",
    color: "#8f9ba8",
    steps: ({ name, files }) => [
      `Copy ${files} to \`~/.config/tilix/schemes/\``,
      "Open Tilix again, then **Preferences** and your profile",
      `Under **Color**, pick ${name}`,
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.json`,
        JSON.stringify(
          {
            name,
            comment: "From ThemeSpace",
            "use-theme-colors": false,
            "foreground-color": c.foreground,
            "background-color": c.background,
            "use-cursor-color": true,
            "cursor-foreground-color": c.accentForeground,
            "cursor-background-color": c.accentFill,
            "use-highlight-color": true,
            "highlight-foreground-color": c.selectionForeground,
            "highlight-background-color": c.selection,
            "use-badge-color": true,
            "badge-color": c.accent,
            palette: ansi(c),
          },
          null,
          2,
        ) + "\n",
      ],
    ],
  },
  {
    id: "codex",
    name: "Codex",
    category: "Editors",
    format: "tmTheme",
    docs: "https://developers.openai.com/codex/cli/features",
    summary: "Code and diffs in the terminal.",
    color: "#8b91a4",
    limitation: "It only takes a theme for code. The rest has the terminal\u2019s colors.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.codex/themes/\``,
      "In Codex, run `/theme`",
      `Pick ${file}`,
    ],
    each: (_, { id, code }) => [[`${id}.tmTheme`, code()]],
  },
  {
    id: "pi",
    name: "Pi",
    category: "Editors",
    format: "JSON",
    docs: "https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/docs/themes.md",
    summary: "Messages, tools, diffs, and code in the terminal.",
    color: "#9298d3",
    steps: ({ slug, file, files, both }) => [
      `Copy ${files} to \`~/.pi/agent/themes/\``,
      "In Pi, run `/reload` and then `/settings`",
      both
        ? `Under **Theme**, pick ${slug}-light for light and ${slug}-dark for dark`
        : `Under **Theme**, pick ${file}`,
    ],
    each: (ink, named) => [[`${named.id}.json`, JSON.stringify(pi(ink, named), null, 2) + "\n"]],
  },
  {
    id: "qbittorrent",
    name: "qBittorrent",
    category: "Productivity",
    format: "JSON",
    docs: "https://github.com/qbittorrent/qBittorrent/wiki/Create-custom-themes-for-qBittorrent",
    summary: "The window, the list of transfers by state, and the log.",
    color: "#739fc5",
    limitation: "Light and dark are both in the file from version 5 on. Older ones show one of them.",
    steps: () => [
      "Put the folder where it can stay",
      "Open **Tools → Preferences → Behavior**",
      "Turn on **Use custom UI Theme** and pick `config.json`",
      "Restart qBittorrent",
    ],
    once: (light, dark, { id }) => [
      [
        `${id}/config.json`,
        JSON.stringify({ colors: qbittorrent(light), "colors.dark": qbittorrent(dark) }, null, 2) + "\n",
      ],
    ],
  },
  {
    id: "dunst",
    name: "Dunst",
    category: "Desktop",
    format: "INI",
    docs: "https://dunst-project.org/documentation/",
    summary: "Notifications by how urgent they are.",
    color: "#cca370",
    steps: ({ file }) => [
      // Dunst passes over the folder until there's a file of the person's own beside it.
      [
        "If you have no `~/.config/dunst/dunstrc` yet, start with Dunst\u2019s own",
        "mkdir -p ~/.config/dunst/dunstrc.d\ncp -n /etc/xdg/dunst/dunstrc ~/.config/dunst/",
      ],
      `Copy \`${file}.conf\` to \`~/.config/dunst/dunstrc.d/\``,
      ["Restart Dunst", "pkill dunst"],
    ],
    each: ({ c }, { id, name }) => [
      [
        `${id}.conf`,
        lines([
          `# ${said(name)}`,
          "[global]",
          `    frame_color = "${c.border}"`,
          "    separator_color = frame",
          `    highlight = "${c.accent}"`,
          "",
          "[urgency_low]",
          `    background = "${c.surface}"`,
          `    foreground = "${c.muted}"`,
          "",
          "[urgency_normal]",
          `    background = "${c.surface}"`,
          `    foreground = "${c.foreground}"`,
          "",
          "[urgency_critical]",
          `    background = "${c.surface}"`,
          `    foreground = "${c.foreground}"`,
          `    frame_color = "${c.error}"`,
        ]),
      ],
    ],
  },
  {
    id: "zathura",
    name: "Zathura",
    category: "Productivity",
    format: "zathurarc",
    docs: "https://pwmt.org/projects/zathura/documentation/",
    summary: "The window around a document, its contents, and search matches.",
    color: "#ce9774",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.config/zathura/\``,
      ["Add to `~/.config/zathura/zathurarc`", `include ${file}`],
      "Open Zathura again",
      "Press [Ctrl] [R] to give the pages the theme\u2019s colors too",
    ],
    each: (ink, { id, name }) => [
      [
        id,
        `# ${said(name)}\n` +
          pairs(
            {
              ...zathura(ink),
              // It covers the words, so they have to show through.
              "highlight-color": faint(ink.c.warning, 0.4),
              "highlight-active-color": faint(ink.c.accent, 0.5),
              "highlight-fg": ink.c.foreground,
            },
            (key, value) => `set ${key} "${value}"`,
          ),
      ],
    ],
  },
  {
    id: "emacs",
    name: "Emacs",
    category: "Editors",
    format: "Emacs Lisp",
    docs: "https://www.gnu.org/software/emacs/manual/html_node/emacs/Custom-Themes.html",
    summary: "The editor, code, diffs, Org, and the terminals inside it.",
    color: "#ba93c6",
    limitation: "Packages may use colors of their own.",
    steps: ({ file, files }) => [
      `Copy ${files} to \`~/.emacs.d/\``,
      ["Add to `~/.emacs.d/init.el`", `(load-theme '${file} t)`],
      "Restart Emacs",
    ],
    each: (ink, named) => [[`${named.id}-theme.el`, emacs(ink, named)]],
  },
  {
    id: "telegram",
    name: "Telegram Desktop",
    category: "Chat & music",
    format: "tdesktop-theme",
    docs: "https://core.telegram.org/themes",
    summary: "Chats, the list of chats, menus, and settings.",
    color: "#739fc5",
    limitation: "Calls and the photo viewer keep their own dark look.",
    steps: ({ file, both }) => [
      `Send \`${file}.tdesktop-theme\` to **Saved Messages**`,
      "Click it there and choose **Apply this theme**",
      "Choose **Keep changes**",
      ...(both ? ["Do the same with the light file when you want that one"] : []),
    ],
    each: (ink, { id, name }) => [
      [
        `${id}.tdesktop-theme`,
        `// ${said(name)}\n${pairs(telegram(ink), (key, value) => `${key}: ${value};`)}`,
      ],
    ],
  },
  {
    id: "xcode",
    name: "Xcode",
    category: "Editors",
    format: "xccolortheme",
    docs: "https://developer.apple.com/documentation/xcode/configuring-the-xcode-project-window",
    summary: "The editor, the console, and Markdown.",
    color: "#578dcc",
    limitation: "A theme sets the code font too. This one has Apple\u2019s, at size 12.",
    steps: ({ name, files }) => [
      `Copy ${files} to \`~/Library/Developer/Xcode/UserData/FontAndColorThemes/\``,
      "Restart Xcode and open **Settings → Themes**",
      `Pick ${name}`,
    ],
    // Xcode lists a theme by its file's name.
    each: (ink, { name }) => [[`${name.replace(/[/\\:*?"<>|]/g, "")}.xccolortheme`, xcode(ink)]],
  },
  {
    id: "notepad-plus-plus",
    name: "Notepad++",
    category: "Editors",
    format: "Notepad++ theme",
    docs: "https://npp-user-manual.org/docs/themes/",
    summary: "The editor, its margins, search marks, tabs, and the common languages.",
    color: "#a0c080",
    limitation: "Other languages are in one color. A theme sets the font too: Consolas, at size 10.",
    steps: ({ name, files, mode }) => [
      `Copy ${files} to \`%AppData%\\Notepad++\\themes\\\``,
      `Restart Notepad++ and pick **${mode === "dark" ? "Dark" : "Light"} mode** in **Settings \u2192 Preferences \u2192 Dark Mode**`,
      `Open **Settings \u2192 Style Configurator** and pick ${name}`,
      "Choose **Save & Close**",
    ],
    // Notepad++ lists a theme by its file’s name.
    each: (ink, named) => [[`${named.name.replace(/[/\\:*?"<>|]/g, "")}.xml`, notepad(ink, named)]],
  },
];
