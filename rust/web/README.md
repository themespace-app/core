# The Rust panels in a web page

Two small apps that show nothing but the [egui](../themespace-egui) and
[GPUI](../themespace-gpui) panels, so the website can let people try the real ones.
`./build.sh <folder>` writes each as a JavaScript file and a packed WebAssembly file, which
the website keeps in `web/public/panels`. Build them again after changing a panel.

`?online` in the page's address turns that on. The egui one draws on the page's
`<canvas>`, and the GPUI one makes its own.
