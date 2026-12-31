//! Codes that ThemeSpace has to open, and signing in for private ones.
use super::*;

impl AppearancePanel {
    /// Opens what only ThemeSpace can. `entered` is to open again after signing in.
    pub(super) fn look_up(&mut self, ctx: &egui::Context, bring: Bring, entered: Vec<String>) {
        let (server, login) = (self.server.clone(), self.login.clone());
        self.message = None;
        let answer = Waiting::start(ctx, move || Ok(bring.ask(&server, login.as_ref())));
        self.lookup = Some((entered, answer));
    }

    pub(super) fn finish_lookup(&mut self) {
        let Some(Ok(brought)) = self.lookup.as_ref().and_then(|(_, answer)| answer.take()) else {
            return;
        };
        let entered = self.lookup.take().map(|(entered, _)| entered);
        if brought.ended {
            self.sign_out();
        }
        let locked = brought.locked && self.login.is_none() && self.login_file.is_some();
        // Someone who left the page still gets the themes they asked for.
        self.show_brought(brought, false);
        if locked && let Some(Message::Problem(text)) = self.message.take() {
            self.message = Some(Message::Locked(text, entered.unwrap_or_default()));
        }
    }

    /// Another window of this app may have signed in or out while this page wasn't open.
    pub(super) fn came_back(&mut self, ui: &Ui) {
        let now = ui.ctx().cumulative_pass_nr();
        let before = self.drawn_at.replace(now);
        if before.is_none_or(|before| before + 1 < now) {
            self.read_login();
        }
    }

    pub(super) fn read_login(&mut self) {
        let file = self.login_file.as_deref().filter(|_| self.online);
        self.login = file.and_then(|file| Login::load(file, &self.server));
    }

    /// Whose account it is.
    pub(super) fn who(&self) -> Option<String> {
        Some(match self.login.as_ref()?.name() {
            Some(name) => format!("Signed in as {name}"),
            None => "Signed in to ThemeSpace".to_owned(),
        })
    }

    pub(super) fn sign_out(&mut self) {
        self.saved = Saved::default();
        if let (Some(login), Some(file)) = (self.login.take(), self.login_file.clone()) {
            crate::waiting::aside(move || _ = login.sign_out(&file));
        }
    }

    /// Offers to sign in, or shows the code to approve.
    pub(super) fn sign_in(&mut self, ui: &mut Ui, colors: &Colors) {
        if let Some(Message::Locked(_, entered)) = &self.message {
            let entered = entered.clone();
            let why = "If it's one of your private themes, sign in to add it.";
            self.offer(ui, colors, why, Some(entered));
            return;
        }
        let Some(SigningIn { step, .. }) = &self.signing_in else {
            return;
        };
        let mut cancel = false;
        step_box(ui, |ui| match step {
            Step::Starting(_) => {
                look::line(ui, |ui| {
                    ui.add(egui::Spinner::new().size(12.0));
                    look::quiet(ui, "Getting a code from ThemeSpace…");
                    ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                        cancel = ui.button("Cancel").clicked();
                    });
                });
            }
            Step::Showing(asked, _) | Step::Asking(asked, _) => {
                look::line(ui, |ui| {
                    ui.add(egui::Spinner::new().size(12.0));
                    look::quiet(ui, "Approve this code in your browser to sign in");
                });
                // The code first and biggest, to check against the browser's.
                let size = vec2(ui.available_width(), 44.0);
                ui.allocate_ui_with_layout(size, Layout::right_to_left(Align::Center), |ui| {
                    cancel = buttons(ui, colors, asked);
                    ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
                        let code = RichText::new(asked.code()).monospace().size(28.0).strong();
                        ui.add(egui::Label::new(code).selectable(true));
                    });
                });
            }
        });
        if cancel {
            self.signing_in = None;
        }
    }

    /// `entered` is what to open afterwards.
    pub(super) fn start_sign_in(&mut self, ctx: &egui::Context, entered: Option<Vec<String>>) {
        let (server, app) = (self.server.clone(), self.app_name.clone());
        let step = Step::Starting(Waiting::start(ctx, move || SignIn::start(&server, &app)));
        self.signing_in = Some(SigningIn { entered, step });
        self.message = None;
    }

    /// `entered` is what to open afterwards.
    fn offer(&mut self, ui: &mut Ui, colors: &Colors, why: &str, entered: Option<Vec<String>>) {
        step_box(ui, |ui| {
            look::line(ui, |ui| {
                ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                    let sign_in = look::primary(colors, icon::RIGHT, "Sign in");
                    if ui.add(sign_in).clicked() {
                        self.start_sign_in(ui.ctx(), entered.clone());
                    }
                    ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
                        ui.add(egui::Label::new(why).wrap());
                    });
                });
            });
        });
    }

    /// On the panel itself, so nobody has to look for it.
    /// Over the person's own themes: whose account it is, or a way to say.
    pub(super) fn own_account(&mut self, ui: &mut Ui, colors: &Colors) {
        if self.is_signing_in() {
            self.sign_in(ui, colors);
        } else if self.login.is_none() && self.login_file.is_some() {
            let why = "Sign in to see your ThemeSpace themes.";
            self.offer(ui, colors, why, None);
        }
        self.load_saved(ui);
    }

    /// Asks for the account's themes once, and takes them in.
    fn load_saved(&mut self, ui: &Ui) {
        let Some(login) = &self.login else {
            return;
        };
        if let Some(answer) = self.saved.waiting.as_ref().and_then(Waiting::take) {
            self.saved.waiting = None;
            match answer {
                Ok(Some(found)) => self.saved.found = Some(found),
                Ok(None) => {
                    self.sign_out();
                    let ended = "Your ThemeSpace sign-in ended.".to_owned();
                    self.message = Some(Message::Problem(ended));
                }
                Err(error) => self.saved.problem = Some(error.to_string()),
            }
        } else if self.saved.found.is_none()
            && self.saved.problem.is_none()
            && self.saved.waiting.is_none()
        {
            let login = login.clone();
            let saved = Waiting::start(ui.ctx(), move || online::saved(&login));
            self.saved.waiting = Some(saved);
        }
    }

    /// Takes in what happened to a sign-in, and asks again when it's time.
    pub(super) fn finish_sign_in(&mut self, ui: &Ui) {
        let Some(SigningIn { entered, step }) = self.signing_in.take() else {
            return;
        };
        let now = ui.input(|i| i.time);
        let later = |asked: SignIn| {
            let next = now + asked.wait().as_secs_f64();
            ui.ctx().request_repaint_after(asked.wait());
            Step::Showing(asked, next)
        };
        let stopped = |error: themespace::Error| Some(Message::Problem(error.to_string()));
        let step = match step {
            Step::Starting(answer) => match answer.take() {
                None => Step::Starting(answer),
                Some(Ok(asked)) => {
                    ui.ctx().open_url(egui::OpenUrl::new_tab(asked.page()));
                    later(asked)
                }
                Some(Err(error)) => return self.message = stopped(error),
            },
            Step::Showing(asked, next) => match &self.login_file {
                Some(file) if now >= next => {
                    let (file, again) = (file.clone(), asked.clone());
                    Step::Asking(
                        asked,
                        Waiting::start(ui.ctx(), move || Ok(again.ask(&file))),
                    )
                }
                _ => {
                    let left = std::time::Duration::from_secs_f64((next - now).max(0.0));
                    ui.ctx().request_repaint_after(left);
                    Step::Showing(asked, next)
                }
            },
            Step::Asking(asked, answer) => match answer.take() {
                None => Step::Asking(asked, answer),
                Some(Ok(Asked::NotYet(asked))) => later(asked),
                Some(Ok(Asked::Approved(login))) => {
                    self.login = Some(login);
                    self.saved = Saved::default();
                    if let Some(entered) = entered {
                        self.bring(ui, &entered);
                    }
                    return;
                }
                Some(Ok(Asked::Stopped(_, error)) | Err(error)) => {
                    return self.message = stopped(error);
                }
            },
        };
        self.signing_in = Some(SigningIn { entered, step });
    }
}

/// Open browser, Copy link and Cancel, laid out from the right. Whether they cancelled.
fn buttons(ui: &mut Ui, colors: &Colors, asked: &SignIn) -> bool {
    let cancel = ui.button("Cancel").clicked();
    // It says so for a moment, without moving anything.
    let id = egui::Id::unique("themespace-copied-sign-in-link");
    let now = ui.input(|i| i.time);
    let at = ui.data(|d| d.get_temp::<f64>(id));
    let recent = at.is_some_and(|at| now - at < 2.0);
    let label = if recent { "Copied" } else { "Copy link" };
    let copy = Button::new(label).min_size(vec2(84.0, 0.0));
    if ui.add(copy).clicked() {
        ui.ctx().copy_text(asked.page().to_owned());
        ui.data_mut(|d| d.insert_temp(id, now));
        ui.ctx().request_repaint_after_secs(2.0);
    }
    let open = look::primary(colors, icon::RIGHT, "Open browser");
    if ui.add(open).clicked() {
        ui.ctx().open_url(egui::OpenUrl::new_tab(asked.page()));
    }
    cancel
}

/// Sets signing in apart from what's around it.
fn step_box(ui: &mut Ui, content: impl FnOnce(&mut Ui)) {
    ui.add_space(4.0);
    let margin = egui::Margin::symmetric(16, 12);
    look::card(ui).inner_margin(margin).show(ui, |ui| {
        ui.set_width(ui.available_width());
        content(ui);
    });
}
