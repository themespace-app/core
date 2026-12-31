//! Sharing themes with the other apps on this computer.
use std::time::Duration;

use gpui_kit::component::switch::Switch;
use themespace::hub::{Link, Pair};

use super::*;

/// Between looks at the folder.
const LOOK: Duration = Duration::from_millis(500);

#[derive(Default)]
pub(super) struct Sharing {
    link: Option<Link>,
    /// What the hub's window has on this app before someone accepts it.
    pub waiting: Option<Pair>,
    /// Looks at the folder while this app shares.
    looking: Option<Task<()>>,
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

    /// Takes in what other apps changed, and shares what this app did without the
    /// panel. While it shares, this happens on its own.
    pub(super) fn hear(&mut self, cx: &mut Context<Self>) {
        self.sync(settings(cx).clone(), Link::hear, cx);
        // After that, so what's accepted is saved before it stops waiting.
        let now = settings(cx).clone();
        let waiting = self.link().and_then(|link| link.waiting(&now));
        self.wait_for(waiting, cx);
        if !now.is_shared() || self.hub.is_none() {
            self.sharing.looking = None;
        } else if self.sharing.looking.is_none() {
            self.sharing.looking = Some(cx.spawn(async |this, cx| {
                loop {
                    cx.background_executor().timer(LOOK).await;
                    if this.update(cx, Self::hear).is_err() {
                        return;
                    }
                }
            }));
        }
    }

    fn wait_for(&mut self, waiting: Option<Pair>, cx: &mut Context<Self>) {
        if self.sharing.waiting == waiting {
            return;
        }
        self.sharing.waiting = waiting;
        // Its own, and then whatever goes over it.
        apply(settings(cx).clone(), cx);
        self.wear(cx);
        cx.notify();
    }

    /// Makes `next` the app's settings, in step with the other apps.
    pub(super) fn sync(
        &mut self,
        mut next: Settings,
        how: impl FnOnce(&mut Link, &mut Settings) -> Option<String>,
        cx: &mut Context<Self>,
    ) {
        let problem = self.link().and_then(|link| how(link, &mut next));
        if let Some(problem) = problem {
            self.message = Some(Message::Problem(problem.into()));
            cx.notify();
        }
        if next != *settings(cx) {
            apply(next, cx);
            cx.emit(Changed);
            cx.notify();
        }
    }

    pub(super) fn hub_card(&mut self, cx: &mut Context<Self>) -> Div {
        let now = settings(cx).clone();
        let Some(status) = self.link().map(|link| link.status(&now)) else {
            return div();
        };
        let has_hub = status.has_hub;
        let open = Button::new("themespace-open-hub")
            .label(if has_hub { "Open hub" } else { "Get hub" })
            .outline()
            .on_click(cx.listener(|this, _, _, cx| {
                if !this.link().is_some_and(|link| link.hub().open_window()) {
                    cx.open_url(themespace::hub::PAGE);
                }
            }));
        let switch = Switch::new("themespace-hub-switch")
            .checked(status.on)
            .accessibility_label("ThemeSpace Hub")
            .on_click(cx.listener(|this, on: &bool, _, cx| {
                this.message = None;
                this.sync(settings(cx).clone(), |link, s| link.turn(s, *on), cx);
                cx.notify();
            }));
        let head = h_flex()
            .gap_3()
            .justify_between()
            .px_4()
            .py(px(10.))
            .min_h(px(58.))
            .child(
                v_flex()
                    .min_w_0()
                    .gap(px(3.))
                    .child(
                        div()
                            .font_weight(FontWeight::SEMIBOLD)
                            .child("ThemeSpace Hub"),
                    )
                    .child(quiet(status.text, cx)),
            )
            .child(h_flex().flex_none().gap_3().child(open).child(switch));
        let clashes = status.clashes.into_iter().map(|clash| {
            let answer = |label: &'static str, keep, id: String| {
                Button::new(SharedString::from(format!("{label} {id}")))
                    .label(label)
                    .outline()
                    .small()
                    .on_click(cx.listener(move |this, _, _, cx| {
                        this.message = None;
                        let now = settings(cx).clone();
                        this.sync(now, |link, s| link.settle(s, &id, keep), cx);
                        cx.notify();
                    }))
            };
            let answers = h_flex()
                .flex_none()
                .gap_2()
                .child(answer(
                    "Use the other app's",
                    Keep::Theirs,
                    clash.id.clone(),
                ))
                .child(answer("Keep this app's", Keep::Mine, clash.id));
            let hint = "Changed here and in another app. Only one is kept.";
            row(clash.name, hint, answers, cx)
        });
        let clashes: Vec<_> = clashes.collect();
        card(cx).overflow_hidden().child(head).children(clashes)
    }
}
