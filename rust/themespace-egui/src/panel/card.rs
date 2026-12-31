//! A theme's card.
use super::*;

const CARD_WIDTH: f32 = 190.0;
const CARD_HEIGHT: f32 = 126.0;

impl AppearancePanel {
    /// Cards in as many columns as fit. Returns what was done to which one.
    pub(super) fn grid(
        &self,
        ui: &mut Ui,
        settings: &Settings,
        list: &[Entry],
        browsing: bool,
    ) -> Option<(usize, Act)> {
        let mut done = None;
        rows(ui, list.len(), |ui, i, width| {
            if let Some(act) = self.card(ui, settings, &list[i], width, browsing) {
                done = Some((i, act));
            }
        });
        done
    }

    fn card(
        &self,
        ui: &mut Ui,
        settings: &Settings,
        entry: &Entry,
        width: f32,
        browsing: bool,
    ) -> Option<Act> {
        let theme = &entry.theme;
        let mut act = None;
        let height = CARD_HEIGHT + if browsing { 16.0 } else { 0.0 };
        let (rect, card) = ui.allocate_exact_size(vec2(width, height), Sense::click());
        let used = |appearance| settings.uses(&theme.id, appearance);
        let both = used(Appearance::Light) && used(Appearance::Dark);
        card.widget_info(|| WidgetInfo::selected(Kind::Button, true, both, &theme.name));
        if card.clicked() {
            act = Some(Act::Use(None));
        }
        if !ui.is_rect_visible(rect) {
            return act;
        }
        let visuals = ui.visuals();
        let lit = card.hovered() || card.has_focus();
        let edge = match card.has_focus() {
            true => visuals.widgets.active.bg_stroke,
            false => visuals.widgets.noninteractive.bg_stroke,
        };
        let fill = look::raised(ui, if lit { 0.05 } else { 0.0385 });
        ui.painter()
            .rect(rect, look::corner(ui), fill, edge, StrokeKind::Inside);
        let has: Vec<Appearance> = [Appearance::Light, Appearance::Dark]
            .into_iter()
            .filter(|a| theme.palette(*a).is_some())
            .collect();
        let ring = CIRCLE + 10.0;
        let total = has.len() as f32 * ring + (has.len() - 1) as f32 * 10.0;
        for (i, appearance) in has.into_iter().enumerate() {
            let left = rect.center().x - total / 2.0 + i as f32 * (ring + 10.0);
            let area = Rect::from_min_size(pos2(left, rect.top() + 12.0), vec2(ring, ring));
            let selected = used(appearance);
            let word = match appearance {
                Appearance::Light => "light",
                Appearance::Dark => "dark",
            };
            let circle = ui
                .interact(area, card.id.with(word), Sense::click())
                .on_hover_text(format!("Use for {word} only"));
            let label = format!("Use {} for {word}", theme.name);
            circle.widget_info(|| WidgetInfo::selected(Kind::Button, true, selected, &label));
            picture::circle(ui.painter(), area.shrink(5.0), theme, appearance);
            let accent = ui.visuals().hyperlink_color;
            if selected {
                ui.painter().circle_stroke(
                    area.center(),
                    ring / 2.0 - 1.0,
                    Stroke::new(2.0, accent),
                );
                let corner = area.right_bottom() - vec2(9.0, 9.0);
                picture::badge(ui.painter(), corner, appearance, ui);
            } else if circle.hovered() || circle.has_focus() {
                let line = ui.visuals().weak_text_color();
                ui.painter()
                    .circle_stroke(area.center(), ring / 2.0 - 1.0, Stroke::new(1.0, line));
            }
            if circle.clicked() {
                act = Some(Act::Use(Some(appearance)));
            }
        }
        // Without the browser there's nowhere to see them.
        if self.library && self.has_more() && !entry.is_found {
            let on = settings.is_favorite(&theme.id);
            if star(ui, rect, theme, on).clicked() {
                act = Some(Act::Star(!on));
            }
        }
        let below = Rect::from_min_max(
            pos2(rect.left() + 12.0, rect.top() + 12.0 + ring + 6.0),
            rect.max - vec2(8.0, 8.0),
        );
        let mut foot = ui.new_child(
            UiBuilder::new()
                .id_salt(card.id.with("foot"))
                .max_rect(below)
                .layout(Layout::right_to_left(Align::Center)),
        );
        let ui = &mut foot;
        ui.spacing_mut().item_spacing.x = 0.0;
        if self.library
            && let Some(chosen) = actions(ui, settings, entry, self.home().is_some())
        {
            act = Some(chosen);
        }
        // Painted, because the card already says its name to screen readers.
        let words = ui.available_rect_before_wrap();
        let line = |text: RichText| {
            let wrap = Some(egui::TextWrapMode::Truncate);
            egui::WidgetText::from(text).into_galley(ui, wrap, words.width() - 4.0, TextStyle::Body)
        };
        let mut lines = vec![line(look::strong(&theme.name).variation(b"wght", 500.0))];
        if browsing {
            lines.push(line(
                RichText::new(format!("By {}", theme.author)).small().weak(),
            ));
        }
        if lines.iter().any(|line| line.elided) {
            card.on_hover_text(match browsing {
                true => format!("{} by {}", theme.name, theme.author),
                false => theme.name.clone(),
            });
        }
        let height: f32 = lines.iter().map(|l| l.size().y).sum();
        let mut top = words.center().y - height / 2.0;
        for line in lines {
            let next = top + line.size().y;
            let color = ui.visuals().text_color();
            ui.painter().galley(pos2(words.left(), top), line, color);
            top = next;
        }
        act
    }

    pub(super) fn act(&mut self, ui: &Ui, settings: &mut Settings, entry: &Entry, act: Act) {
        let theme = &entry.theme;
        self.message = None;
        match act {
            Act::Use(appearance) => {
                self.trying = None;
                // A published one is kept here once someone uses it.
                let id = match settings.find(&theme.id) {
                    Some(same) if same == theme => theme.id.clone(),
                    _ => keep(settings, entry),
                };
                match appearance {
                    Some(appearance) => settings.choose_for(&id, appearance),
                    None => settings.choose(&id),
                }
            }
            Act::Customize => self.open_editor(Draft::from_theme(theme), ui),
            Act::Edit => {
                if let Some(draft) = settings.edit(&theme.id) {
                    self.open_editor(draft, ui);
                }
            }
            Act::Star(on) => settings.set_favorite(&theme.id, on),
            Act::CopyCode(code) => {
                let code = show_code(&code);
                ui.ctx().copy_text(code.clone());
                let text = format!("Copied {code}, the code for {}.", theme.name);
                self.message = Some(Message::Done(text));
            }
            Act::CopyLink(code) => {
                if let Some(home) = self.home() {
                    ui.ctx().copy_text(theme_link(home, &code));
                    let text = format!("Copied a link to {}.", theme.name);
                    self.message = Some(Message::Done(text));
                }
            }
            Act::Upload => {
                if let Some(home) = self.home() {
                    let page = upload_link(home, theme);
                    ui.ctx().open_url(egui::OpenUrl::new_tab(page));
                    let text = format!(
                        "Opened {} on ThemeSpace. Save or publish it there.",
                        theme.name
                    );
                    self.message = Some(Message::Done(text));
                }
            }
            Act::CopyJson => {
                ui.ctx().copy_text(theme.to_json());
                self.message = Some(Message::Done(format!("Copied {} as JSON.", theme.name)));
            }
            Act::Remove => {
                settings.remove(&theme.id);
                self.message = Some(Message::Done(format!("Removed {}.", theme.name)));
            }
        }
    }
}

/// Cards in as many columns as fit. `card` gets which one, and how wide it is.
pub(super) fn rows(ui: &mut Ui, count: usize, mut card: impl FnMut(&mut Ui, usize, f32)) {
    let gap = 10.0;
    let width = ui.available_width();
    let columns = (((width + gap) / (CARD_WIDTH + gap)) as usize).max(1);
    let card_width = (width - gap * (columns - 1) as f32) / columns as f32;
    ui.scope(|ui| {
        ui.spacing_mut().item_spacing = vec2(gap, gap);
        for first in (0..count).step_by(columns) {
            ui.horizontal(|ui| {
                for i in first..count.min(first + columns) {
                    card(ui, i, card_width);
                }
            });
        }
    });
}

/// A collection with its first few themes, one over the other.
pub(super) fn collection(
    ui: &mut Ui,
    name: &str,
    themes: &[&Theme],
    side: Option<Appearance>,
    width: f32,
) -> Response {
    let (rect, card) = ui.allocate_exact_size(vec2(width, CARD_HEIGHT - 6.0), Sense::click());
    card.widget_info(|| WidgetInfo::labeled(Kind::Button, true, name));
    if !ui.is_rect_visible(rect) {
        return card;
    }
    let visuals = ui.visuals();
    let edge = match card.has_focus() {
        true => visuals.widgets.active.bg_stroke,
        false => visuals.widgets.noninteractive.bg_stroke,
    };
    let lit = card.hovered() || card.has_focus();
    let fill = look::raised(ui, if lit { 0.05 } else { 0.0385 });
    let painter = ui.painter();
    painter.rect(rect, look::corner(ui), fill, edge, StrokeKind::Inside);
    let middle = rect.center_top() + vec2(0.0, 12.0 + 28.0);
    if themes.is_empty() {
        icon::paint(
            painter,
            middle,
            32.0,
            icon::GLOBE,
            visuals.weak_text_color(),
        );
    }
    let (size, step) = (44.0, 30.0);
    let few = &themes[..themes.len().min(4)];
    for (i, theme) in few.iter().enumerate() {
        let x = (i as f32 - (few.len() - 1) as f32 / 2.0) * step;
        let area = Rect::from_center_size(middle + vec2(x, 0.0), Vec2::splat(size));
        painter.circle_filled(area.center(), size / 2.0 + 2.0, visuals.panel_fill);
        let shown = side.unwrap_or(theme.nearest(Appearance::Dark));
        picture::circle(painter, area, theme, shown);
    }
    let about = match themes.len() {
        0 => "Published on ThemeSpace".to_owned(),
        n => account::themes(n),
    };
    let color = visuals.text_color();
    let mut at = rect.left_top() + vec2(12.0, 12.0 + 56.0 + 8.0);
    for text in [
        look::strong(name).variation(b"wght", 500.0),
        RichText::new(about).small().weak(),
    ] {
        let wrap = Some(egui::TextWrapMode::Truncate);
        let text = egui::WidgetText::from(text);
        let line = text.into_galley(ui, wrap, width - 20.0, TextStyle::Body);
        let next = at.y + line.size().y;
        ui.painter().galley(at, line, color);
        at.y = next;
    }
    card
}

/// In a card's corner: whether it's one of their favorites.
fn star(ui: &Ui, card: Rect, theme: &Theme, on: bool) -> Response {
    let area = Rect::from_center_size(card.right_top() + vec2(-16.0, 16.0), Vec2::splat(23.0));
    let star = ui.interact(
        area,
        ui.scope_id().with(("star", &theme.id)),
        Sense::click(),
    );
    let label = format!("Favorite {}", theme.name);
    star.widget_info(|| WidgetInfo::selected(Kind::Button, true, on, &label));
    let lit = star.hovered() || star.has_focus();
    let visuals = ui.visuals();
    if lit {
        let radius = visuals.widgets.inactive.corner_radius;
        ui.painter()
            .rect_filled(area, radius, look::raised(ui, 0.1));
        if star.has_focus() {
            let edge = visuals.widgets.active.bg_stroke;
            ui.painter()
                .rect_stroke(area, radius, edge, StrokeKind::Inside);
        }
    }
    let color = match lit || on {
        true => visuals.text_color(),
        false => visuals.weak_text_color(),
    };
    icon::star(ui.painter(), area.center(), 15.0, on, color);
    star.on_hover_text(match on {
        true => "Take out of favorites",
        false => "Add to favorites",
    })
}

/// A theme someone brought: its circles, name and author.
/// In the middle of a card that's `height` tall.
pub(super) fn found(ui: &mut Ui, theme: &Theme, height: f32) {
    let size = 72.0;
    look::card(ui).inner_margin(16.0).show(ui, |ui| {
        let inside = height - 34.0;
        ui.set_min_height(inside);
        ui.vertical_centered(|ui| {
            ui.add_space(((inside - size - 46.0) / 2.0).max(0.0));
            ui.spacing_mut().item_spacing.y = 2.0;
            let has: Vec<Appearance> = [Appearance::Light, Appearance::Dark]
                .into_iter()
                .filter(|a| theme.palette(*a).is_some())
                .collect();
            let width = has.len() as f32 * (size + 8.0) - 8.0;
            let (row, _) = ui.allocate_exact_size(vec2(width, size), Sense::hover());
            for (i, appearance) in has.into_iter().enumerate() {
                let left = row.left() + i as f32 * (size + 8.0);
                let area = Rect::from_min_size(pos2(left, row.top()), vec2(size, size));
                picture::circle(ui.painter(), area, theme, appearance);
            }
            ui.add_space(8.0);
            ui.add(egui::Label::new(look::strong(&theme.name)).truncate());
            let by = RichText::new(format!("By {}", theme.author)).small().weak();
            ui.add(egui::Label::new(by).truncate());
        });
    });
}

/// Keeps a theme from ThemeSpace in this app. Returns the ID it has here.
fn keep(settings: &mut Settings, entry: &Entry) -> String {
    let theme = entry.theme.clone();
    #[cfg(feature = "online")]
    if let Some(code) = entry.code.clone() {
        let private = entry.private;
        return settings.insert_found(Found {
            theme,
            code,
            private,
        });
    }
    settings.insert(theme, entry.code.clone())
}

/// The icons on a card, from right to left.
fn actions(ui: &mut Ui, settings: &Settings, entry: &Entry, online: bool) -> Option<Act> {
    let Entry { theme, code, .. } = entry;
    let mut act = None;
    let name = &theme.name;
    let own = settings.added().iter().any(|a| a.theme.id == theme.id);
    if own {
        let remove = look::icon_button(ui, icon::REMOVE, "Remove", &format!("Remove {name}"));
        let frame = egui::Frame::menu(ui.style()).inner_margin(12.0);
        Popup::menu(&remove).frame(frame).show(|ui| {
            ui.spacing_mut().item_spacing = vec2(6.0, 10.0);
            ui.add(egui::Label::new(look::strong(format!("Remove {name}?"))).extend());
            ui.horizontal(|ui| {
                // A menu's own buttons have no shape until the mouse is on them.
                ui.spacing_mut().button_padding = vec2(10.0, 4.0);
                let edge = Stroke::new(1.0, ui.visuals().error_fg_color);
                let plain = ui.visuals().widgets.noninteractive.bg_stroke;
                let button = |text: &'static str, edge| {
                    let fill = look::raised(ui, 0.06);
                    Button::new(text).fill(fill).stroke(edge).frame(true)
                };
                let (remove, cancel) = (button("Remove theme", edge), button("Cancel", plain));
                if ui.add(remove).clicked() {
                    act = Some(Act::Remove);
                }
                // Any click closes the menu.
                ui.add(cancel);
            });
        });
    }
    let upload = own && online && code.is_none();
    if code.is_some() || upload {
        let share = look::icon_button(ui, icon::SHARE, "Share", &format!("Share {name}"));
        Popup::menu(&share).show(|ui| {
            ui.set_min_width(170.0);
            if let Some(code) = code {
                // A private theme's page opens for nobody else.
                if online && !entry.private && ui.button("Copy link").clicked() {
                    act = Some(Act::CopyLink(code.clone()));
                }
                if ui.button("Copy theme code").clicked() {
                    act = Some(Act::CopyCode(code.clone()));
                }
            }
            if ui.button("Copy as JSON").clicked() {
                act = Some(Act::CopyJson);
            }
            if upload && ui.button("Upload to ThemeSpace").clicked() {
                act = Some(Act::Upload);
            }
        });
    } else {
        // There's one thing to copy, so no menu.
        let label = format!("Copy {name} as JSON");
        if look::icon_button(ui, icon::SHARE, "Copy as JSON", &label).clicked() {
            act = Some(Act::CopyJson);
        }
    }
    if own && look::icon_button(ui, icon::EDIT, "Edit", &format!("Edit {name}")).clicked() {
        act = Some(Act::Edit);
    }
    let label = format!("Customize {name} as new theme");
    if look::icon_button(ui, icon::CUSTOMIZE, "Customize as new theme", &label).clicked() {
        act = Some(Act::Customize);
    }
    act
}
