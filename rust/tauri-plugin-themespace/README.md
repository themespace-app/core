# tauri-plugin-themespace

Connects a Tauri app's ThemeSpace panel to the person's other apps. The themes they make or
add are in all of them, and from ThemeSpace Hub they can change this app's theme, alone or
together with others. It's on until someone turns it off in the panel. Nothing leaves the
computer, and the hub itself doesn't have to be there.

Not on crates.io yet. Add it from this repository:

```toml
[dependencies]
tauri-plugin-themespace = { git = "https://github.com/themespace-app/core" }
```

```rust,ignore
tauri::Builder::default()
    .plugin(tauri_plugin_themespace::init())
```

Let your window use it, in `capabilities/default.json`:

```json
"permissions": ["core:default", "themespace:default"]
```

The [web panel](../../js) finds it by itself and gains a "ThemeSpace Hub" row. To leave that
out, leave out the plugin, or make the panel's store with `hub: false`.

People's other apps call yours by its `productName`. It works on Linux; on Windows and macOS
the plugin does nothing yet, and the row isn't there.
