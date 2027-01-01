use crate::{Appearance, Catalog, Settings, Theme};
use unicode_normalization::{UnicodeNormalization as _, char::is_combining_mark};

/// The letters of a theme code: no digits and no vowels, so nothing looks
/// alike and no words appear.
const LETTERS: &str = "BCDFGHJKLMNPQRSTVWXYZ";

/// A theme code as someone typed it, such as `shj-lk`, or `None` when it can't
/// be one. It also takes a link to a theme that ends in its code;
/// [`Pasted`](crate::Pasted) reads every kind of link.
pub fn read_code(text: &str) -> Option<String> {
    let text = text.trim();
    let last = match text.split_once("://") {
        Some((_, rest)) => {
            let path = rest.split(['?', '#']).next()?;
            path.trim_end_matches('/').rsplit('/').next()?
        }
        None => text,
    };
    let code: String = last
        .chars()
        .filter(|c| !c.is_whitespace() && *c != '-')
        .map(|c| c.to_ascii_uppercase())
        .collect();
    ((5..=8).contains(&code.len()) && code.chars().all(|c| LETTERS.contains(c))).then_some(code)
}

/// A code as people see and copy it: `KQMX-HTZR`. Shipped themes' shorter codes
/// have no dash.
pub fn show_code(code: &str) -> String {
    match code.split_at_checked(4) {
        Some((start, end)) if code.len() == 8 => format!("{start}-{end}"),
        _ => code.to_owned(),
    }
}

/// The letters in a code from someone's account.
const LONGEST: usize = 8;

/// What the fields for codes hold after someone typed or pasted in one of them, and where
/// that one's caret goes, counted in characters. It's more than one field for a list of
/// codes or links.
///
/// Codes are in capitals and get their dash by themselves, and a field takes no more than
/// eight letters; links stay as they are. Shipped themes' five letters have no dash, so it
/// comes with the sixth.
pub fn write_codes(text: &str, caret: usize) -> (Vec<String>, usize) {
    if text.trim_start().starts_with(['{', '[']) {
        return (vec![text.to_owned()], caret);
    }
    let between = |c: char| c.is_whitespace() || c == ',';
    let parts: Vec<_> = text.split(between).filter(|p| !p.is_empty()).collect();
    // One code can be typed with a space in it.
    let is_whole = |part: &&str| is_link(part) || part.replace('-', "").len() >= 5;
    if parts.len() > 1 && (text.contains([',', '\n']) || parts.iter().all(is_whole)) {
        let each = parts.iter().map(|part| write_code(part, usize::MAX).0);
        return (each.collect(), 0);
    }
    let (start, end): (String, String) = (
        text.chars().take(caret).filter(|c| !between(*c)).collect(),
        text.chars().skip(caret).filter(|c| !between(*c)).collect(),
    );
    let caret = match end.is_empty() {
        true => usize::MAX,
        false => start.chars().count(),
    };
    let (code, caret) = write_code(&(start + &end), caret);
    (vec![code], caret)
}

fn is_link(text: &str) -> bool {
    text.contains([':', '/', '.', '#', '?'])
}

fn write_code(text: &str, caret: usize) -> (String, usize) {
    // How many letters are before the caret, which stays after the same ones.
    let mut before = text.chars().take(caret).filter(|c| *c != '-').count();
    let written = if is_link(text) {
        let at = text.find([':', '/', '.', '#', '?']).unwrap_or_default();
        // The start of a link looked like a code until now.
        let (start, rest) = text.split_at(at);
        match start.chars().any(|c| c.is_ascii_lowercase()) {
            true => text.to_owned(),
            false => start.replace('-', "").to_ascii_lowercase() + rest,
        }
    } else {
        let mut letters: Vec<char> = text.chars().filter(|c| *c != '-').collect();
        // The ones just typed are the ones there's no room for.
        let extra = letters.len().saturating_sub(LONGEST).min(before);
        letters.drain(before - extra..before);
        before -= extra;
        letters.truncate(LONGEST);
        let has_dash = letters.len() >= 4 && text.chars().position(|c| c == '-') == Some(4);
        if has_dash || letters.len() >= 6 {
            letters.insert(4, '-');
        }
        letters.iter().collect::<String>().to_ascii_uppercase()
    };
    if written == text {
        return (written, caret.min(text.chars().count()));
    }
    let end = written.chars().count();
    let place = written.chars().take_while(|c| {
        let more = before > 0;
        before -= usize::from(more && *c != '-');
        more
    });
    let place = place.count();
    (
        written,
        if caret >= text.chars().count() {
            end
        } else {
            place
        },
    )
}

impl Theme {
    /// Whether its name or author holds every word of a search.
    pub fn matches(&self, query: &str) -> bool {
        let text = plain(&format!("{} {}", self.name, self.author));
        plain(query)
            .split_whitespace()
            .all(|word| text.contains(word))
    }
}

/// Without capitals or accents, so "rose" finds "Rosé".
fn plain(text: &str) -> String {
    let parts = text.nfkd().filter(|c| !is_combining_mark(*c));
    parts.collect::<String>().to_lowercase()
}

/// The lists of a theme browser, in the order it shows them.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
pub enum Tab {
    /// Every theme in the app.
    #[default]
    All,
    /// The ones with a star, the last starred first.
    Favorites,
    /// The ones this person made or added.
    Mine,
    /// The ones for light and dark.
    InUse,
    /// What comes with the app, whoever made it.
    Official,
    /// What people publish on ThemeSpace. Only online.
    Community,
    /// Themes that belong together: see [`Collection`](crate::Collection).
    Collections,
}

impl Tab {
    pub const EVERY: [Tab; 7] = [
        Tab::All,
        Tab::Favorites,
        Tab::Mine,
        Tab::InUse,
        Tab::Official,
        Tab::Community,
        Tab::Collections,
    ];

    pub fn label(self) -> &'static str {
        match self {
            Tab::All => "All",
            Tab::Favorites => "Favorites",
            Tab::Mine => "Mine",
            Tab::InUse => "In use",
            Tab::Official => "Official",
            Tab::Community => "Community",
            Tab::Collections => "Collections",
        }
    }
}

impl Settings {
    /// The themes in this app that match a search: for `All`, the first of its
    /// catalogue, the person's own, then the rest. `Collections` has none of its
    /// own; [`Collection::all`](crate::Collection::all) has them. Nor does `Community`,
    /// whose themes are online.
    pub fn search(&self, tab: Tab, query: &str) -> Vec<&Theme> {
        let mine = self.added().iter().map(|a| &a.theme);
        let list: Vec<&Theme> = match tab {
            Tab::All => {
                let (first, rest) = Catalog::split();
                first.iter().chain(mine).chain(rest).collect()
            }
            Tab::Favorites => self
                .favorites
                .iter()
                .filter_map(|id| self.find(id))
                .collect(),
            Tab::Mine => mine.collect(),
            Tab::InUse => {
                let light = self.theme(Appearance::Light);
                let dark = self.theme(Appearance::Dark);
                match light.id == dark.id {
                    true => vec![light],
                    false => vec![light, dark],
                }
            }
            Tab::Official => {
                let (first, rest) = Catalog::split();
                let is_mine = |t: &&Theme| self.added().iter().any(|a| a.theme.id == t.id);
                first.iter().chain(rest).filter(|t| !is_mine(t)).collect()
            }
            Tab::Community | Tab::Collections => Vec::new(),
        };
        list.into_iter().filter(|t| t.matches(query)).collect()
    }

    /// The code that stands for a theme, if it's known.
    pub fn code(&self, id: &str) -> Option<&str> {
        if let Some(added) = self.added().iter().find(|a| a.theme.id == id) {
            return added.code.as_deref();
        }
        Catalog::code_of(id)
    }
}
