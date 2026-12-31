//! Bringing in themes with codes, files or pasted JSON.
use std::path::PathBuf;

use gpui_kit::{
    ExternalPaths,
    component::{
        checkbox::Checkbox,
        input::{Input, Textarea},
    },
};
use themespace::{Bring, Brought, Error, write_codes};

use super::*;

pub(super) const EXAMPLE: &str =
    "{\n  \"schemaVersion\": 1,\n  \"name\": \"Rosewood\",\n  \"modes\": { … }\n}";

/// The ways to bring in a theme.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) enum Way {
    Codes,
    Files,
    Json,
}

/// A field, and what happens as someone types in it.
pub(super) type Entry<T> = (Entity<T>, Subscription);

pub(super) fn code_field(
    window: &mut Window,
    cx: &mut Context<AppearancePanel>,
) -> Entry<InputState> {
    let field = cx.new(|cx| InputState::new(window, cx).placeholder("KQMX-HTZR"));
    let typed = cx.subscribe_in(
        &field,
        window,
        |this, field, event, window, cx| match event {
            InputEvent::Change => {
                let mut more = Vec::new();
                field.update(cx, |field, cx| {
                    let text = field.value();
                    let mut at = field.cursor_position();
                    let (mut all, caret) = write_codes(&text, at.character as usize);
                    let first = all.remove(0);
                    if first != text.as_ref() {
                        field.set_value(first, window, cx);
                        at.character = caret as u32;
                        field.set_cursor_position(at, window, cx);
                    }
                    more = all;
                });
                // A list that was pasted gets a field for each.
                let place = this.codes.iter().position(|(other, _)| other == field);
                if let Some(place) = place.filter(|_| !more.is_empty()) {
                    let each = more.into_iter().map(|text| {
                        let entry = code_field(window, cx);
                        entry
                            .0
                            .update(cx, |field, cx| field.set_value(text, window, cx));
                        entry
                    });
                    let each: Vec<_> = each.collect();
                    let last = each.last().map(|(field, _)| field.clone());
                    this.codes.splice(place + 1..place + 1, each);
                    if let Some(last) = last {
                        last.update(cx, |field, cx| field.focus(window, cx));
                    }
                    this.import_scroll.scroll_to_bottom();
                }
                this.message = None;
                cx.notify();
            }
            InputEvent::PressEnter { .. } => this.import_entered(cx),
            _ => {}
        },
    );
    (field, typed)
}

pub(super) fn json_field(
    window: &mut Window,
    cx: &mut Context<AppearancePanel>,
) -> Entry<TextareaState> {
    let field = cx.new(|cx| TextareaState::new(window, cx).rows(9).placeholder(EXAMPLE));
    let typed = cx.subscribe(&field, |this, _, event, cx| {
        if matches!(event, InputEvent::Change) {
            this.message = None;
            cx.notify();
        }
    });
    (field, typed)
}

const THEME_LIMIT: u64 = 1024 * 1024;

impl AppearancePanel {
    pub(super) fn import(&mut self, _: &mut Window, cx: &mut Context<Self>) -> Div {
        let waiting = self.is_looking_up() || self.is_signing_in();
        let way = self.way();
        let entered = self.entered(cx);
        let ready = !waiting && !entered.is_empty();
        let problem = match &self.message {
            None | Some(Message::Done(_)) => None,
            Some(Message::Problem(text)) => Some(text.clone()),
            #[cfg(feature = "online")]
            Some(Message::Locked(text, _)) => Some(text.clone()),
        };
        let is_wrong = |code: &str| {
            let one = entered.len() == 1;
            !code.is_empty() && problem.as_ref().is_some_and(|p| one || p.contains(code))
        };
        let code = (way == Way::Codes).then(|| {
            let fields = self.codes.iter().enumerate().map(|(i, (field, _))| {
                let wrong = is_wrong(field.read(cx).value().trim());
                let pasted = field.clone();
                let input = Input::new(field)
                    .aria_label(named("Theme codes or links", i))
                    .on_paste(move |item, window, cx| {
                        // A field with one line would join the lines of a list.
                        let text = item.text().unwrap_or_default();
                        let list = text.trim();
                        if !list.contains('\n') || list.starts_with(['{', '[']) {
                            return false;
                        }
                        pasted.update(cx, |field, cx| {
                            field.replace(list.replace('\n', ","), window, cx);
                            cx.emit(InputEvent::Change);
                        });
                        true
                    })
                    .when(wrong, |input| input.border_color(cx.theme().danger))
                    .disabled(waiting);
                let remove = cx.listener(move |this, _, _, cx| {
                    drop(this.codes.remove(i));
                    this.message = None;
                    cx.notify();
                });
                entry_row(input, "code", i, waiting, remove)
            });
            v_flex()
                .gap_2()
                .child(
                    div()
                        .text_sm()
                        .font_weight(FontWeight::SEMIBOLD)
                        .child("Theme codes or links"),
                )
                .children(fields)
                .child(quiet(
                    "From a theme's page on ThemeSpace, or someone who shared theirs.",
                    cx,
                ))
        });
        let jsons: Vec<_> = self
            .jsons
            .iter()
            .enumerate()
            .map(|(i, (field, _))| {
                let area = div()
                    .font_family(cx.theme().mono_font_family.clone())
                    .child(
                        Textarea::new(field)
                            .aria_label(named("Theme JSON", i))
                            .disabled(waiting),
                    );
                let remove = cx.listener(move |this, _, _, cx| {
                    drop(this.jsons.remove(i));
                    this.message = None;
                    cx.notify();
                });
                entry_row(area, "JSON", i, waiting, remove)
            })
            .collect();
        let (label, blank) = match way {
            Way::Json => {
                let last = self.jsons.last();
                let text = last.map(|(field, _)| field.read(cx).value());
                ("Add another JSON", text)
            }
            _ => {
                let last = self.codes.last();
                let text = last.map(|(field, _)| field.read(cx).value());
                ("Add another code", text)
            }
        };
        let blank = blank.is_none_or(|text| text.trim().is_empty());
        let another = (way != Way::Files && !self.is_looking_up()).then(|| {
            Button::new("themespace-another-entry")
                .icon(icon::add())
                .label(label)
                .outline()
                .disabled(waiting || blank)
                .on_click(cx.listener(move |this, _, window, cx| {
                    if way == Way::Json {
                        let entry = json_field(window, cx);
                        entry.0.update(cx, |field, cx| field.focus(window, cx));
                        this.jsons.push(entry);
                    } else {
                        let entry = code_field(window, cx);
                        entry.0.update(cx, |field, cx| field.focus(window, cx));
                        this.codes.push(entry);
                    }
                    this.import_scroll.scroll_to_bottom();
                    this.message = None;
                    cx.notify();
                }))
        });
        let looking = self.is_looking_up().then(|| {
            h_flex()
                .gap_2()
                .text_sm()
                .child(spinner())
                .child("Looking it up…")
        });
        let json = (way == Way::Json).then(|| {
            v_flex()
                .gap_2()
                .child(
                    div()
                        .text_sm()
                        .font_weight(FontWeight::SEMIBOLD)
                        .child("Theme JSON"),
                )
                .children(jsons)
        });
        let files = (way == Way::Files).then(|| self.drop_zone(waiting, cx));
        let ways = [
            (Way::Codes, "Codes"),
            (Way::Files, "Files"),
            (Way::Json, "JSON"),
        ]
        .into_iter()
        .filter(|(other, _)| self.is_online() || *other != Way::Codes)
        .map(|(other, label)| {
            Button::new(SharedString::from(format!("themespace-import-{label}")))
                .label(label)
                .ghost()
                .small()
                .selected(way == other)
                .on_click(cx.listener(move |this, _, _, cx| {
                    if let Some(browser) = &mut this.browser {
                        browser.way = Some(other);
                    }
                    this.message = None;
                    cx.notify();
                }))
        });
        let ways = h_flex().gap_0p5().children(ways.collect::<Vec<_>>());
        let fields = v_flex()
            .relative()
            .flex_1()
            .min_h_0()
            // Room for the outlines at its edges, which scrolling would cut off.
            .when(files.is_none(), |fields| fields.m(px(-4.)))
            .child(match files {
                Some(files) => files.into_any_element(),
                None => div()
                    .id("themespace-import-fields")
                    .size_full()
                    .p_1()
                    .overflow_y_scroll()
                    .track_scroll(&self.import_scroll)
                    .children(code)
                    .children(json)
                    .into_any_element(),
            })
            .vertical_scrollbar(&self.import_scroll);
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
            .flex_1()
            .min_h_0()
            .gap_3()
            .child(ways)
            .children(self.say(cx))
            .children(self.signing_in_box(cx))
            .child(fields)
            .child(
                // A file comes in as soon as it's chosen.
                h_flex()
                    .gap_2()
                    .children(another)
                    .children(looking)
                    .child(div().flex_1())
                    .children(cancel)
                    .children((way != Way::Files).then(|| {
                        Button::new("themespace-import-theme")
                            .icon(icon::add())
                            .label("Import")
                            .when(ready, |b| b.primary())
                            .when(!ready, |b| b.outline())
                            .disabled(!ready)
                            .on_click(cx.listener(|this, _, _, cx| this.import_entered(cx)))
                    })),
            )
    }

    fn way(&self) -> Way {
        let chosen = self.browser.as_ref().and_then(|b| b.way);
        chosen.unwrap_or(match self.is_online() {
            true => Way::Codes,
            false => Way::Files,
        })
    }

    /// What's in the fields they see.
    fn entered(&self, cx: &App) -> Vec<String> {
        let all: Vec<_> = match self.way() {
            Way::Codes => self.codes.iter().map(|(f, _)| f.read(cx).value()).collect(),
            Way::Files => Vec::new(),
            Way::Json => self.jsons.iter().map(|(f, _)| f.read(cx).value()).collect(),
        };
        let all = all.iter().map(|text| text.trim().to_owned());
        all.filter(|text| !text.is_empty()).collect()
    }

    pub(super) fn import_entered(&mut self, cx: &mut Context<Self>) {
        let entered = self.entered(cx);
        if entered.is_empty() || self.is_looking_up() || self.is_signing_in() {
            return;
        }
        self.bring(entered, cx);
    }

    /// Takes theme files, chosen or dropped.
    fn drop_zone(&self, off: bool, cx: &mut Context<Self>) -> impl IntoElement + use<> {
        let accent = cx.theme().ring;
        card(cx)
            .id("themespace-theme-file")
            .size_full()
            .drag_over::<ExternalPaths>(move |d, _, _, _| d.border_2().border_color(accent))
            .on_drop(cx.listener(move |this, paths: &ExternalPaths, _, cx| {
                if !off {
                    this.read_theme_files(paths.paths().to_vec(), cx);
                }
            }))
            .child(
                v_flex()
                    .size_full()
                    .items_center()
                    .justify_center()
                    .gap_3()
                    .child(
                        v_flex()
                            .items_center()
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
    pub(super) fn bring(&mut self, entered: Vec<String>, cx: &mut Context<Self>) {
        let bring = Bring::entered(&entered, self.is_online());
        self.message = None;
        #[cfg(feature = "online")]
        if bring.asks() {
            return self.look_up(bring, entered, cx);
        }
        let known = matches!(&entered[..], [one] if one.starts_with(['{', '[']));
        self.show(bring.done(), known, cx);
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
            .flex_1()
            .min_h_0()
            .overflow_y_scrollbar()
            .child(list);
        let add = Button::new("themespace-add-several")
            .icon(icon::add())
            .label(format!("Add {}", account::themes(chosen)))
            .when(chosen > 0, |b| b.primary())
            .when(chosen == 0, |b| b.outline())
            .disabled(chosen == 0)
            .on_click(cx.listener(|this, _, _, cx| this.add_ticked(cx)));
        v_flex()
            .flex_1()
            .min_h_0()
            .gap_3()
            .children(self.say(cx))
            .children(self.signing_in_box(cx))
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
            .flex_1()
            .min_h_0()
            .gap_3()
            .children(self.say(cx))
            .children(sign_in)
            .child(card.flex_1().min_h_0().justify_center())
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

/// What the first field and the ones under it are called aloud.
fn named(title: &str, i: usize) -> SharedString {
    match i {
        0 => title.to_owned().into(),
        i => format!("{title} {}", i + 1).into(),
    }
}

/// A field, with a way to take it out again if it isn't the first.
fn entry_row(
    field: impl IntoElement,
    one: &str,
    i: usize,
    off: bool,
    remove: impl Fn(&gpui_kit::ClickEvent, &mut Window, &mut App) + 'static,
) -> Div {
    let remove = (i > 0).then(|| {
        let label = format!("Remove {one} {}", i + 1);
        icon_button(
            format!("themespace-remove-{one}-{i}"),
            icon::close(),
            "Remove",
            label,
        )
        .disabled(off)
        .on_click(remove)
    });
    h_flex()
        .gap_1()
        .child(div().flex_1().min_w_0().child(field))
        .children(remove)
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
