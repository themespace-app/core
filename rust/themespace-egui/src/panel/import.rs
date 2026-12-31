//! Bringing in themes with files or pasted JSON, and online with codes or links.
use super::*;

const EXAMPLE: &str =
    "{\n  \"schemaVersion\": 1,\n  \"name\": \"Rosewood\",\n  \"modes\": { … }\n}";

impl AppearancePanel {
    pub(super) fn import(
        &mut self,
        ui: &mut Ui,
        colors: &Colors,
        mut import: Import,
        height: Option<f32>,
    ) {
        #[cfg(feature = "files")]
        if let Some(answer) = import.file.as_ref().and_then(Waiting::take) {
            import.file = None;
            match answer {
                // Nobody chose any.
                Ok(files) if files.is_empty() => {}
                Ok(files) => {
                    self.message = None;
                    self.browser = Some(Browser {
                        import: Some(import),
                        ..self.browser.take().unwrap_or_default()
                    });
                    return self.show_brought(Bring::files(files).done(), true);
                }
                Err(error) => self.message = Some(Message::Problem(error.to_string())),
            }
        }
        let way = import
            .way
            .or(ways(self.is_online()).first().map(|(way, _)| *way));
        import.way = way;
        let waiting = self.is_looking_up() || self.is_signing_in();
        let (mut add, mut cancel) = (false, false);
        let top = ui.cursor().top();
        let ways = ways(self.is_online());
        if ways.len() > 1 {
            ui.horizontal(|ui| {
                ui.spacing_mut().item_spacing.x = 2.0;
                for (way, label) in ways {
                    if look::choice(ui, import.way == Some(way), label).clicked() {
                        import.way = Some(way);
                        self.message = None;
                    }
                }
            });
            ui.add_space(4.0);
        }
        self.over_found(ui, colors);
        let way = import.way;
        let height = fields_height(ui, top, height);
        let mut content = |this: &mut Self, ui: &mut Ui| {
            if import.way == Some(Way::Codes) {
                // A field with one line would join the lines of a list.
                ui.input_mut(|i| {
                    for event in &mut i.events {
                        if let egui::Event::Paste(text) = event
                            && !text.trim_start().starts_with(['{', '['])
                        {
                            *text = text.trim().replace('\n', ",");
                        }
                    }
                });
                let entered = entered(&import).len();
                let label = ui.label(look::strong("Theme codes or links"));
                let (mut remove, mut list) = (None, None);
                let (codes, fresh) = (&mut import.codes, &mut import.fresh);
                for (i, code) in codes.iter_mut().enumerate() {
                    let name = named("Theme codes or links", i);
                    let field = entry_row(ui, "code", i, waiting, &mut remove, |ui, width| {
                        let field = look::field(ui, code)
                            .id_salt(("themespace-entry", i))
                            .hint_text("KQMX-HTZR")
                            .desired_width(width);
                        ui.add_enabled(!waiting, field)
                    });
                    let field = named_field(field, i, label.id, &name, code);
                    if fresh.as_ref() == Some(&name) {
                        *fresh = None;
                        field.request_focus();
                        field.scroll_to_me(None);
                    }
                    if field.changed() {
                        let more = write(ui, &field, code);
                        if !more.is_empty() {
                            list = Some((i, more));
                        }
                        this.message = None;
                    }
                    let text = code.trim();
                    let problem = match &this.message {
                        None | Some(Message::Done(_)) => None,
                        Some(Message::Problem(problem)) => Some(problem),
                        #[cfg(feature = "online")]
                        Some(Message::Locked(problem, _)) => Some(problem),
                    };
                    let wrong = problem.is_some_and(|p| entered == 1 || p.contains(text));
                    if wrong && !text.is_empty() {
                        look::wrong(ui, &field);
                    }
                    add |= field.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                }
                if let Some(i) = remove {
                    import.codes.remove(i);
                    this.message = None;
                }
                // A list that was pasted gets a field for each.
                if let Some((i, more)) = list {
                    let last = i + more.len();
                    import.codes.splice(i + 1..i + 1, more);
                    import.fresh = Some(named("Theme codes or links", last));
                }
                look::quiet(
                    ui,
                    "From a theme's page on ThemeSpace, or someone who shared theirs.",
                );
            }
            #[cfg(feature = "files")]
            this.drop_zone(ui, &mut import, waiting, height);
            if import.way == Some(Way::Json) {
                let label = ui.label(look::strong("Theme JSON"));
                let mut remove = None;
                for (i, json) in import.jsons.iter_mut().enumerate() {
                    let name = named("Theme JSON", i);
                    let is_new = import.fresh.as_ref() == Some(&name);
                    let field = entry_row(ui, "JSON", i, waiting, &mut remove, |ui, width| {
                        let field = TextEdit::multiline(json)
                            .id_salt(("themespace-json", i))
                            .font(TextStyle::Monospace)
                            .margin(egui::Margin::symmetric(12, 10))
                            .background_color(look::raised(ui, 0.04))
                            .hint_text(RichText::new(EXAMPLE).monospace())
                            .desired_rows(10)
                            .desired_width(width);
                        let shown = egui::ScrollArea::vertical()
                            .id_salt(("themespace-json-scroll", i))
                            .max_height(180.0)
                            .min_scrolled_height(180.0)
                            .show(ui, |ui| ui.add_enabled(!waiting, field));
                        // A long one is cut off, but not its edge.
                        let seen = shown.inner_rect.intersect(shown.inner.rect);
                        look::edge(ui, seen, shown.inner.has_focus());
                        if is_new {
                            ui.scroll_to_rect(seen.expand(4.0), Some(Align::BOTTOM));
                        }
                        shown.inner
                    });
                    let field = named_field(field, i, label.id, &name, json);
                    if is_new {
                        import.fresh = None;
                        field.request_focus();
                    }
                    if field.changed() {
                        this.message = None;
                    }
                }
                if let Some(i) = remove {
                    import.jsons.remove(i);
                    this.message = None;
                }
            }
        };
        look::scroll(ui, "themespace-import", height, true, |ui| {
            content(self, ui)
        });
        ui.add_space(12.0);
        let entered = entered(&import);
        let ready = !waiting && !entered.is_empty();
        look::actions(ui, |ui| {
            // Faded, the accent leaves its text too faint to read.
            let button = match ready {
                true => look::primary(colors, icon::ADD, "Import"),
                false => look::button(icon::ADD, "Import"),
            };
            // A file comes in as soon as it's chosen.
            if way != Some(Way::Files) {
                add |= ui.add_enabled(ready, button).clicked();
            }
            cancel = !self.is_signing_in() && ui.button("Cancel").clicked();
            ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
                if self.is_looking_up() {
                    ui.spinner();
                    ui.label("Looking it up…");
                    return;
                }
                let (all, title, label) = match way {
                    Some(Way::Codes) => {
                        let title = "Theme codes or links";
                        (&mut import.codes, title, "Add another code")
                    }
                    Some(Way::Json) => (&mut import.jsons, "Theme JSON", "Add another JSON"),
                    _ => return,
                };
                let off = waiting || all.last().is_some_and(|text| text.trim().is_empty());
                if ui
                    .add_enabled(!off, look::button(icon::ADD, label))
                    .clicked()
                {
                    all.push(String::new());
                    import.fresh = Some(named(title, all.len() - 1));
                    self.message = None;
                }
            });
        });
        if let Some(browser) = &mut self.browser
            && !cancel
        {
            browser.import = Some(import);
        }
        if cancel {
            self.message = None;
            if !self.has_more() {
                self.close_browser();
            }
        } else if add && ready {
            self.bring(ui, &entered);
        }
    }

    /// Takes theme files, chosen or dropped.
    #[cfg(feature = "files")]
    fn drop_zone(&mut self, ui: &mut Ui, import: &mut Import, off: bool, height: f32) {
        // One dropped on the app comes in whichever way they were looking at.
        if import.way == Some(Way::Files) {
            self.drop_box(ui, import, off, height);
        }
        let dropped = ui.input(|i| i.raw.dropped_files.clone());
        if !dropped.is_empty() && !off {
            import.file = Some(files::dropped_many(ui.ctx(), dropped, files::theme));
        }
    }

    #[cfg(feature = "files")]
    fn drop_box(&mut self, ui: &mut Ui, import: &mut Import, off: bool, height: f32) {
        let over = ui.input(|i| !i.raw.hovered_files.is_empty());
        let mut frame = look::card(ui);
        if over {
            frame.stroke = Stroke::new(2.0, ui.visuals().hyperlink_color);
        }
        frame.show(ui, |ui| {
            ui.set_width(ui.available_width());
            let height = height - 2.0;
            ui.set_height(height);
            ui.vertical_centered(|ui| {
                ui.spacing_mut().item_spacing.y = 3.0;
                ui.add_space(height / 2.0 - 40.0);
                ui.label(look::strong("Theme files"));
                look::quiet(ui, "Drop ThemeSpace .json files, or choose them");
                ui.add_space(9.0);
                let choose = look::button(icon::IMPORT, "Choose files");
                let free = !off && import.file.is_none();
                if ui.add_enabled(free, choose).clicked() {
                    let chosen = files::pick_many(ui.ctx(), "Themes", &["json"], files::theme);
                    import.file = Some(chosen);
                    self.message = None;
                }
            });
        });
    }

    /// Brings in what was typed or pasted: codes, links, or themes as JSON.
    pub(super) fn bring(&mut self, ui: &Ui, entered: &[String]) {
        let _ = ui;
        let bring = Bring::entered(entered, self.is_online());
        self.message = None;
        #[cfg(feature = "online")]
        if bring.asks() {
            return self.look_up(ui.ctx(), bring, entered.to_vec());
        }
        let known = matches!(entered, [one] if one.starts_with(['{', '[']));
        self.show_brought(bring.done(), known);
    }

    /// Shows what was brought in before anything is kept. `known` is one theme that says
    /// itself what it is, which the app wears at once.
    pub(super) fn show_brought(&mut self, brought: Brought, known: bool) {
        let Brought {
            mut themes,
            problem,
            ..
        } = brought;
        if known && themes.len() == 1 && problem.is_none() {
            return self.try_on(themes.remove(0));
        }
        if !themes.is_empty() {
            if self.browser.is_none() {
                self.open_browser();
            }
            if let Some(browser) = &mut self.browser {
                browser.import.get_or_insert_default();
                browser.found = themes;
                browser.left.clear();
                browser.ready = false;
            }
        }
        self.message = problem.map(Message::Problem);
    }

    /// What couldn't be opened, over what could.
    fn over_found(&mut self, ui: &mut Ui, colors: &Colors) {
        let _ = colors;
        if self.message.is_some() {
            self.say(ui);
            ui.add_space(6.0);
        }
        #[cfg(feature = "online")]
        if self.is_signing_in() || matches!(self.message, Some(Message::Locked(..))) {
            self.sign_in(ui, colors);
            ui.add_space(6.0);
        }
    }

    fn another(&mut self, ui: &mut Ui) {
        if ui.button("Choose another").clicked() {
            self.message = None;
            if let Some(browser) = &mut self.browser {
                browser.found.clear();
            }
        }
    }

    /// The card of a theme someone brought, before they decide.
    pub(super) fn found(
        &mut self,
        ui: &mut Ui,
        settings: &mut Settings,
        colors: &Colors,
        height: Option<f32>,
    ) {
        let top = ui.cursor().top();
        self.over_found(ui, colors);
        let height = fields_height(ui, top, height);
        let Some(browser) = &mut self.browser else {
            return;
        };
        let Some(found) = browser.found.first().cloned() else {
            return;
        };
        let ready = std::mem::replace(&mut browser.ready, true);
        look::scroll(ui, "themespace-found", height, true, |ui| {
            card::found(ui, &found.theme, height);
        });
        ui.add_space(12.0);
        look::actions(ui, |ui| {
            let try_it = ui.add(look::primary_words(colors, "Try it"));
            if !ready {
                try_it.request_focus();
            }
            if try_it.clicked() {
                self.try_on(found);
            } else if ui.add(look::button(icon::ADD, "Add")).clicked() {
                let id = settings.insert_all(vec![found]).remove(0);
                settings.choose(&id);
                self.browser = None;
                self.trying = None;
                self.message = Some(added(settings, &id));
            } else {
                self.another(ui);
            }
        });
    }

    /// Several themes someone brought, to choose which to keep.
    pub(super) fn several(
        &mut self,
        ui: &mut Ui,
        settings: &mut Settings,
        colors: &Colors,
        height: Option<f32>,
    ) {
        let top = ui.cursor().top();
        self.over_found(ui, colors);
        let height = fields_height(ui, top, height);
        look::scroll(ui, "themespace-several", height, true, |ui| {
            if let Some(Browser { found, left, .. }) = &mut self.browser {
                pick(ui, colors, found, left);
            }
        });
        ui.add_space(12.0);
        let Some(browser) = &self.browser else {
            return;
        };
        let chosen = browser.found.len() - browser.left.len();
        let label = format!("Add {}", account::themes(chosen));
        look::actions(ui, |ui| {
            let button = match chosen {
                0 => look::button(icon::ADD, &label),
                _ => look::primary(colors, icon::ADD, &label),
            };
            if ui.add_enabled(chosen > 0, button).clicked() {
                self.add_ticked(settings);
            } else {
                self.another(ui);
            }
        });
    }

    /// Keeps the ticked ones. Which themes are in use stays as it is.
    fn add_ticked(&mut self, settings: &mut Settings) {
        let Some(browser) = self.browser.take() else {
            return;
        };
        let found = browser.found.into_iter().enumerate();
        let ticked = found.filter(|(i, _)| !browser.left.contains(i));
        let themes: Vec<_> = ticked.map(|(_, added)| added).collect();
        let text = format!("Added {}.", account::themes(themes.len()));
        settings.insert_all(themes);
        self.message = Some(Message::Done(text));
    }
}

/// One size, whatever is in it, so the window stays where it is.
const HEIGHT: f32 = 344.0;

/// What's left for the part that scrolls, over the buttons. `height` is all there may be.
fn fields_height(ui: &Ui, top: f32, height: Option<f32>) -> f32 {
    let whole = height.map_or(HEIGHT, |height| height.min(HEIGHT));
    let used = ui.cursor().top() - top;
    (whole - used - 12.0 - look::LINE - 2.0 * ui.spacing().item_spacing.y).max(60.0)
}

fn ways(online: bool) -> Vec<(Way, &'static str)> {
    let all = [
        (Way::Codes, "Codes"),
        (Way::Files, "Files"),
        (Way::Json, "JSON"),
    ];
    let has = |way| match way {
        // Offline there's nowhere to look one up.
        Way::Codes => online,
        Way::Files => cfg!(feature = "files"),
        Way::Json => true,
    };
    all.into_iter().filter(|(way, _)| has(*way)).collect()
}

/// What's in the fields they see.
fn entered(import: &Import) -> Vec<String> {
    let all: &[String] = match import.way {
        Some(Way::Codes) => &import.codes,
        Some(Way::Json) => &import.jsons,
        _ => &[],
    };
    let all = all.iter().map(|text| text.trim());
    all.filter(|text| !text.is_empty())
        .map(str::to_owned)
        .collect()
}

/// What the first field and the ones under it are called aloud.
fn named(title: &str, i: usize) -> String {
    match i {
        0 => title.to_owned(),
        i => format!("{title} {}", i + 1),
    }
}

/// The first field has its title over it. The others only say theirs.
fn named_field(field: Response, i: usize, title: egui::Id, name: &str, text: &str) -> Response {
    if i == 0 {
        return field.labelled_by(title);
    }
    field.widget_info(|| {
        let mut info = WidgetInfo::text_edit(field.enabled(), text, text, "");
        info.label = Some(name.to_owned());
        info
    });
    field
}

/// A field, with a way to take it out again if it isn't the first.
fn entry_row(
    ui: &mut Ui,
    one: &str,
    i: usize,
    off: bool,
    remove: &mut Option<usize>,
    field: impl FnOnce(&mut Ui, f32) -> Response,
) -> Response {
    if i == 0 {
        let width = ui.available_width();
        return field(ui, width);
    }
    ui.horizontal(|ui| {
        ui.spacing_mut().item_spacing.x = 4.0;
        let width = ui.available_width() - 30.0;
        let field = field(ui, width);
        let name = format!("Remove {one} {}", i + 1);
        if look::icon_button(ui, icon::CLOSE, "Remove", &name).clicked() && !off {
            *remove = Some(i);
        }
        field
    })
    .inner
}

/// Capitals and the dash of a code, with the caret where they were typing. Gives back what
/// goes in fields of its own.
fn write(ui: &Ui, field: &Response, code: &mut String) -> Vec<String> {
    let mut state = egui::text_edit::TextEditState::load(ui.ctx(), field.id).unwrap_or_default();
    let caret = state.cursor.char_range().map(|range| range.primary.index);
    let (mut all, caret) = write_codes(code, caret.map_or(usize::MAX, Into::into));
    let first = all.remove(0);
    if first != *code {
        *code = first;
        let at = egui::text::CCursor::new(caret);
        state
            .cursor
            .set_char_range(Some(egui::text::CCursorRange::one(at)));
        state.store(ui.ctx(), field.id);
    }
    all
}

/// A row to tick for each, and one for all of them. `left` are the ones without a tick.
fn pick(ui: &mut Ui, colors: &Colors, found: &[Added], left: &mut BTreeSet<usize>) {
    look::card(ui).show(ui, |ui| {
        ui.spacing_mut().item_spacing.y = 0.0;
        let all = format!("All {}", account::themes(found.len()));
        let state = match left.len() {
            0 => Some(true),
            n if n == found.len() => Some(false),
            _ => None,
        };
        // The first and last rows end in the card's round corners.
        let round = look::corner(ui);
        let top = egui::CornerRadius {
            sw: 0,
            se: 0,
            ..round
        };
        let (rect, row) = look::tick_row(ui, colors, state, &all, top);
        look::words(ui, rect, look::strong(&all), None);
        if row.clicked() {
            *left = match left.is_empty() {
                true => (0..found.len()).collect(),
                false => BTreeSet::new(),
            };
        }
        for (i, Added { theme, .. }) in found.iter().enumerate() {
            let line = ui.visuals().widgets.noninteractive.bg_stroke;
            let across = ui.max_rect().x_range();
            ui.painter().hline(across, ui.cursor().top(), line);
            let on = !left.contains(&i);
            let corners = match i + 1 == found.len() {
                true => egui::CornerRadius {
                    nw: 0,
                    ne: 0,
                    ..round
                },
                false => egui::CornerRadius::ZERO,
            };
            let (mut rect, row) = look::tick_row(ui, colors, Some(on), &theme.name, corners);
            if row.clicked() && !left.remove(&i) {
                left.insert(i);
            }
            let sides = [Appearance::Light, Appearance::Dark];
            let has = sides.into_iter().filter(|a| theme.palette(*a).is_some());
            for (place, appearance) in has.enumerate() {
                let x = rect.left() + place as f32 * 34.0;
                let corner = pos2(x, rect.center().y - 14.0);
                let circle = Rect::from_min_size(corner, vec2(28.0, 28.0));
                picture::circle(ui.painter(), circle, theme, appearance);
            }
            rect.min.x += 74.0;
            let by = format!("By {}", theme.author);
            look::words(ui, rect, look::strong(&theme.name), Some(&by));
        }
    });
}
