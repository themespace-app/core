//! Bringing in themes with codes, files or pasted JSON.
use std::path::PathBuf;

use gpui_kit::{
    ExternalPaths,
    component::{
        checkbox::Checkbox,
        input::{Input, Textarea},
    },
};
use themespace::{Bring, Brought, Error};

use super::*;

pub(super) const EXAMPLE: &str =
    "{\n  \"schemaVersion\": 1,\n  \"name\": \"Rosewood\",\n  \"modes\": { … }\n}";

const THEME_LIMIT: u64 = 1024 * 1024;

impl AppearancePanel {
    pub(super) fn import(&mut self, _: &mut Window, cx: &mut Context<Self>) -> Div {
        let waiting = self.is_looking_up() || self.is_signing_in();
        let entry = self.entered(cx);
        let ready = !waiting && !entry.is_empty();
        let status = if self.is_looking_up() {
            Some(
                h_flex()
                    .gap_2()
                    .text_sm()
                    .child(spinner())
                    .child("Looking it up…"),
            )
        } else if !self.is_signing_in() {
            Some(quiet(
                "From a theme's page on ThemeSpace, or someone who shared theirs. Put a space \
                    between several.",
                cx,
            ))
        } else {
            None
        };
        let wrong = !self.code.read(cx).value().trim().is_empty()
            && !matches!(self.message, None | Some(Message::Done(_)));
        // Offline there's nowhere to look one up.
        let code = self.is_online().then(|| {
            v_flex()
                .gap_2()
                .child(
                    div()
                        .text_sm()
                        .font_weight(FontWeight::SEMIBOLD)
                        .child("Theme codes or links"),
                )
                .child(
                    Input::new(&self.code)
                        .aria_label("Theme codes or links")
                        .when(wrong, |input| input.border_color(cx.theme().danger))
                        .disabled(waiting),
                )
                .children(status)
                .children(self.signing_in_box(cx))
                .child(
                    h_flex()
                        .gap_3()
                        .my_2()
                        .text_xs()
                        .text_color(cx.theme().muted_foreground)
                        .child(div().flex_1().h(px(1.)).bg(cx.theme().border))
                        .child("OR USE A FILE OR JSON")
                        .child(div().flex_1().h(px(1.)).bg(cx.theme().border)),
                )
        });
        let fields = v_flex()
            .id("themespace-import-fields")
            .flex_shrink(1.)
            .min_h_0()
            .overflow_y_scrollbar()
            .gap_2()
            .children(self.say(cx))
            .children(code)
            .child(self.drop_zone(waiting, cx))
            .child(
                div()
                    .text_sm()
                    .font_weight(FontWeight::SEMIBOLD)
                    .child("Theme JSON"),
            )
            .child(
                div()
                    .font_family(cx.theme().mono_font_family.clone())
                    .child(
                        Textarea::new(&self.json)
                            .aria_label("Theme JSON")
                            .disabled(waiting),
                    ),
            );
        let cancel = (!self.is_signing_in()).then(|| {
            Button::new("themespace-cancel-import")
                .label("Cancel")
                .outline()
                .on_click(cx.listener(|this, _, _, cx| {
                    this.message = None;
                    match this.has_more() {
                        true => {
                            if let Some(browser) = &mut this.browser {
                                browser.importing = false;
                            }
                            cx.notify();
                        }
                        false => this.close_browser(cx),
                    }
                }))
        });
        v_flex()
            .flex_shrink(1.)
            .min_h_0()
            .gap_3()
            .child(fields)
            .child(
                h_flex().justify_end().gap_2().children(cancel).child(
                    Button::new("themespace-import-theme")
                        .icon(icon::add())
                        .label("Import")
                        .when(ready, |b| b.primary())
                        .when(!ready, |b| b.outline())
                        .disabled(!ready)
                        .on_click(cx.listener(|this, _, _, cx| this.import_entered(cx))),
                ),
            )
    }

    /// The code if one was typed, or else the JSON.
    fn entered(&self, cx: &App) -> String {
        match self.code.read(cx).value().trim() {
            "" => self.json.read(cx).value().trim().to_owned(),
            code => code.to_owned(),
        }
    }

    pub(super) fn import_entered(&mut self, cx: &mut Context<Self>) {
        let entry = self.entered(cx);
        if entry.is_empty() || self.is_looking_up() || self.is_signing_in() {
            return;
        }
        self.bring(entry, cx);
    }

    /// Takes theme files, chosen or dropped.
    fn drop_zone(&self, off: bool, cx: &mut Context<Self>) -> impl IntoElement + use<> {
        let accent = cx.theme().ring;
        card(cx)
            .id("themespace-theme-file")
            .px_4()
            .py_3()
            .drag_over::<ExternalPaths>(move |d, _, _, _| d.border_2().border_color(accent))
            .on_drop(cx.listener(move |this, paths: &ExternalPaths, _, cx| {
                if !off {
                    this.read_theme_files(paths.paths().to_vec(), cx);
                }
            }))
            .child(
                h_flex()
                    .justify_between()
                    .gap_3()
                    .child(
                        v_flex()
                            .gap(px(3.))
                            .child(div().font_weight(FontWeight::SEMIBOLD).child("Theme files"))
                            .child(quiet("Drop ThemeSpace .json files, or choose them", cx)),
                    )
                    .child(
                        Button::new("themespace-choose-file")
                            .icon(icon::import())
                            .label("Choose files")
                            .outline()
                            .small()
                            .disabled(off || self.file.is_some())
                            .on_click(cx.listener(|this, _, _, cx| {
                                this.choose_theme_files(cx);
                            })),
                    ),
            )
    }

    /// Asks for theme files, and brings in what's in them.
    #[cfg(target_family = "wasm")]
    fn choose_theme_files(&mut self, cx: &mut Context<Self>) {
        let chosen = rfd::AsyncFileDialog::new()
            .add_filter("Themes", &["json"])
            .pick_files();
        self.message = None;
        self.file = Some(cx.spawn(async move |this, cx| {
            let mut files = Vec::new();
            for file in chosen.await.unwrap_or_default() {
                files.push((file.file_name(), theme_text(file.read().await)));
            }
            let _ = this.update(cx, |this, cx| {
                this.file = None;
                this.bring_files(files, cx);
            });
        }));
        cx.notify();
    }

    /// Asks for theme files, and brings in what's in them.
    #[cfg(not(target_family = "wasm"))]
    fn choose_theme_files(&mut self, cx: &mut Context<Self>) {
        let chosen = cx.prompt_for_paths(gpui_kit::PathPromptOptions {
            files: true,
            directories: false,
            multiple: true,
            prompt: Some("Import".into()),
        });
        self.message = None;
        self.file = Some(cx.spawn(async move |this, cx| {
            let paths = match chosen.await {
                Ok(Ok(Some(paths))) => paths,
                _ => Vec::new(),
            };
            let _ = this.update(cx, |this, cx| {
                this.file = None;
                this.read_theme_files(paths, cx);
            });
        }));
        cx.notify();
    }

    fn read_theme_files(&mut self, paths: Vec<PathBuf>, cx: &mut Context<Self>) {
        let reading = cx.background_executor().spawn(async move {
            let read = |path: &PathBuf| {
                let name = path.file_name().unwrap_or_default().to_string_lossy();
                (name.into_owned(), theme_file(path))
            };
            paths.iter().map(read).collect()
        });
        self.file = Some(cx.spawn(async move |this, cx| {
            let files = reading.await;
            let _ = this.update(cx, |this, cx| {
                this.file = None;
                this.bring_files(files, cx);
            });
        }));
        cx.notify();
    }

    fn bring_files(&mut self, files: Vec<(String, Result<String, Error>)>, cx: &mut Context<Self>) {
        // Nobody chose any.
        if !files.is_empty() {
            self.message = None;
            self.show(Bring::files(files).done(), true, cx);
        }
        cx.notify();
    }

    /// Brings in what was typed or pasted: codes, links, or themes as JSON.
    pub(super) fn bring(&mut self, entered: String, cx: &mut Context<Self>) {
        let bring = Bring::typed(&entered, self.is_online());
        self.message = None;
        #[cfg(feature = "online")]
        if bring.asks() {
            return self.look_up(bring, entered, cx);
        }
        self.show(
            bring.done(),
            entered.trim_start().starts_with(['{', '[']),
            cx,
        );
    }

    /// Shows what was brought in before anything is kept. `known` is one theme that says
    /// itself what it is, which the app wears at once.
    pub(super) fn show(&mut self, brought: Brought, known: bool, cx: &mut Context<Self>) {
        let Brought {
            mut themes,
            problem,
            ..
        } = brought;
        if known && themes.len() == 1 && problem.is_none() {
            return self.try_on(themes.remove(0), cx);
        }
        if !themes.is_empty() {
            let browser = self.browser.get_or_insert(Browser {
                shown: PAGE,
                ..Browser::default()
            });
            browser.importing = true;
            browser.found = themes;
            browser.left.clear();
        }
        self.message = problem.map(|text| Message::Problem(text.into()));
        cx.notify();
    }

    fn another(&self, cx: &mut Context<Self>) -> Button {
        Button::new("themespace-another")
            .label("Choose another")
            .outline()
            .on_click(cx.listener(|this, _, _, cx| {
                this.message = None;
                if let Some(browser) = &mut this.browser {
                    browser.found.clear();
                }
                cx.notify();
            }))
    }

    /// Several themes someone brought, to choose which to keep.
    pub(super) fn several(&mut self, cx: &mut Context<Self>) -> Div {
        let Some(browser) = &self.browser else {
            return div();
        };
        let (found, left) = (browser.found.clone(), browser.left.clone());
        let (all, chosen) = (found.len(), found.len() - left.len());
        let row = |i: usize| {
            h_flex()
                .gap_3()
                .min_h(px(44.))
                .px(px(14.))
                .py(px(6.))
                .when(i > 0, |d| d.border_t_1().border_color(cx.theme().border))
        };
        let every = Checkbox::new("themespace-all")
            .label(format!("All {}", account::themes(all)))
            .checked(left.is_empty())
            .indeterminate(!left.is_empty() && chosen > 0)
            .on_click(cx.listener(move |this, _: &bool, _, cx| {
                if let Some(browser) = &mut this.browser {
                    browser.left = match browser.left.is_empty() {
                        true => (0..all).collect(),
                        false => BTreeSet::new(),
                    };
                }
                cx.notify();
            }));
        let mut list = card(cx).child(row(0).font_weight(FontWeight::SEMIBOLD).child(every));
        for (i, added) in found.iter().enumerate() {
            let theme = &added.theme;
            let circles = [Appearance::Light, Appearance::Dark]
                .into_iter()
                .filter_map(|appearance| self.circles.get(theme, appearance))
                .map(|image| gpui_kit::img(image).size(px(28.)));
            let tick = Checkbox::new(("themespace-pick", i))
                .accessibility_label(theme.name.clone())
                .checked(!left.contains(&i))
                .on_click(cx.listener(move |this, _: &bool, _, cx| this.tick(i, cx)));
            list = list.child(
                row(i + 1).child(tick).child(
                    h_flex()
                        .id(("themespace-picked", i))
                        .flex_1()
                        .min_w_0()
                        .gap_3()
                        .cursor_pointer()
                        .on_click(cx.listener(move |this, _, _, cx| this.tick(i, cx)))
                        .child(
                            h_flex()
                                .flex_none()
                                .w(px(62.))
                                .gap(px(6.))
                                .children(circles),
                        )
                        .child(
                            v_flex()
                                .min_w_0()
                                .child(
                                    div()
                                        .truncate()
                                        .text_sm()
                                        .font_weight(FontWeight::SEMIBOLD)
                                        .child(theme.name.clone()),
                                )
                                .child(
                                    div()
                                        .truncate()
                                        .text_xs()
                                        .text_color(cx.theme().muted_foreground)
                                        .child(format!("By {}", theme.author)),
                                ),
                        ),
                ),
            );
        }
        let fields = v_flex()
            .id("themespace-several")
            .flex_shrink(1.)
            .min_h_0()
            .overflow_y_scrollbar()
            .gap_2()
            .children(self.say(cx))
            .children(self.signing_in_box(cx))
            .child(list);
        let add = Button::new("themespace-add-several")
            .icon(icon::add())
            .label(format!("Add {}", account::themes(chosen)))
            .when(chosen > 0, |b| b.primary())
            .when(chosen == 0, |b| b.outline())
            .disabled(chosen == 0)
            .on_click(cx.listener(|this, _, _, cx| this.add_ticked(cx)));
        v_flex()
            .flex_shrink(1.)
            .min_h_0()
            .gap_3()
            .child(fields)
            .child(
                h_flex()
                    .justify_end()
                    .gap_2()
                    .child(self.another(cx))
                    .child(add),
            )
    }

    fn tick(&mut self, i: usize, cx: &mut Context<Self>) {
        if let Some(browser) = &mut self.browser
            && !browser.left.remove(&i)
        {
            browser.left.insert(i);
        }
        cx.notify();
    }

    /// Keeps the ticked ones. Which themes are in use stays as it is.
    fn add_ticked(&mut self, cx: &mut Context<Self>) {
        let Some(browser) = self.browser.take() else {
            return;
        };
        let found = browser.found.into_iter().enumerate();
        let ticked = found.filter(|(i, _)| !browser.left.contains(i));
        let themes: Vec<_> = ticked.map(|(_, added)| added).collect();
        let text = format!("Added {}.", account::themes(themes.len()));
        self.change(cx, |s| _ = s.insert_all(themes));
        self.tell(text, cx);
    }

    /// The card of a theme someone brought, before they decide.
    pub(super) fn found(&mut self, found: Added, cx: &mut Context<Self>) -> Div {
        let card = self.found_card(&found.theme, cx);
        let (another, sign_in) = (self.another(cx), self.signing_in_box(cx));
        let (tried, added) = (found.clone(), found);
        v_flex()
            .gap_3()
            .children(self.say(cx))
            .children(sign_in)
            .child(card)
            .child(
                h_flex()
                    .justify_end()
                    .gap_2()
                    .child(another)
                    .child(
                        Button::new("themespace-add-found")
                            .icon(icon::add())
                            .label("Add")
                            .outline()
                            .on_click(cx.listener(move |this, _, _, cx| {
                                let mut id = String::new();
                                this.stop_trying(cx);
                                this.change(cx, |s| {
                                    id = s.insert_all(vec![added.clone()]).remove(0);
                                    s.choose(&id);
                                });
                                this.use_added(&id, cx);
                            })),
                    )
                    .child(
                        Button::new("themespace-try")
                            .track_focus(&self.try_focus)
                            .label("Try it")
                            .primary()
                            .on_click(
                                cx.listener(move |this, _, _, cx| this.try_on(tried.clone(), cx)),
                            ),
                    ),
            )
    }

    pub(super) fn use_added(&mut self, id: &str, cx: &mut Context<Self>) {
        self.browser = None;
        let text = format!("Now using {}.", name_of(settings(cx), id));
        self.tell(text, cx);
    }
}

/// The text of a theme file.
pub(super) fn theme_file(path: &std::path::Path) -> Result<String, Error> {
    let unreadable = || Error("That file couldn't be opened. Choose another.".to_owned());
    let size = std::fs::metadata(path).map_err(|_| unreadable())?.len();
    if size > THEME_LIMIT {
        return Err(too_big());
    }
    theme_text(std::fs::read(path).map_err(|_| unreadable())?)
}

fn too_big() -> Error {
    Error("Choose a theme file smaller than 1 MB.".to_owned())
}

fn theme_text(bytes: Vec<u8>) -> Result<String, Error> {
    if bytes.len() as u64 > THEME_LIMIT {
        return Err(too_big());
    }
    let text = String::from_utf8(bytes)
        .map_err(|_| Error("That file isn't a theme. Choose a ThemeSpace JSON file.".to_owned()))?;
    Ok(text.trim_start_matches('\u{feff}').to_owned())
}

/// Asks for a file in a web page, where GPUI can't. Nothing when they closed the window.
#[cfg(target_family = "wasm")]
pub(super) fn choose(
    name: &str,
    endings: &[&str],
) -> impl Future<Output = Option<Vec<u8>>> + use<> {
    let window = rfd::AsyncFileDialog::new()
        .add_filter(name, endings)
        .pick_file();
    async move { Some(window.await?.read().await) }
}
