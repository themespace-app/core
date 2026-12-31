# @themespace/electron

Connects an Electron app's ThemeSpace panel to the person's other apps. The themes they make
or add are in all of them, and from ThemeSpace Hub they can change this app's theme, alone or
together with others. It's on until someone turns it off in the panel. Nothing leaves the
computer, and the hub itself doesn't have to be there.

Not on npm yet. Build it here with `npm run build`, which needs Rust.

At the top of the main process, before the app is ready:

```js
import { connect } from "@themespace/electron";

connect({ name: "Notebook" });
```

The [web panel](../../js) finds it by itself and gains a "ThemeSpace Hub" row. To leave that
out, don't call `connect`, or make the panel's store with `hub: false`.

It also keeps Chromium from handing its color management to a Wayland desktop. GNOME for one
would show dark colors lighter than your theme's, and than in other apps. That gives up HDR
there, so an app for photos or video may want it back: `connect({ exactColors: false })`.
If you turn off Chromium features of your own with `disable-features`, do it before `connect`,
which adds to them.

Only your app's own pages can use it, not a website that's open in a window. If your app is
itself loaded from the web, say so: `connect({ allow: (address) => new URL(address).origin ===
"https://notebook.example" })`.

It has a native part, so if you bundle the main process, keep this package out of the bundle,
as you would any native module. It works on Linux; on Windows and macOS `connect` does nothing
yet, and the row isn't there.
