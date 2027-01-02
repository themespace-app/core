//! What an app does about the hub by itself, the same in every kind of app.
use std::{
    fmt::Write as _,
    process::{Command, Stdio},
};

use serde_json::json;

use super::*;

/// Where the hub leaves the path of its program.
const PROGRAM: &str = "hub-program";

/// Keeps an app in step with the others. The panels have one, and so does the program
/// around a web app.
#[derive(Clone, Debug)]
pub struct Link {
    hub: Hub,
    /// The settings as of the last sync, to notice what the app changed itself.
    synced: Option<Settings>,
    /// Whether it turns itself on. An app without the row to turn it off shouldn't.
    pub starts: bool,
}

/// How things stand, for the panel to show.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Status {
    pub on: bool,
    pub text: String,
    /// Themes to ask someone about.
    pub clashes: Vec<Clash>,
    /// Whether the hub is on this computer.
    pub has_hub: bool,
}

/// What a web page asks.
#[derive(Deserialize)]
#[serde(tag = "do", rename_all = "lowercase")]
enum Ask {
    /// Whether anything changed.
    Look,
    Open,
    Hear {
        settings: Box<Settings>,
    },
    Turn {
        settings: Box<Settings>,
        on: bool,
    },
    Settle {
        settings: Box<Settings>,
        id: String,
        mine: bool,
    },
}

impl Link {
    pub fn new(hub: Hub) -> Self {
        Self {
            hub,
            synced: None,
            starts: true,
        }
    }

    /// Takes in what other apps changed, and shares what this one did. The first time,
    /// it turns itself on, unless someone turned it off. Call it often, and save the
    /// settings when they changed. It gives back what someone should know.
    pub fn hear(&mut self, settings: &mut Settings) -> Option<String> {
        if !settings.is_shared() {
            if !settings.apart && self.starts {
                // Failing once is enough, and nobody asked for this, so nobody has to know.
                self.starts = self.hub.share(settings).is_ok();
                self.synced = Some(settings.clone());
            }
            return None;
        }
        if !self.hub.has_news() && self.synced.as_ref() == Some(settings) {
            return None;
        }
        let done = self.hub.sync(settings);
        self.told(settings, done)
    }

    /// Turns it on or off. An app that's off keeps its themes.
    pub fn turn(&mut self, settings: &mut Settings, on: bool) -> Option<String> {
        let done = match on {
            true => self.hub.share(settings),
            false => self.hub.stop(settings).map(|()| Synced::default()),
        };
        self.told(settings, done)
    }

    /// Settles a clash.
    pub fn settle(&mut self, settings: &mut Settings, id: &str, keep: Keep) -> Option<String> {
        let done = self.hub.settle(settings, id, keep);
        self.told(settings, done)
    }

    fn told(&mut self, settings: &Settings, done: Result<Synced, Error>) -> Option<String> {
        self.synced = Some(settings.clone());
        match done {
            Ok(Synced { left_group: false }) => None,
            Ok(Synced { left_group: true }) => Some(
                "This app and its group changed theme while apart. \
                 It kept its own, and left the group."
                    .to_owned(),
            ),
            Err(error) => Some(error.to_string()),
        }
    }

    /// What the app should wear for now. See [`Hub::waiting`].
    pub fn waiting(&mut self, settings: &Settings) -> Option<Pair> {
        self.hub.waiting(settings)
    }

    pub fn status(&mut self, settings: &Settings) -> Status {
        let clashes = match settings.is_shared() {
            true => self.hub.clashes.clone(),
            false => Vec::new(),
        };
        let text = match self.waiting(settings) {
            Some(pair) => pair.waits(),
            None => summary(settings, &self.hub.places, &clashes),
        };
        Status {
            on: settings.is_shared(),
            text,
            clashes,
            has_hub: self.hub.window_program().is_some(),
        }
    }

    /// For a thread that only wakes the app.
    pub fn hub(&self) -> &Hub {
        &self.hub
    }

    /// Answers a web page, in JSON both ways. `js/src/core/hub.ts` is the other side.
    pub fn answer(&mut self, ask: &str) -> String {
        // Before anything is read, so a change during it is news.
        let mark = self.hub.mark();
        let ask = match serde_json::from_str(ask) {
            Ok(ask) => ask,
            Err(error) => return json!({ "error": error.to_string() }).to_string(),
        };
        let (before, mut settings, problem);
        match ask {
            Ask::Look => return json!({ "mark": mark }).to_string(),
            Ask::Open => {
                // A page in an app often can't open a browser.
                let opened = self.hub.open_window() || start(&mut browser(PAGE));
                return json!({ "opened": opened }).to_string();
            }
            Ask::Hear { settings: s } => {
                (before, settings) = (s.clone(), s);
                problem = self.hear(&mut settings);
            }
            Ask::Turn { settings: s, on } => {
                (before, settings) = (s.clone(), s);
                problem = self.turn(&mut settings, on);
            }
            Ask::Settle {
                settings: s,
                id,
                mine,
            } => {
                (before, settings) = (s.clone(), s);
                let keep = if mine { Keep::Mine } else { Keep::Theirs };
                problem = self.settle(&mut settings, &id, keep);
            }
        }
        let status = self.status(&settings);
        let clashes = status.clashes.iter();
        json!({
            "mark": mark,
            "settings": (settings != before).then_some(&settings),
            "waiting": self.waiting(&settings),
            "problem": problem,
            "on": status.on,
            "text": status.text,
            "clashes": clashes.map(|c| json!({ "id": c.id, "name": c.name })).collect::<Vec<_>>(),
            "hasHub": status.has_hub,
        })
        .to_string()
    }
}

impl Hub {
    /// Leaves word of where the hub is, for apps to open it. Only the hub does this.
    pub fn is_here(&self) {
        // Without it, an app still looks where programs usually are.
        let _ = private_file::folder(&self.folder);
        let place = self.folder.join(PROGRAM);
        if let Ok(last) = fs::read_to_string(&place) {
            // Then it's still in its group, and not there twice.
            let _ = self.take_over(&last);
        }
        let _ = private_file::write(&place, &this_program());
    }

    /// The hub's program, if it's on this computer.
    fn window_program(&self) -> Option<PathBuf> {
        let left = fs::read_to_string(self.folder.join(PROGRAM)).ok();
        let left = left.map(PathBuf::from).filter(|path| path.is_file());
        left.or_else(|| {
            let path = env::var_os("PATH")?;
            let name = format!("themespace{}", env::consts::EXE_SUFFIX);
            let mut all = env::split_paths(&path).map(|folder| folder.join(&name));
            all.find(|path| path.is_file())
        })
    }

    /// Opens the hub, or brings it forward. `false` when it isn't here or didn't start.
    pub fn open_window(&self) -> bool {
        let Some(program) = self.window_program() else {
            return false;
        };
        start(Command::new(program).arg("hub"))
    }

    /// Changes whenever [`has_news`](Self::has_news) would, a change that waits does, or
    /// the hub comes to this computer.
    fn mark(&self) -> String {
        let (mut mark, here) = (String::new(), self.folder.join(PROGRAM).is_file());
        let _ = write!(mark, "{:?} {:?} {here}", self.look(), self.waiting_mark());
        mark
    }
}

/// What opens a page in the browser someone uses.
fn browser(page: &str) -> Command {
    let mut command = Command::new(match env::consts::OS {
        "macos" => "open",
        "windows" => "rundll32",
        _ => "xdg-open",
    });
    if cfg!(windows) {
        command.arg("url.dll,FileProtocolHandler");
    }
    command.arg(page);
    command
}

/// Starts a program that has nothing more to do with this one.
fn start(command: &mut Command) -> bool {
    command.stdin(Stdio::null());
    command.stdout(Stdio::null()).stderr(Stdio::null());
    // It stays when this app is stopped from a terminal.
    #[cfg(unix)]
    std::os::unix::process::CommandExt::process_group(command, 0);
    // The hub's program is for terminals too, and would bring a terminal's window along.
    // This is `CREATE_NO_WINDOW`.
    #[cfg(windows)]
    std::os::windows::process::CommandExt::creation_flags(command, 0x0800_0000);
    let Ok(mut child) = command.spawn() else {
        return false;
    };
    thread::spawn(move || child.wait());
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Folder(PathBuf);

    impl Folder {
        fn new(name: &str) -> Self {
            let name = format!("themespace-link-{}-{name}", std::process::id());
            let folder = env::temp_dir().join(name);
            let _ = fs::remove_dir_all(&folder);
            Self(folder)
        }

        /// An app, as it is each time it opens. Any program that's there will do.
        fn link(&self, program: &str) -> Link {
            let program = concat!(env!("CARGO_MANIFEST_DIR"), "/").to_owned() + program;
            Link::new(Hub::of_program(&self.0, "Notes", &program))
        }
    }

    impl Drop for Folder {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    /// Saved and read again, as when the app opens the next time.
    fn saved(settings: &Settings) -> Settings {
        serde_json::from_str(&serde_json::to_string(settings).unwrap()).unwrap()
    }

    #[test]
    fn it_is_on_until_someone_turns_it_off() {
        let folder = Folder::new("on");
        let mut link = folder.link("src");
        let mut settings = Settings::default();
        assert_eq!(link.hear(&mut settings), None);
        assert!(link.status(&settings).on);
        link.turn(&mut settings, false);
        assert!(!link.status(&settings).on);
        // Neither the next look nor the next time the app opens turns it on again.
        link.hear(&mut settings);
        let mut settings = saved(&settings);
        folder.link("src").hear(&mut settings);
        assert!(!settings.is_shared());
        link.turn(&mut settings, true);
        assert!(saved(&settings).is_shared());
    }

    #[test]
    fn a_folder_that_cant_be_used_is_no_news_until_someone_turns_it_on() {
        let folder = Folder::new("blocked");
        // A file is in its place.
        fs::write(&folder.0, "").unwrap();
        let mut link = folder.link("src");
        let mut settings = Settings::default();
        assert_eq!(link.hear(&mut settings), None);
        assert_eq!(settings, Settings::default());
        assert!(link.turn(&mut settings, true).is_some());
        fs::remove_file(&folder.0).unwrap();
        // The next time it opens, it works.
        folder.link("src").hear(&mut settings);
        assert!(settings.is_shared());
    }

    #[test]
    fn a_hub_that_moved_is_still_the_same_app() {
        let folder = Folder::new("moved");
        fs::create_dir_all(&folder.0).unwrap();
        let hub = |program: &str| {
            let file = folder.0.join(program);
            fs::write(&file, "").unwrap();
            let file = file.to_str().unwrap().to_owned();
            let hub = Hub::of_program(&folder.0.join("shared"), "Hub", &file);
            hub.is_here();
            // As it would say in an app whose program isn't the one that runs.
            fs::write(hub.folder.join(PROGRAM), &file).unwrap();
            let mut link = Link::new(hub);
            let mut settings = Settings::default();
            link.hub.share(&mut settings).unwrap();
            link.hub.board().unwrap().apps
        };
        assert_eq!(hub("hub-1.AppImage").len(), 1);
        let now = hub("hub-2.AppImage");
        assert_eq!(now.len(), 1);
        assert!(now[0].program.ends_with("hub-2.AppImage"));
    }

    #[test]
    fn it_opens_the_hub_that_was_here_last() {
        let folder = Folder::new("open");
        let link = folder.link("src");
        assert!(!link.hub.folder.exists());
        link.hub.is_here();
        assert_eq!(link.hub.window_program(), env::current_exe().ok());
        let opened = folder.0.join("opened");
        let (name, script) = if cfg!(windows) {
            (
                "a hub.cmd",
                format!("@echo %1>\"{}\"\r\n", opened.display()),
            )
        } else {
            (
                "a hub",
                format!("#!/bin/sh\necho \"$1\" > '{}'\n", opened.display()),
            )
        };
        let program = folder.0.join(name);
        fs::write(&program, script).unwrap();
        #[cfg(unix)]
        {
            let mode = std::os::unix::fs::PermissionsExt::from_mode(0o700);
            fs::set_permissions(&program, mode).unwrap();
        }
        fs::write(folder.0.join(PROGRAM), program.to_str().unwrap()).unwrap();
        assert!(link.hub.open_window());
        let said = || fs::read_to_string(&opened).unwrap_or_default();
        for _ in 0..100 {
            if !said().is_empty() {
                break;
            }
            thread::sleep(Duration::from_millis(20));
        }
        assert_eq!(said().trim_end(), "hub");
    }

    /// As a page would, keeping the settings it gets back.
    fn ask(link: &mut Link, settings: &mut Value, mut ask: Value) -> Value {
        ask["settings"] = settings.clone();
        let told: Value = serde_json::from_str(&link.answer(&ask.to_string())).unwrap();
        if !told["settings"].is_null() {
            *settings = told["settings"].clone();
        }
        told
    }

    #[test]
    fn a_web_page_is_answered_in_json() {
        let folder = Folder::new("page");
        let (mut a, mut b) = (folder.link("src"), folder.link("tests"));
        let mut mine = write(&Settings::default());
        let look = |link: &mut Link| link.answer(r#"{"do":"look"}"#);
        let quiet = look(&mut a);
        // A page that's opened again before it saved anything starts over.
        ask(&mut a, &mut mine.clone(), json!({ "do": "hear" }));
        let told = ask(&mut a, &mut mine, json!({ "do": "hear" }));
        assert_eq!(
            (&told["on"], &told["problem"]),
            (&json!(true), &Value::Null)
        );
        assert_ne!(look(&mut a), quiet, "it's in the folder now");
        let quiet = look(&mut a);

        let mut theirs = Settings::default();
        let mut rose = theirs.theme(Appearance::Dark).clone();
        (rose.id, rose.name) = ("rose".to_owned(), "Rose".to_owned());
        theirs.insert(rose, None);
        b.hear(&mut theirs);
        assert_ne!(look(&mut a), quiet);
        let told = ask(&mut a, &mut mine, json!({ "do": "hear" }));
        assert_eq!(told["text"], "Your themes, also in Notes");
        assert_eq!(mine["added"][0]["theme"]["name"], "Rose");
        // Nothing changed since, so nothing comes back.
        let told = ask(&mut a, &mut mine, json!({ "do": "hear" }));
        assert_eq!(told["settings"], Value::Null);

        // Both change it.
        mine["added"][0]["theme"]["description"] = "mine".into();
        let mut rose = theirs.find("rose").unwrap().clone();
        rose.description = "theirs".to_owned();
        theirs.insert(rose, None);
        b.hear(&mut theirs);
        let told = ask(&mut a, &mut mine, json!({ "do": "hear" }));
        assert_eq!(told["clashes"], json!([{ "id": "rose", "name": "Rose" }]));
        let settle = json!({ "do": "settle", "id": "rose", "mine": false });
        let told = ask(&mut a, &mut mine, settle);
        assert_eq!(told["clashes"], json!([]));
        assert_eq!(mine["added"][0]["theme"]["description"], "theirs");

        let told = ask(&mut a, &mut mine, json!({ "do": "turn", "on": false }));
        assert_eq!(told["on"], json!(false));
        assert_eq!(mine["apart"], json!(true));
        let wrong: Value = serde_json::from_str(&a.answer("{}")).unwrap();
        assert!(wrong["error"].is_string());
    }
}
