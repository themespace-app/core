//! "Add a theme": every theme, and a way to bring one in.
use gpui_kit::{
    Anchor, KeyDownEvent, anchored,
    component::menu::{DropdownMenu as _, PopupMenuItem},
    deferred, point,
};

use super::*;

impl AppearancePanel {
    pub(super) fn open_browser(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        #[cfg(feature = "online")]
        {
            self.login_read = None;
            self.saved = Saved::default();
        }
        for input in [&self.search, &self.code] {
            input.update(cx, |input, cx| input.set_value("", window, cx));
        }
        self.json
            .update(cx, |input, cx| input.set_value("", window, cx));
        self.message = None;
        self.browser = Some(Browser {
            shown: PAGE,
            // Everything else is on the first page already.
            importing: !self.has_more(),
            ..Browser::default()
        });
        self.circles.clear(cx);
        cx.notify();
    }

    pub(super) fn close_browser(&mut self, cx: &mut Context<Self>) {
        self.browser = None;
        self.message = None;
        cx.notify();
    }

    pub(super) fn open_tab(
        &mut self,
        tab: Tab,
        collection: Option<&'static str>,
        cx: &mut Context<Self>,
    ) {
        let favorites = settings(cx).search(Tab::Favorites, "").into_iter();
        let starred = favorites.map(|t| t.id.clone()).collect();
        if let Some(browser) = &mut self.browser {
            browser.tab = tab;
            browser.collection = collection;
            browser.starred = starred;
            browser.shown = PAGE;
        }
        self.message = None;
        self.load_explore(false, cx);
        cx.notify();
    }

    /// Over the whole window, with the window's middle for itself.
    pub(super) fn browser_window(
        &mut self,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Option<AnyElement> {
        // Importing fits its fields; browsing keeps one size as lists come and go.
        let browser = self.browser.as_mut()?;
        let importing = browser.importing;
        // The field that had the keyboard is gone when the page changes.
        let page = Some((importing, browser.found.len()));
        if std::mem::replace(&mut browser.focused, page) != page {
            let start = match browser.found.len() {
                1 => &self.try_focus,
                _ => &self.browser_focus,
            };
            window.focus(start, cx);
        }
        let screen = window.viewport_size();
        let width = (screen.width - px(40.)).min(px(780.));
        let height = (screen.height - px(48.)).min(px(680.));
        let content = self.browse(window, cx);
        let dialog = v_flex()
            .id("themespace-add")
            .track_focus(&self.browser_focus)
            .on_key_down(cx.listener(|this, event: &KeyDownEvent, _, cx| {
                if event.keystroke.key == "escape" {
                    cx.stop_propagation();
                    this.close_browser(cx);
                }
            }))
            .occlude()
            .w(width)
            .when(importing, |d| d.max_h(height))
            .when(!importing, |d| d.h(height))
            .p(px(22.))
            .gap_2()
            .rounded(cx.theme().radius_lg)
            .border_1()
            .border_color(cx.theme().border)
            .bg(cx.theme().background)
            .text_color(cx.theme().foreground)
            .shadow_lg()
            .test_support()
            // Clicks inside aren't clicks on the shade.
            .on_click(|_, _, cx| cx.stop_propagation())
            .child(content);
        let shade = div()
            .id("themespace-shade")
            .occlude()
            .w(screen.width)
            .h(screen.height)
            .flex()
            .items_center()
            .justify_center()
            .bg(gpui_kit::black().opacity(0.5))
            .on_click(cx.listener(|this, _, _, cx| this.close_browser(cx)))
            .child(dialog);
        Some(
            deferred(
                anchored()
                    .anchor(Anchor::TopLeft)
                    .position(point(px(0.), px(0.)))
                    .child(shade),
            )
            .into_any_element(),
        )
    }

    fn browse(&mut self, window: &mut Window, cx: &mut Context<Self>) -> Div {
        let Some(browser) = &self.browser else {
            return div();
        };
        let (tab, shown, importing) = (browser.tab, browser.shown, browser.importing);
        let (collection, side) = (browser.collection, browser.side);
        let back = (importing && self.has_more()).then(|| {
            icon_button("themespace-back", icon::back(), "Back", "Back").on_click(cx.listener(
                |this, _, _, cx| {
                    if let Some(browser) = &mut this.browser {
                        browser.importing = false;
                        browser.found.clear();
                    }
                    this.message = None;
                    cx.notify();
                },
            ))
        });
        let title = match importing {
            true => "Import themes",
            false => "Add a theme",
        };
        let header = h_flex()
            .gap_2()
            .children(back)
            .child(
                div()
                    .text_lg()
                    .font_weight(FontWeight::SEMIBOLD)
                    .child(title),
            )
            .child(div().flex_1())
            .children(self.account_line(cx))
            .child(
                icon_button("themespace-close", icon::close(), "Close", "Close")
                    .on_click(cx.listener(|this, _, _, cx| this.close_browser(cx))),
            );
        let page = v_flex().size_full().min_h_0().gap_2().child(header);
        match &browser.found[..] {
            [] => {}
            [one] => return page.child(self.found(one.clone(), cx)),
            _ => return page.child(self.several(cx)),
        }
        if importing {
            return page.child(self.import(window, cx));
        }
        let search = h_flex()
            .gap_2()
            .child(
                gpui_kit::component::input::Input::new(&self.search)
                    .aria_label("Search themes")
                    .prefix(icon::search().text_color(cx.theme().muted_foreground))
                    .flex_1(),
            )
            .child(
                Button::new("themespace-import")
                    .icon(icon::import())
                    .label("Import")
                    .outline()
                    .on_click(cx.listener(|this, _, _, cx| {
                        if let Some(browser) = &mut this.browser {
                            browser.importing = true;
                        }
                        this.message = None;
                        cx.notify();
                    })),
            );
        let tabs = Tab::EVERY
            .into_iter()
            .filter(|tab| {
                let is_empty = Collection::all().is_empty() && !self.is_online();
                *tab != Tab::Collections || !is_empty
            })
            .map(|other| {
                Button::new(SharedString::from(
                    format!("themespace-{other:?}").to_lowercase(),
                ))
                .label(other.label())
                .ghost()
                .small()
                .selected(tab == other)
                .on_click(cx.listener(move |this, _, _, cx| this.open_tab(other, None, cx)))
            })
            .collect::<Vec<_>>();
        #[cfg(feature = "online")]
        let account = match tab {
            Tab::Mine if self.online => self.own_account(cx),
            _ => None,
        };
        #[cfg(not(feature = "online"))]
        let account: Option<Div> = None;
        let tabs = h_flex()
            .gap_2()
            .items_start()
            .justify_between()
            .child(h_flex().flex_wrap().gap_0p5().children(tabs))
            .child(self.sides(side, cx));
        let inside = collection.map(|name| {
            h_flex()
                .gap_2()
                .child(
                    icon_button(
                        "themespace-collections-back",
                        icon::back(),
                        "All collections",
                        "All collections",
                    )
                    .on_click(cx.listener(|this, _, _, cx| {
                        this.open_tab(Tab::Collections, None, cx);
                    })),
                )
                .child(heading(name))
        });
        let page = page
            .child(search)
            .child(tabs)
            .children(inside)
            .children(self.say(cx));
        let scrolled = |id: String| {
            v_flex()
                .id(SharedString::from(id))
                .flex_1()
                .min_h_0()
                .overflow_y_scrollbar()
                .gap_2()
                .pb_2()
        };
        if self.browser.as_ref().is_some_and(Browser::is_choosing) {
            let all = self.collections(side, cx);
            return page.child(scrolled("themespace-collections-list".to_owned()).child(all));
        }
        let list = self.list(cx);
        let left = list.len().saturating_sub(shown);
        let query = self.search.read(cx).value().trim().to_owned();
        let cards = self.cards(&list[..shown.min(list.len())], true, cx);
        let elsewhere = (tab == Tab::All && !query.is_empty() && self.is_online()).then(|| {
            h_flex().justify_center().child(
                Button::new("themespace-search-there")
                    .icon(icon::search())
                    .label(format!("Search ThemeSpace for “{query}”"))
                    .outline()
                    .small()
                    .on_click(cx.listener(|this, _, _, cx| {
                        this.open_tab(Tab::Collections, Some(Collection::COMMUNITY), cx);
                    })),
            )
        });
        let more = (left > 0).then(|| {
            h_flex().child(
                Button::new("themespace-more")
                    .label(format!("Show more ({left} left)"))
                    .outline()
                    .small()
                    .on_click(cx.listener(|this, _, _, cx| {
                        if let Some(browser) = &mut this.browser {
                            browser.shown += PAGE * 2;
                        }
                        cx.notify();
                    })),
            )
        });
        let empty = list.is_empty();
        let nothing = empty.then(|| self.nothing(&query, cx));
        let missing = (!empty && tab == Tab::Mine)
            .then(|| self.missing(cx))
            .flatten();
        page.children(account).child(
            scrolled(format!("themespace-list-{tab:?}-{collection:?}"))
                .children(nothing)
                .when(!empty, |d| d.child(cards))
                .children(missing)
                .children(elsewhere)
                .children(more),
        )
    }

    /// Light, dark or both, at the end of the tabs.
    fn sides(&self, side: Option<Appearance>, cx: &mut Context<Self>) -> impl IntoElement + use<> {
        let picture = match side {
            None => icon::both(),
            Some(Appearance::Light) => icon::sun(),
            Some(Appearance::Dark) => icon::moon(),
        };
        let panel = cx.weak_entity();
        Button::new("themespace-side")
            .child(
                h_flex()
                    .gap_1()
                    .child(picture.with_size(px(15.)))
                    .child(icon::down().with_size(px(12.))),
            )
            .ghost()
            .small()
            .tooltip("Light or dark")
            .accessibility_label(format!("Light or dark: {}", side_name(side)))
            .dropdown_menu_with_anchor(Anchor::TopRight, move |menu, _, _| {
                let choices = [None, Some(Appearance::Light), Some(Appearance::Dark)];
                choices.into_iter().fold(menu, |menu, choice| {
                    let panel = panel.clone();
                    let item = PopupMenuItem::new(side_name(choice));
                    let item = match side == choice {
                        true => item.icon(icon::check()),
                        false => item,
                    };
                    menu.item(item.on_click(move |_, _, cx| {
                        let _ = panel.update(cx, |this, cx| {
                            if let Some(browser) = &mut this.browser {
                                browser.side = choice;
                                browser.shown = PAGE;
                            }
                            cx.notify();
                        });
                    }))
                })
            })
    }

    /// The collections to choose from, each with its first few themes.
    fn collections(&mut self, side: Option<Appearance>, cx: &mut Context<Self>) -> Div {
        let fits = |theme: &&Theme| side.is_none_or(|side| theme.palette(side).is_some());
        let mut all: Vec<(&'static str, Vec<&Theme>)> = Collection::all()
            .iter()
            .map(|c| (c.name, c.themes.iter().copied().filter(fits).collect()))
            .filter(|(_, themes): &(_, Vec<&Theme>)| !themes.is_empty())
            .collect();
        if self.is_online() {
            let first = ["Classics", "ThemeSpace"];
            let after = all.iter().filter(|(name, _)| first.contains(name)).count();
            all.insert(after, (Collection::COMMUNITY, Vec::new()));
        }
        if all.is_empty() {
            return self.nothing("", cx);
        }
        let cards: Vec<_> = all
            .iter()
            .map(|(name, themes)| self.collection(name, themes, side, cx))
            .collect();
        div().grid().grid_cols(3).gap(px(10.)).children(cards)
    }

    /// The themes of the open tab.
    fn list(&self, cx: &App) -> Vec<Entry> {
        let Some(browser) = &self.browser else {
            return Vec::new();
        };
        let tab = browser.tab;
        let query = self.search.read(cx).value();
        let here: Vec<&Theme> = match tab {
            Tab::Favorites => {
                let starred = browser.starred.iter();
                let themes = starred.filter_map(|id| settings(cx).find(id));
                themes.filter(|theme| theme.matches(&query)).collect()
            }
            Tab::Collections => {
                let mut all = Collection::all().iter();
                let open = all.find(|c| Some(c.name) == browser.collection);
                let themes = open.into_iter().flat_map(|c| c.themes.iter().copied());
                themes.filter(|theme| theme.matches(&query)).collect()
            }
            tab => settings(cx).search(tab, &query),
        };
        let here = here.into_iter().filter(|theme| browser.fits(theme));
        let list = here.map(|theme| Entry::here(settings(cx), theme));
        #[cfg(feature = "online")]
        if self.online {
            let there: &[Found] = match tab {
                Tab::Mine => self.saved.found.as_deref().unwrap_or_default(),
                _ if browser.is_published() => &self.explore.found,
                _ => &[],
            };
            // Results of the search before this one are still here at first.
            let there = there
                .iter()
                .filter(|found| found.theme.matches(&query) && browser.fits(&found.theme));
            let kept = |found: &&Found| {
                tab == Tab::Mine
                    && settings(cx)
                        .added()
                        .iter()
                        .any(|a| a.code.as_ref() == Some(&found.code))
            };
            return list
                .chain(there.filter(|f| !kept(f)).map(Entry::from))
                .collect();
        }
        list.collect()
    }

    /// Says that the account's themes aren't in the list yet, or why.
    fn missing(&self, cx: &mut Context<Self>) -> Option<Div> {
        #[cfg(feature = "online")]
        if let Some(problem) = self.saved.problem.clone() {
            return Some(
                h_flex().gap_2().child(quiet(problem, cx)).child(
                    Button::new("themespace-retry-saved")
                        .label("Try again")
                        .outline()
                        .small()
                        .on_click(cx.listener(|this, _, _, cx| {
                            this.saved.problem = None;
                            cx.notify();
                        })),
                ),
            );
        } else if self.saved.task.is_some() {
            return Some(
                h_flex()
                    .gap_2()
                    .child(spinner())
                    .child(quiet("Loading your ThemeSpace themes…", cx)),
            );
        }
        let _ = cx;
        None
    }

    /// Why there are no cards.
    fn nothing(&self, query: &str, cx: &mut Context<Self>) -> Div {
        let space = v_flex().items_center().gap_2().py_8().text_sm();
        let Some(browser) = &self.browser else {
            return space;
        };
        let (tab, side) = (browser.tab, side_name(browser.side).to_lowercase());
        #[cfg(feature = "online")]
        if tab == Tab::Mine
            && let Some(missing) = self.missing(cx)
        {
            return space.child(missing);
        }
        #[cfg(feature = "online")]
        if browser.is_published() {
            if let Some(problem) = self.explore.problem.clone() {
                let text = div()
                    .id("themespace-problem")
                    .role(Kind::Status)
                    .aria_label(problem.clone())
                    .child(problem)
                    .test_support();
                return space.child(text).child(
                    Button::new("themespace-retry")
                        .label("Try again")
                        .outline()
                        .small()
                        .on_click(cx.listener(|this, _, _, cx| this.load_explore(false, cx))),
                );
            }
            if self.explore.task.is_some() || self.explore.loaded.as_deref() != Some(query) {
                return space
                    .child(Spinner::new().icon(picture::loader()))
                    .child("Loading themes from ThemeSpace…");
            }
        }
        let (title, hint) = match tab {
            _ if !query.is_empty() => ("No themes found", "Try another name or author."),
            _ if browser.side.is_some() => (
                &*format!("No {side} themes here"),
                "Show all to see the others.",
            ),
            Tab::Favorites => ("No favorites yet", "Star a theme, and it's here next time."),
            Tab::Mine => (
                "No themes of your own yet",
                "Import one, or close this and create one.",
            ),
            _ => (
                "Nothing published yet",
                "Publish the first on themespace.app.",
            ),
        };
        space
            .child(heading("").child(status("themespace-nothing", title.to_owned())))
            .child(quiet("", cx).child(status("themespace-hint", hint)))
    }

    /// Fetches what people published that matches the search, after typing rests.
    #[cfg(feature = "online")]
    pub(super) fn load_explore(&mut self, typing: bool, cx: &mut Context<Self>) {
        let on_tab = self
            .browser
            .as_ref()
            .is_some_and(|b| b.is_published() && !b.importing);
        let query = self.search.read(cx).value().trim().to_owned();
        if !self.online || !on_tab || self.explore.loaded.as_ref() == Some(&query) {
            return;
        }
        let server = self.server.clone();
        self.explore.problem = None;
        self.explore.task = Some(cx.spawn(async move |this, cx| {
            if typing {
                let rest = std::time::Duration::from_millis(350);
                cx.background_executor().timer(rest).await;
            }
            let asked = query.clone();
            let answer = cx
                .background_executor()
                .spawn(async move { online::explore(&server, &asked) })
                .await;
            let _ = this.update(cx, |this, cx| {
                match answer {
                    Ok(found) => {
                        this.explore.found = found;
                        this.explore.loaded = Some(query);
                    }
                    Err(error) => {
                        this.explore.found.clear();
                        this.explore.loaded = None;
                        this.explore.problem = Some(error.to_string().into());
                    }
                }
                this.explore.task = None;
                cx.notify();
            });
        }));
        cx.notify();
    }
}

fn side_name(side: Option<Appearance>) -> &'static str {
    match side {
        None => "All",
        Some(Appearance::Light) => "Light",
        Some(Appearance::Dark) => "Dark",
    }
}
