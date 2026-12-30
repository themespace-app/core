//! The egui panel in a web page, drawn on its `<canvas>`. `?online` turns that on.
use eframe::{
    WebOptions, WebRunner,
    egui::{self, CentralPanel, Frame, Margin, ScrollArea, Ui},
};
use themespace_egui::{AppearancePanel, apply, themespace::Settings};
use wasm_bindgen::JsCast as _;

struct Page {
    settings: Settings,
    panel: AppearancePanel,
}

impl Page {
    fn new(cc: &eframe::CreationContext<'_>, online: bool) -> Self {
        let settings: Settings = cc
            .storage
            .and_then(|s| serde_json::from_str(&s.get_string("appearance")?).ok())
            .unwrap_or_default();
        // egui's own font has no bold. This one has weights, which the panel uses.
        let mut fonts = egui::FontDefinitions::empty();
        let inter = include_bytes!("../../../themespace-egui/examples/fonts/Inter.ttf");
        let inter = egui::FontData::from_static(inter);
        fonts.font_data.insert("Inter".to_owned(), inter.into());
        for family in [egui::FontFamily::Proportional, egui::FontFamily::Monospace] {
            fonts.families.insert(family, vec!["Inter".to_owned()]);
        }
        cc.egui_ctx.set_fonts(fonts);
        apply(&cc.egui_ctx, &settings);
        let mut panel = AppearancePanel::default();
        panel.online = online;
        panel.app_name = "Notebook".to_owned();
        Self { settings, panel }
    }
}

impl eframe::App for Page {
    fn ui(&mut self, ui: &mut Ui, _: &mut eframe::Frame) {
        let back = ui.visuals().panel_fill;
        CentralPanel::default()
            .frame(Frame::new().fill(back))
            .show(ui, |ui| {
                ScrollArea::vertical().auto_shrink(false).show(ui, |ui| {
                    Frame::new().inner_margin(Margin::same(24)).show(ui, |ui| {
                        self.panel.show(ui, &mut self.settings);
                    });
                });
            });
        self.panel.show_editor(ui, &mut self.settings);
    }
    fn save(&mut self, storage: &mut dyn eframe::Storage) {
        storage.set_string("appearance", serde_json::to_string(&self.settings).unwrap());
    }
}

fn main() {
    let window = web_sys::window().unwrap();
    let online = window
        .location()
        .search()
        .is_ok_and(|s| s.contains("online"));
    let canvas = window.document().unwrap().query_selector("canvas").unwrap();
    let canvas = canvas.expect("a <canvas>").unchecked_into();
    wasm_bindgen_futures::spawn_local(async move {
        let app = Box::new(move |cc: &eframe::CreationContext<'_>| {
            Ok(Box::new(Page::new(cc, online)) as Box<dyn eframe::App>)
        });
        let runner = WebRunner::new();
        let started = runner.start(canvas, WebOptions::default(), app);
        started.await.expect("the panel to start");
    });
}
