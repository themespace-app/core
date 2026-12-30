//! The GPUI panel in a web page, which it fills. `?online` turns that on.
use gpui_kit::{
    App, AppContext as _, Context, Entity, InteractiveElement as _, IntoElement,
    ParentElement as _, Render, StatefulInteractiveElement as _, Styled as _, Window,
    WindowOptions,
    component::{ActiveTheme as _, Root, Theme},
    div,
};
use themespace_gpui::{AppearancePanel, Changed, apply, follow_system, settings, themespace};

const KEPT: &str = "themespace-gpui";

struct Page(Entity<AppearancePanel>);

impl Render for Page {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let editor = AppearancePanel::over_every_page(&self.0, window, cx);
        div()
            .size_full()
            .bg(cx.theme().background)
            .text_color(cx.theme().foreground)
            .child(
                div()
                    .id("page")
                    .size_full()
                    .overflow_y_scroll()
                    .p_6()
                    .child(self.0.clone()),
            )
            .child(editor)
    }
}

fn storage() -> Option<web_sys::Storage> {
    web_sys::window()?.local_storage().ok()?
}

fn main() {
    gpui_kit::platform::web_init();
    let place = web_sys::window().unwrap().location().search();
    let online = place.is_ok_and(|s| s.contains("online"));
    gpui_kit::application()
        .with_assets(gpui_kit::assets::Assets::default())
        .run(move |cx: &mut App| {
            gpui_kit::init(cx);
            // A web page can't see the computer's own fonts.
            // GPUI doesn't use the weights in one file.
            let inter: [&[u8]; 3] = [
                include_bytes!("../../../themespace-egui/examples/fonts/Inter.ttf"),
                include_bytes!("../fonts/Inter-Medium.ttf"),
                include_bytes!("../fonts/Inter-SemiBold.ttf"),
            ];
            let added = cx.text_system().add_fonts(inter.map(Into::into).into());
            added.expect("a font that can be read");
            let look = Theme::global_mut(cx);
            look.font_family = "Inter".into();
            look.mono_font_family = "Inter".into();
            let kept = storage().and_then(|s| s.get_item(KEPT).ok()?);
            let kept = kept.and_then(|text| serde_json::from_str(&text).ok());
            apply(kept.unwrap_or_else(themespace::Settings::default), cx);
            cx.open_window(WindowOptions::default(), move |window, cx| {
                follow_system(window, cx);
                let panel = cx.new(|cx| {
                    let mut panel = AppearancePanel::new(window, cx);
                    panel.online = online;
                    panel.app_name = "Notebook".to_owned();
                    panel
                });
                cx.subscribe(&panel, |_, _: &Changed, cx| {
                    let text = serde_json::to_string(settings(cx)).unwrap();
                    if let Some(storage) = storage() {
                        let _ = storage.set_item(KEPT, &text);
                    }
                })
                .detach();
                let page = cx.new(|_| Page(panel));
                cx.new(|cx| Root::new(page, window, cx))
            })
            .detach();
        });
}
