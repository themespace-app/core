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
        let waiting = self.is_looking_up() || self.is_signing_in();
        let (mut add, mut cancel) = (false, false);
        let mut content = |this: &mut Self, ui: &mut Ui| {
            if this.message.is_some() {
                this.say(ui);
                ui.add_space(6.0);
            }
            if this.is_online() {
                let label = ui.label(look::strong("Theme codes or links"));
                let width = ui.available_width();
                let field = look::field(ui, &mut import.code)
                    .id_salt("themespace-entry")
                    .hint_text("KQMX-HTZR")
                    .desired_width(width);
                let field = ui.add_enabled(!waiting, field).labelled_by(label.id);
                if field.changed() {
                    this.message = None;
                }
                let wrong = !matches!(this.message, None | Some(Message::Done(_)));
                if wrong && !import.code.trim().is_empty() {
                    look::wrong(ui, &field);
                }
                add |= field.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                if this.is_looking_up() {
                    ui.horizontal(|ui| {
                        ui.spinner();
                        ui.label("Looking it up…");
                    });
                } else if !this.is_signing_in() {
                    look::quiet(
                        ui,
                        "From a theme's page on ThemeSpace, or someone who shared theirs. Put a \
                            space between several.",
                    );
                }
                #[cfg(feature = "online")]
                this.sign_in(ui, colors);
                ui.add_space(8.0);
                look::divider(
                    ui,
                    match cfg!(feature = "files") {
                        true => "OR USE A FILE OR JSON",
                        false => "OR USE JSON",
                    },
                );
                ui.add_space(4.0);
            }
            #[cfg(feature = "files")]
            {
                this.drop_zone(ui, &mut import, waiting);
                ui.add_space(10.0);
            }
            let label = ui.label(look::strong("Theme JSON"));
            let width = ui.available_width();
            let json = TextEdit::multiline(&mut import.json)
                .id_salt("themespace-json")
                .font(TextStyle::Monospace)
                .margin(egui::Margin::symmetric(12, 10))
                .background_color(look::raised(ui, 0.04))
                .hint_text(RichText::new(EXAMPLE).monospace())
                .desired_rows(7)
                .desired_width(width);
            let json = egui::ScrollArea::vertical()
                .id_salt("themespace-json-scroll")
                .max_height(180.0)
                .show(ui, |ui| ui.add_enabled(!waiting, json))
                .inner
                .labelled_by(label.id);
            if json.changed() {
                this.message = None;
            }
        };
        match height {
            Some(height) => {
                let id = "themespace-import";
                look::scroll(ui, id, height - 60.0, false, |ui| content(self, ui));
            }
            None => content(self, ui),
        }
        ui.add_space(12.0);
        let entry = match import.code.trim() {
            "" => import.json.trim().to_owned(),
            code => code.to_owned(),
        };
        let ready = !waiting && !entry.is_empty();
        look::actions(ui, |ui| {
            // Faded, the accent leaves its text too faint to read.
            let button = match ready {
                true => look::primary(colors, icon::ADD, "Import"),
                false => look::button(icon::ADD, "Import"),
            };
            add |= ui.add_enabled(ready, button).clicked();
            cancel = !self.is_signing_in() && ui.button("Cancel").clicked();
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
            self.bring(ui, &entry);
        }
    }

    /// Takes theme files, chosen or dropped.
    #[cfg(feature = "files")]
    fn drop_zone(&mut self, ui: &mut Ui, import: &mut Import, off: bool) {
        let over = ui.input(|i| !i.raw.hovered_files.is_empty());
        let mut frame = look::card(ui).inner_margin(egui::Margin::symmetric(16, 12));
        if over {
            frame.stroke = Stroke::new(2.0, ui.visuals().hyperlink_color);
        }
        frame.show(ui, |ui| {
            ui.horizontal(|ui| {
                ui.vertical(|ui| {
                    ui.spacing_mut().item_spacing.y = 3.0;
                    ui.label(look::strong("Theme files"));
                    look::quiet(ui, "Drop ThemeSpace .json files, or choose them");
                });
                ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                    let choose = look::button(icon::IMPORT, "Choose files");
                    let free = !off && import.file.is_none();
                    if ui.add_enabled(free, choose).clicked() {
                        let chosen = files::pick_many(ui.ctx(), "Themes", &["json"], files::theme);
                        import.file = Some(chosen);
                        self.message = None;
                    }
                });
            });
        });
        let dropped = ui.input(|i| i.raw.dropped_files.clone());
        if !dropped.is_empty() && !off {
            import.file = Some(files::dropped_many(ui.ctx(), dropped, files::theme));
        }
    }

    /// Brings in what was typed or pasted: codes, links, or themes as JSON.
    pub(super) fn bring(&mut self, ui: &Ui, entered: &str) {
        let _ = ui;
        let bring = Bring::typed(entered, self.is_online());
        self.message = None;
        #[cfg(feature = "online")]
        if bring.asks() {
            return self.look_up(ui.ctx(), bring, entered.to_owned());
        }
        self.show_brought(bring.done(), entered.trim_start().starts_with(['{', '[']));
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
    pub(super) fn found(&mut self, ui: &mut Ui, settings: &mut Settings, colors: &Colors) {
        self.over_found(ui, colors);
        let Some(browser) = &mut self.browser else {
            return;
        };
        let Some(found) = browser.found.first().cloned() else {
            return;
        };
        let ready = std::mem::replace(&mut browser.ready, true);
        card::found(ui, &found.theme);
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
        let content = |this: &mut Self, ui: &mut Ui| {
            this.over_found(ui, colors);
            if let Some(Browser { found, left, .. }) = &mut this.browser {
                pick(ui, colors, found, left);
            }
        };
        match height {
            Some(height) => {
                let id = "themespace-several";
                look::scroll(ui, id, height - 60.0, false, |ui| content(self, ui));
            }
            None => content(self, ui),
        }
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
