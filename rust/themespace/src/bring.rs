use crate::{Added, Error, Pasted, Theme};

/// What someone typed, pasted or chose to bring in: one theme or many.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Bring(Vec<Item>);

#[derive(Clone, Debug, PartialEq)]
enum Item {
    Theme(Box<Added>),
    /// Only ThemeSpace can open it. A code, or the ID in a link.
    #[cfg_attr(not(feature = "online"), allow(dead_code))]
    Code(String),
    #[cfg_attr(not(feature = "online"), allow(dead_code))]
    Published(String),
    Problem {
        /// What it was: a file's name, or the code as it was typed.
        name: String,
        why: String,
    },
}

/// What came of it.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Brought {
    pub themes: Vec<Added>,
    /// What to say about the ones that couldn't be opened.
    pub problem: Option<String>,
    /// One of them may be private, so signing in may open it.
    pub locked: bool,
    /// The sign-in that was sent has ended.
    pub ended: bool,
}

impl Bring {
    /// JSON, or codes and links with spaces or commas between. Without `online`
    /// it's only JSON.
    pub fn typed(text: &str, online: bool) -> Self {
        let text = text.trim_start_matches('\u{feff}').trim();
        if !online && !text.starts_with(['{', '[']) {
            return Self(vec![Item::Problem {
                name: text.to_owned(),
                why: "That isn't a theme's JSON.".to_owned(),
            }]);
        }
        let parts: Vec<_> = text
            .split(|c: char| c.is_whitespace() || c == ',')
            .filter(|part| !part.is_empty())
            .collect();
        if text.starts_with(['{', '[']) || parts.len() < 2 {
            return Self(items(text, Pasted::read(text)));
        }
        let each: Vec<_> = parts.iter().map(|part| Pasted::read(part)).collect();
        if each.iter().any(Result::is_err) && !text.contains('/') {
            // One code can be typed with a space in it. And words that aren't codes
            // are one mistake, not one each.
            let whole = Pasted::read(text);
            if whole.is_ok() || each.iter().all(Result::is_err) {
                return Self(items(text, whole));
            }
        }
        let each = parts.iter().zip(each);
        Self(each.flat_map(|(part, read)| items(part, read)).collect())
    }

    /// Everything someone entered, each part as [`typed`](Self::typed) reads it.
    pub fn entered(entries: &[String], online: bool) -> Self {
        let is_json = |entry: &&String| entry.trim_start().starts_with(['{', '[']);
        let many = entries.iter().filter(is_json).count() > 1;
        let mut count = 0;
        let mut all = Vec::new();
        for entry in entries {
            let mut items = Self::typed(entry, online).0;
            if is_json(&entry) {
                count += 1;
                for item in &mut items {
                    if let Item::Problem { name, .. } = item {
                        *name = match many {
                            true => format!("JSON {count}"),
                            false => "JSON".to_owned(),
                        };
                    }
                }
            }
            all.append(&mut items);
        }
        Self(all)
    }

    /// Theme files, each with its name and its text or why that couldn't be read.
    pub fn files(files: Vec<(String, Result<String, Error>)>) -> Self {
        let read = files.into_iter().flat_map(|(name, text)| {
            let theme = text.and_then(|text| match text.trim_start_matches('\u{feff}').trim() {
                json if json.starts_with(['{', '[']) => Pasted::read(json),
                _ => Err(Error(
                    "That file isn't a theme. Choose a ThemeSpace JSON file.".to_owned(),
                )),
            });
            items(&name, theme)
        });
        Self(read.collect())
    }

    /// Whether ThemeSpace has to be asked about any of it.
    pub fn asks(&self) -> bool {
        let asks = |item: &Item| matches!(item, Item::Code(_) | Item::Published(_));
        self.0.iter().any(asks)
    }

    /// Opens the rest at `server`. A private theme opens with its owner's sign-in.
    #[cfg(feature = "online")]
    pub fn ask(self, server: &str, login: Option<&crate::online::Login>) -> Brought {
        use crate::online::{Opened, by_code, by_id};
        let (mut locked, mut ended) = (false, false);
        // One that got no answer isn't followed by a wait for each of the others.
        let mut silent = None;
        let asked = self.0.into_iter().map(|item| {
            let (name, answer) = match item {
                Item::Code(code) => (
                    crate::show_code(&code),
                    match &silent {
                        Some(why) => Err(Error(String::clone(why))),
                        None => by_code(server, &code, login).map(|opened| match opened {
                            Opened::Theme(found) => Ok(found),
                            nothing => {
                                locked = true;
                                ended |= nothing == Opened::SignInEnded;
                                Err(nothing.problem(&code).unwrap_or_default())
                            }
                        }),
                    },
                ),
                Item::Published(id) => (
                    id.clone(),
                    match &silent {
                        Some(why) => Err(Error(String::clone(why))),
                        None => by_id(server, &id).map(|found| {
                            let gone = || "That theme isn't public anymore.".to_owned();
                            found.map(Box::new).ok_or_else(gone)
                        }),
                    },
                ),
                here => return here,
            };
            let why = match answer {
                Ok(Ok(found)) => {
                    return Item::Theme(Box::new(Added {
                        theme: found.theme,
                        code: Some(found.code),
                        private: found.private,
                    }));
                }
                Ok(Err(why)) => why,
                Err(error) => silent.insert(error.0).clone(),
            };
            Item::Problem { name, why }
        });
        let items = asked.collect();
        Brought {
            locked,
            ended,
            ..Self(items).done()
        }
    }

    /// What's here, when nothing has to be asked.
    pub fn done(self) -> Brought {
        let (mut themes, mut problems) = (Vec::new(), Vec::new());
        for item in self.0 {
            match item {
                Item::Theme(added) if themes.contains(&*added) => {}
                Item::Theme(added) => themes.push(*added),
                Item::Problem { name, why } => problems.push((name, why)),
                Item::Code(name) | Item::Published(name) => {
                    problems.push((name, "This app is offline.".to_owned()));
                }
            }
        }
        let problem = match &problems[..] {
            [] => None,
            [(_, why), rest @ ..] if rest.iter().all(|(_, other)| other == why) => {
                match (rest.len(), themes.is_empty()) {
                    (0, true) => Some(why.clone()),
                    // It says which code already.
                    (0, false) if why.contains(&problems[0].0) => Some(why.clone()),
                    (0, false) => Some(format!("{}: {why}", problems[0].0)),
                    _ => Some(format!("{why} ({})", names(&problems))),
                }
            }
            _ => Some(format!("These couldn't be opened: {}.", names(&problems))),
        };
        Brought {
            themes,
            problem,
            ..Brought::default()
        }
    }
}

/// A file can hold many, and one that isn't a theme is a problem of its own.
fn items(name: &str, read: Result<Pasted, Error>) -> Vec<Item> {
    let problem = |why| {
        vec![Item::Problem {
            name: name.to_owned(),
            why,
        }]
    };
    let theme = |theme, code| {
        Item::Theme(Box::new(Added {
            theme,
            code,
            private: false,
        }))
    };
    match read {
        Err(error) => problem(error.0),
        Ok(Pasted::Themes(themes)) if themes.is_empty() => {
            problem("This file has no themes.".to_owned())
        }
        Ok(Pasted::Themes(themes)) => themes
            .into_iter()
            .map(|a| Item::Theme(Box::new(a)))
            .collect(),
        Ok(Pasted::Theme(one)) => vec![theme(*one, None)],
        Ok(Pasted::Code(code)) => vec![match Theme::by_code(&code) {
            Some(one) => theme(one.clone(), Some(code)),
            None => Item::Code(code),
        }],
        Ok(Pasted::Published(id)) => vec![Item::Published(id)],
    }
}

/// The first few, and how many more.
fn names(problems: &[(String, String)]) -> String {
    let some: Vec<_> = problems.iter().take(3).map(|(name, _)| &name[..]).collect();
    match problems.len() {
        n @ 4.. => format!("{} and {} more", some.join(", "), n - 3),
        _ => some.join(", "),
    }
}
