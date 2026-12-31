//! Sharing themes with the other apps on this computer.
use std::{
    sync::{Arc, Weak},
    thread,
    time::Duration,
};

use themespace::hub::{Link, Pair};

use super::*;

/// Between looks at the folder.
const LOOK: Duration = Duration::from_millis(500);

#[derive(Clone, Debug, Default)]
pub(super) struct Sharing {
    link: Option<Link>,
    /// What the hub's window has on this app before someone accepts it.
    pub waiting: Option<Pair>,
    /// Dropping it stops the thread that wakes the app.
    awake: Option<Arc<()>>,
}

/// What someone did in the row.
enum Did {
    Open,
    Turn(bool),
    Settle(String, Keep),
}

/// Wakes the app when another one shares something, even while nobody uses it.
fn watch(mut hub: Hub, ctx: egui::Context) -> Arc<()> {
    let awake = Arc::new(());
    let wanted: Weak<()> = Arc::downgrade(&awake);
    thread::spawn(move || {
        while wanted.strong_count() > 0 {
            if hub.glance() {
                ctx.request_repaint();
            }
            thread::sleep(LOOK);
        }
    });
    awake
}

impl AppearancePanel {
    pub(super) fn offers_sharing(&self) -> bool {
        self.hub.is_some() && self.themes && self.library
    }

    fn link(&mut self) -> Option<&mut Link> {
        let folder = self.hub.as_ref()?;
        let name = &self.app_name;
        let link = &mut self.sharing.link;
        Some(link.get_or_insert_with(|| {
            let mut link = Link::new(Hub::new(folder, name));
            link.starts = self.themes && self.library;
            link
        }))
    }

    /// Shares what changed here, and takes in what other apps changed.
    pub(super) fn hear(&mut self, ui: &Ui, settings: &mut Settings) {
        self.sharing.waiting = None;
        let Some(link) = self.link() else {
            return;
        };
        let problem = link.hear(settings);
        // After that, so what's accepted is saved before it stops waiting.
        let waiting = link.waiting(settings);
        let hub = link.hub().clone();
        self.sharing.waiting = waiting;
        if !settings.is_shared() {
            self.sharing.awake = None;
        } else if self.sharing.awake.is_none() {
            self.sharing.awake = Some(watch(hub, ui.ctx().clone()));
        }
        if let Some(problem) = problem {
            self.message = Some(Message::Problem(problem));
        }
    }

    pub(super) fn hub_card(&mut self, ui: &mut Ui, settings: &mut Settings, colors: &Colors) {
        let Some(status) = self.link().map(|link| link.status(settings)) else {
            return;
        };
        let mut did = None;
        look::card(ui).show(ui, |ui| {
            ui.spacing_mut().item_spacing.y = 0.0;
            let size = vec2(ui.available_width(), 58.0);
            let (rect, _) = ui.allocate_exact_size(size, Sense::hover());
            let inside = rect.shrink2(vec2(16.0, 10.0));
            ui.scope_builder(UiBuilder::new().max_rect(inside), |ui| {
                ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                    ui.spacing_mut().item_spacing.x = 12.0;
                    let mut on = status.on;
                    if look::bare_switch(ui, colors, &mut on, "ThemeSpace Hub").changed() {
                        did = Some(Did::Turn(on));
                    }
                    let label = if status.has_hub {
                        "Open hub"
                    } else {
                        "Get hub"
                    };
                    if ui.button(label).clicked() {
                        did = Some(Did::Open);
                    }
                    ui.with_layout(Layout::top_down(Align::Min), |ui| {
                        ui.spacing_mut().item_spacing.y = 3.0;
                        ui.add(egui::Label::new(look::strong("ThemeSpace Hub")).truncate());
                        let size = TextStyle::Body.resolve(ui.style()).size * 0.88;
                        let text = RichText::new(&status.text).weak().size(size);
                        ui.add(egui::Label::new(text).truncate());
                    });
                });
            });
            ui.advance_cursor_after_rect(rect);
            for clash in status.clashes {
                let hint = "Changed here and in another app. Only one is kept.";
                row(ui, &clash.name, hint, |ui| {
                    if ui.button("Keep this app's").clicked() {
                        did = Some(Did::Settle(clash.id.clone(), Keep::Mine));
                    }
                    if ui.button("Use the other app's").clicked() {
                        did = Some(Did::Settle(clash.id, Keep::Theirs));
                    }
                });
            }
        });
        let (Some(did), Some(link)) = (did, self.link()) else {
            return;
        };
        let problem = match did {
            Did::Turn(on) => link.turn(settings, on),
            Did::Settle(id, keep) => link.settle(settings, &id, keep),
            Did::Open => {
                if !link.hub().open_window() {
                    let page = themespace::hub::PAGE;
                    ui.ctx().open_url(egui::OpenUrl::new_tab(page));
                }
                return;
            }
        };
        self.message = problem.map(Message::Problem);
    }
}
