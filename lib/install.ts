import { moreApps } from "./more-apps.js";
import { slugify, type Theme } from "./theme.js";

/**
 * One thing to do. In `text`, `code`, **a menu** and [Key] are marked like that.
 * `code` is a line to paste, or a command when it says so.
 */
export type InstallStep = { text: string; code?: string };

/** What a step can name: the theme's files and how the app will call them. */
export type StepNames = {
  /** `tokyo-night`, which every file starts with. */
  slug: string;
  /** `tokyo-night-dark`, for the side the theme shows first. */
  file: string;
  /** `Tokyo Night dark`, as the app lists it. */
  name: string;
  mode: string;
  both: boolean;
  /** "the file", or "both files" when each side has its own. */
  files: string;
};
export type Steps = (string | [text: string, code: string])[];

const reload = (app: string) => `Restart ${app}`;

/** A theme for VS Code, or an app that’s made from it. */
const extension = (app: string, name: string): Steps => [
  [
    "Run in the theme\u2019s folder",
    "npx @vscode/vsce package --allow-missing-repository --skip-license",
  ],
  `In ${app}, open the command palette`,
  "Choose **Extensions: Install from VSIX** and pick the new file",
  `Choose **Preferences: Color Theme** and pick ${name}`,
];

/** What to do with a target's files once they're downloaded, a thing at a time. */
const steps: Record<string, (names: StepNames) => Steps> = {
  ...Object.fromEntries(moreApps.map(({ id, steps }) => [id, steps])),
  css: ({ mode }) => [
    ["Import it once, in your stylesheet", '@import "./theme.css";'],
    ["Say which side to show, on the page", `<html data-theme="${mode}">`],
    ["Use its colors", "background: var(--ts-background);"],
  ],
  scss: ({ mode }) => [
    ["Load it where you need it", '@use "./theme" as theme;'],
    [
      "Write its colors out as CSS variables",
      `:root { @include theme.emit("${mode}"); }`,
    ],
  ],
  tailwind: () => [
    [
      "Import it after Tailwind",
      '@import "tailwindcss";\n@import "./theme.css";',
    ],
    "Use it in classes, like `bg-primary` and `rounded-lg`",
    "For the dark side, put `.dark` on the page",
  ],
  shadcn: () => [
    [
      "Import it in your global stylesheet, after Tailwind",
      '@import "tailwindcss";\n@import "./theme.css";',
    ],
    "Take out the colors that were there, in `:root` and `.dark`",
    "For the dark side, put `.dark` on the page",
  ],
  tokens: ({ both }) => [
    "Open a design tool that reads DTCG tokens, version 2025.10",
    both
      ? "Import both files. Light and dark are a set each."
      : "Import the file as a set",
  ],
  ghostty: ({ slug, file, both, files }) => [
    `Copy ${files} to \`~/.config/ghostty/themes/\``,
    [
      "Add to `~/.config/ghostty/config`",
      `theme = ${both ? `light:${slug}-light,dark:${slug}-dark` : file}`,
    ],
    "Reload the config with [Ctrl] [Shift] [,], or [Cmd] [Shift] [,] on a Mac",
  ],
  kitty: ({ file, files }) => [
    `Copy ${files} to \`~/.config/kitty/\``,
    ["Add to `kitty.conf`", `include ${file}.conf`],
    "Reload the config with [Ctrl] [Shift] [F5]",
  ],
  alacritty: ({ file, files }) => [
    `Copy ${files} to \`~/.config/alacritty/\``,
    [
      "Add to `alacritty.toml`",
      `[general]\nimport = ["~/.config/alacritty/${file}.toml"]`,
    ],
    "If you have an `import` line already, add it to that list",
  ],
  wezterm: ({ name, files }) => [
    `Copy ${files} to \`~/.config/wezterm/colors/\``,
    [
      "Add to `wezterm.lua`, just before `return config`",
      `config.color_scheme = "${name}"`,
    ],
  ],
  "windows-terminal": ({ name }) => [
    "Open **Settings → Open JSON file**",
    'Paste what\u2019s in the file into the list called `"schemes"`, and save',
    "Open **Settings → your profile → Appearance**",
    `Under **Color scheme**, pick ${name}`,
  ],
  iterm2: ({ file }) => [
    "Open **Settings → Profiles → Colors**",
    "Open **Color Presets** and choose **Import**",
    "Pick the file",
    `Open **Color Presets** again and choose ${file}`,
  ],
  warp: ({ name, files }) => [
    `On a Mac, copy ${files} to \`~/.warp/themes/\``,
    "On Linux, use `~/.local/share/warp-terminal/themes/` instead",
    "Open **Settings → Appearance**",
    `Pick ${name}`,
  ],
  foot: ({ file, files }) => [
    `Copy ${files} to \`~/.config/foot/\``,
    [
      "Add to the top of `foot.ini`, above any `[section]`",
      `include=~/.config/foot/${file}.ini`,
    ],
    "Open a new foot window",
  ],
  termux: ({ mode }) => [
    "Keep a copy of `~/.termux/colors.properties`, if you have one",
    `Copy \`${mode}/colors.properties\` to \`~/.termux/\``,
    ["Run", "termux-reload-settings"],
  ],
  xresources: ({ file }) => [
    `Copy what\u2019s in \`${file}.Xresources\` to the end of \`~/.Xresources\``,
    ["Run", "xrdb -merge ~/.Xresources"],
    "Open a new terminal",
  ],
  vscode: ({ name }) => extension("VS Code", name),
  zed: ({ name }) => [
    "Copy the file to `~/.config/zed/themes/`",
    "In Zed, open the command palette and choose **theme selector: toggle**",
    `Pick ${name}`,
  ],
  neovim: ({ file, files }) => [
    `Copy ${files} to \`~/.config/nvim/colors/\``,
    ["Add to `init.lua`", `vim.cmd.colorscheme("${file}")`],
    reload("Neovim"),
  ],
  helix: ({ file, files }) => [
    `Copy ${files} to \`~/.config/helix/themes/\``,
    ["Add to the top of `config.toml`", `theme = "${file}"`],
    reload("Helix"),
  ],
  sublime: ({ file, files }) => [
    "Open **Preferences → Browse Packages**",
    `Copy ${files} into the \`User\` folder`,
    "Open the command palette and choose **UI: Select Color Scheme**",
    `Pick ${file}`,
  ],
  spicetify: ({ slug, mode }) => [
    "Install Spicetify first",
    `Copy the files to \`~/.config/spicetify/Themes/${slug}/\``,
    [
      "Run",
      `spicetify config current_theme ${slug} color_scheme ${mode}\nspicetify apply`,
    ],
  ],
  betterdiscord: ({ files }) => [
    "Install BetterDiscord first",
    "In Discord, open **Settings → Themes**",
    `Click **Open Themes Folder** and copy ${files} into it`,
    "Turn the theme on",
  ],
  vencord: ({ files }) => [
    "In Discord, open **Settings → Vencord → Themes**",
    `Click **Open Themes Folder** and copy ${files} into it`,
    "Under **Local Themes**, turn it on",
  ],
  firefox: ({ mode }) => [
    "Open `about:debugging` and choose **This Firefox**",
    "Click **Load Temporary Add-on**",
    `Pick \`${mode}/manifest.json\``,
    "It stays until Firefox closes. To keep it, Mozilla has to sign it.",
  ],
  chromium: ({ mode }) => [
    "Open `chrome://extensions`",
    "Turn on **Developer mode**",
    `Click **Load unpacked** and pick the \`${mode}\` folder`,
  ],
  "microsoft-edge": ({ mode }) => [
    "Open `edge://extensions`",
    "Turn on **Developer mode**",
    `Click **Load unpacked** and pick the \`${mode}\` folder`,
  ],
  obsidian: ({ slug }) => [
    `In your vault, make the folder \`.obsidian/themes/${slug}/\``,
    "Copy the files into it",
    "Restart Obsidian",
    "Open **Settings → Appearance** and pick the theme",
  ],
  vivaldi: ({ mode }) => [
    `Make a ZIP of \`${mode}/settings.json\``,
    "Open **Settings → Themes**",
    "Click **Open Theme** and pick the ZIP",
  ],
  zen: ({ mode }) => [
    "Open `about:config`",
    "Turn on `toolkit.legacyUserProfileCustomizations.stylesheets`",
    "Open `about:support`, and from there your **Profile Directory**",
    `Copy the \`${mode}\` files into a folder there called \`chrome\``,
    reload("Zen"),
  ],
  stylus: () => [
    "Install the Stylus extension first",
    "In its manager, tick **as Usercss** and click **Write new style**",
    "Paste what\u2019s in the file, and save",
    "To choose which sites it\u2019s for, edit its `@-moz-document` line",
  ],
  konsole: ({ name, files }) => [
    `Copy ${files} to \`~/.local/share/konsole/\``,
    "Open **Settings → Edit Current Profile → Appearance**",
    `Pick ${name}`,
  ],
  qterminal: ({ name, file }) => [
    [
      "Run in the folder with the files",
      `sudo cp ${file}.colorscheme /usr/share/qtermwidget6/color-schemes/`,
    ],
    "Open QTerminal again, then **File → Preferences → Appearance**",
    `Pick ${name} under **Color scheme**`,
  ],
  "gnome-terminal": ({ name, mode }) => [
    ["Run in the theme\u2019s folder", `bash ${mode}/install.sh`],
    "Open **Preferences** in GNOME Terminal",
    `Pick the profile ${name}`,
  ],
  "t3-code": ({ slug }) => [
    `Copy \`${slug}.json\` to \`~/.t3/userdata/themes/\``,
    "Open **Settings → Appearance**",
    "Pick the theme",
  ],
  gitcomet: () => [
    "On Linux, copy the file to `~/.local/share/gitcomet/themes/`",
    "On a Mac, use `~/Library/Application Support/gitcomet/themes/`",
    "On Windows, use `%LOCALAPPDATA%\\gitcomet\\themes\\`",
    "Open **Settings → Appearance** and pick the theme",
  ],
  smartgit: ({ files }) => [
    "Open **Help → About SmartGit** to find your settings folder",
    `Copy ${files} into it`,
    reload("SmartGit"),
  ],
  slack: () => [
    "Open the file and copy the line of four colors",
    "In Slack, open **Preferences → Appearance**",
    "Under **Custom theme**, click **Import** and paste it",
  ],
  gtk: ({ mode }) => [
    "Keep a copy of any `gtk.css` you have",
    `Copy \`${mode}/gtk-4.0/gtk.css\` to \`~/.config/gtk-4.0/\``,
    `Copy \`${mode}/gtk-3.0/gtk.css\` to \`~/.config/gtk-3.0/\``,
    "Close your apps and open them again",
  ],
  kde: ({ name, files }) => [
    `Copy ${files} to \`~/.local/share/color-schemes/\``,
    "Open **System Settings → Colors & Themes → Colors**",
    `Pick ${name}`,
  ],
  krita: ({ name, files }) => [
    "In Krita, open **Settings → Manage Resources** and click **Open Resource Folder**",
    `Make a folder called \`color-schemes\` there and copy ${files} into it`,
    `Open Krita again, then pick ${name} under **Settings → Themes**`,
  ],
  waybar: ({ mode }) => [
    `Copy \`colors-${mode}.css\` to \`~/.config/waybar/\``,
    ["Add to the top of your `style.css`", `@import "colors-${mode}.css";`],
    "No `style.css` yet? Copy that one too",
    reload("Waybar"),
  ],
  rofi: ({ file, files }) => [
    `Copy ${files} to \`~/.config/rofi/themes/\``,
    ["Add to `~/.config/rofi/config.rasi`", `@theme "${file}"`],
  ],
  jetbrains: ({ name }) => [
    "Open **Settings → Editor → Color Scheme**",
    "Click the gear and choose **Import Scheme**",
    "Pick the file",
    `Choose ${name} as the scheme`,
  ],
  bat: ({ file }) => [
    [
      "Run in the folder with the file",
      `mkdir -p "$(bat --config-dir)/themes"\ncp ${file}.tmTheme "$(bat --config-dir)/themes/"\nbat cache --build`,
    ],
    ["Add to the file that `bat --config-file` names", `--theme="${file}"`],
  ],
  tmux: ({ file, files }) => [
    `Copy ${files} to \`~/.config/tmux/themes/\``,
    ["Add to `~/.tmux.conf`", `source-file ~/.config/tmux/themes/${file}.conf`],
    ["Run", "tmux source-file ~/.tmux.conf"],
  ],
  zellij: ({ file, files }) => [
    `Copy ${files} to \`~/.config/zellij/themes/\``,
    ["Add to `~/.config/zellij/config.kdl`", `theme "${file}"`],
  ],
  starship: ({ slug, mode }) => [
    "Open `~/.config/starship.toml`",
    ["Add to the top", `palette = "${slug.replaceAll("-", "_")}_${mode}"`],
    `Copy the file\u2019s \`[palettes]\` part to the end`,
  ],
  btop: ({ file, files }) => [
    `Copy ${files} to \`~/.config/btop/themes/\``,
    "In btop, press [Esc] and choose **Options**",
    `Under **Color theme**, pick ${file}`,
  ],
  lazygit: () => [
    "Open `~/.config/lazygit/config.yml`",
    "Copy what\u2019s in the file into it",
    "If you have a `gui` part already, put `theme` inside that one",
    reload("Lazygit"),
  ],
  hyprland: ({ file, files }) => [
    `Copy ${files} to \`~/.config/hypr/themes/\``,
    [
      "Add to `~/.config/hypr/hyprland.conf`",
      `source = ~/.config/hypr/themes/${file}.conf`,
    ],
  ],
  cursor: ({ name }) => extension("Cursor", name),
  vscodium: ({ name }) => extension("VSCodium", name),
  vim: ({ slug }) => [
    "Copy the file to `~/.vim/colors/`",
    ["Add to `~/.vimrc`", `colorscheme ${slug}`],
    reload("Vim"),
  ],
  micro: ({ file, files }) => [
    `Copy ${files} to \`~/.config/micro/colorschemes/\``,
    "In micro, press [Ctrl] [E]",
    ["Run", `set colorscheme ${file}`],
  ],
  "gnome-text-editor": ({ name, files }) => [
    `Copy ${files} to \`~/.local/share/gtksourceview-5/styles/\``,
    "Open Text Editor again, then its menu and **Preferences**",
    `Pick ${name}`,
  ],
  "gnome-builder": ({ name, files }) => [
    `Copy ${files} to \`~/.local/share/gtksourceview-5/styles/\``,
    "Open Builder again, then its menu and **Preferences → Appearance**",
    `Pick ${name}`,
  ],
  mousepad: ({ name, files }) => [
    `Copy ${files} to \`~/.local/share/gtksourceview-4/styles/\``,
    "Open Mousepad again, then **View → Color Scheme**",
    `Pick ${name}`,
  ],
  xed: ({ name, files }) => [
    "In Xed, open **Edit → Preferences → Theme**",
    `Click **Add** and pick ${files}`,
    `Pick ${name}`,
  ],
  gedit: ({ name, files }) => [
    `Copy ${files} to \`~/.local/share/libgedit-gtksourceview-300/styles/\``,
    "Open gedit again, then **Preferences → Font & Colors**",
    `Pick ${name}`,
  ],
  claude: ({ name, files }) => [
    `Copy ${files} to \`~/.claude/themes/\``,
    "In Claude Code, run `/theme`",
    `Pick ${name}`,
    "If it isn\u2019t listed, restart Claude Code once",
  ],
  opencode: ({ slug }) => [
    "Copy the file to `~/.config/opencode/themes/`",
    "Restart OpenCode and open its theme list, in settings or with `/themes`",
    `Pick ${slug}`,
  ],
  yazi: ({ slug, both, file }) => [
    `Copy ${both ? "both folders" : "the folder"} to \`~/.config/yazi/flavors/\``,
    [
      "Add to `~/.config/yazi/theme.toml`",
      both
        ? `[flavor]\nlight = "${slug}-light"\ndark = "${slug}-dark"`
        : `[flavor]\nlight = "${file}"\ndark = "${file}"`,
    ],
    reload("Yazi"),
  ],
  gitui: ({ mode }) => [
    "Keep a copy of `~/.config/gitui/theme.ron`, if you have one",
    `Copy the two files in \`${mode}\` to \`~/.config/gitui/\``,
    reload("GitUI"),
  ],
  lazydocker: ({ file }) => [
    "In lazydocker, click the project at the top left and press [O]",
    `Copy what\u2019s in \`${file}.yml\` into the file that opens`,
    "If you have a `gui` part already, put `theme` inside that one",
    reload("lazydocker"),
  ],
  k9s: ({ file, files }) => [
    "Run `k9s info` to see where its files are",
    `Copy ${files} to the skins folder it names`,
    ["Add to the configuration file it names", `k9s:\n  ui:\n    skin: ${file}`],
    "If you have a `k9s` part already, put `ui` inside that one",
  ],
  cava: ({ file }) => [
    "Open `~/.config/cava/config`",
    `Replace its \`[color]\` part with what\u2019s in \`${file}.ini\``,
    "In cava, press [C]",
  ],
  eza: ({ file }) => [
    `Copy \`${file}.yml\` to \`~/.config/eza/\` and name it \`theme.yml\``,
    [
      "Add to your shell\u2019s settings, like `~/.zshrc`",
      'export EZA_CONFIG_DIR="$HOME/.config/eza"',
    ],
    "Open a new terminal",
  ],
  vesktop: ({ files }) => [
    "In Vesktop, open **Settings → Vencord → Themes**",
    `Click **Open Themes Folder** and copy ${files} into it`,
    "Under **Local Themes**, turn it on",
  ],
};

/** What to do with a theme's files for one target, with their real names. */
export function installSteps(target: string, theme: Theme): InstallStep[] {
  const mode = theme.modes[theme.defaultAppearance]
      ? theme.defaultAppearance
      : Object.keys(theme.modes)[0],
    slug = slugify(theme.name),
    both = !!theme.modes.light && !!theme.modes.dark;
  const write = steps[target];
  if (!write) throw new Error(`No install steps for ${target}.`);
  const made = write({
    slug,
    file: `${slug}-${mode}`,
    name: `${theme.name} ${mode}`,
    mode,
    both,
    files: both ? "both files" : "the file",
  }).map((step) =>
    typeof step === "string"
      ? { text: step }
      : { text: step[0], code: step[1] },
  );
  const said = JSON.stringify(made),
    other = mode === "dark" ? "light" : "dark",
    // As a word of its own: "syntax-highlighting" says nothing about light.
    says = (word: string) => new RegExp(`(?<![a-z])${word}(?![a-z])`).test(said);
  // A web page shows both, and its steps say how.
  const isPage = ["css", "scss", "tailwind", "shadcn"].includes(target);
  if (both && !isPage && says(mode) && !says(other))
    made.push({ text: `For ${other}, use \`${other}\` instead of \`${mode}\` in these steps` });
  return made;
}
