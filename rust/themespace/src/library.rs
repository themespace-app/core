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

/// What a field for codes shows while someone types in it, and where its caret goes,
/// counted in characters. Codes are in capitals and get their dash by themselves; links
/// stay as they are. Shipped themes' five letters have no dash, so it comes with the sixth.
pub fn write_code(text: &str, caret: usize) -> (String, usize) {
    if text.trim_start().starts_with(['{', '[']) {
        return (text.to_owned(), caret);
    }
    let part = |part: &str| {
        if let Some(at) = part.find([':', '/', '.', '#', '?']) {
            // The start of a link looked like a code until now.
            let (start, rest) = part.split_at(at);
            return match start.chars().any(|c| c.is_ascii_lowercase()) {
                true => part.to_owned(),
                false => start.replace('-', "").to_ascii_lowercase() + rest,
            };
        }
        let part = part.to_ascii_uppercase();
        let letters = part.replace('-', "");
        let has_dash = letters.len() >= 4 && part.find('-') == Some(4);
        match letters.split_at_checked(4) {
            Some((start, end)) if has_dash || (6..=8).contains(&letters.len()) => {
                format!("{start}-{end}")
            }
            _ => letters,
        }
    };
    let between = |c: char| c.is_whitespace() || c == ',';
    let mut written = String::new();
    for piece in text.split_inclusive(between) {
        let end = piece.trim_end_matches(between);
        written += &part(end);
        written += &piece[end.len()..];
    }
    // After the same letters as before.
    let mut left = text.chars().take(caret).filter(|c| *c != '-').count();
    let at_end = caret >= text.chars().count();
    let place = written.chars().take_while(|c| {
        let before = left > 0;
        left -= usize::from(before && *c != '-');
        before
    });
    let caret = match at_end {
        true => written.chars().count(),
        false => place.count(),
    };
    (written, caret)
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
    /// Themes that belong together: see [`Collection`](crate::Collection).
    Collections,
}

impl Tab {
    pub const EVERY: [Tab; 5] = [
        Tab::All,
        Tab::Favorites,
        Tab::Mine,
        Tab::InUse,
        Tab::Collections,
    ];

    pub fn label(self) -> &'static str {
        match self {
            Tab::All => "All",
            Tab::Favorites => "Favorites",
            Tab::Mine => "Mine",
            Tab::InUse => "In use",
            Tab::Collections => "Collections",
        }
    }
}

impl Settings {
    /// The themes in this app that match a search: for `All`, the first of its
    /// catalogue, the person's own, then the rest. `Collections` has none of its
    /// own; [`Collection::all`](crate::Collection::all) has them.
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
            Tab::Collections => Vec::new(),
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
