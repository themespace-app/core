use std::sync::{LazyLock, OnceLock};

use crate::Theme;

/// Widely known themes, in the order they're shown.
const CLASSICS: [&str; 16] = [
    "Catppuccin",
    "Tokyo Night",
    "Dracula",
    "Nord",
    "Gruvbox",
    "Rosé Pine",
    "Solarized",
    "Atom One Dark",
    "Kanagawa",
    "Everforest",
    "GitHub",
    "Monokai",
    "Ayu",
    "SynthWave '84",
    "Flexoki",
    "Vesper",
];

/// The collections, in the order they're shown. Most are families, by how their
/// themes' names start.
const NAMES: [&str; 16] = [
    "Classics",
    "ThemeSpace",
    "Atelier",
    "Black Metal",
    "Catppuccin",
    "Da One",
    "Everforest",
    "GitHub",
    "Gruvbox",
    "Lumina",
    "Material",
    "Nightfox",
    "Rosé Pine",
    "Stranger Theme",
    "Tokyo Night",
    "Windows",
];

/// The projects that other themes are from, each a collection too.
static SOURCES: LazyLock<Vec<Source>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../data/collections.json")).expect("generated file")
});

#[derive(serde::Deserialize)]
struct Source {
    name: String,
}

/// Themes that belong together.
#[derive(Clone, Debug)]
pub struct Collection {
    pub name: &'static str,
    pub themes: Vec<&'static Theme>,
}

impl Collection {
    /// What a browser calls the themes people publish on ThemeSpace. It's shown after
    /// the first two of the others, and isn't in [`all`](Self::all): those are online.
    pub const COMMUNITY: &'static str = "Community";

    /// The collections with themes from the app's [`Catalog`](crate::Catalog).
    pub fn all() -> &'static [Self] {
        static ALL: OnceLock<Vec<Collection>> = OnceLock::new();
        ALL.get_or_init(|| {
            let sources = SOURCES.iter().map(|source| source.name.as_str());
            let all = NAMES.into_iter().chain(sources).map(|name| {
                let themes = Theme::all().iter();
                let mut themes: Vec<_> = themes
                    .filter_map(|theme| Some((place_in(name, theme)?, theme)))
                    .collect();
                themes.sort_by_key(|(place, _)| *place);
                let themes = themes.into_iter().map(|(_, theme)| theme).collect();
                Self { name, themes }
            });
            all.filter(|c| !c.themes.is_empty()).collect()
        })
    }
}

/// Where a theme is in a collection, if it's in it.
fn place_in(collection: &str, theme: &Theme) -> Option<usize> {
    let name = theme.name.to_lowercase();
    let is_in = match collection {
        "Classics" => return CLASSICS.iter().position(|classic| *classic == theme.name),
        "ThemeSpace" => theme.author == "ThemeSpace",
        // A theme of its own, not one of that family.
        "Material" if name == "material dark" => false,
        "Nightfox" => {
            let foxes = ["night", "carbon", "dawn", "day", "dusk", "nord", "tera"];
            name.strip_suffix("fox")
                .is_some_and(|which| foxes.contains(&which))
        }
        source if SOURCES.iter().any(|s| s.name == source) => theme
            .description
            .ends_with(&format!("from the {source} collection.")),
        family => name
            .strip_prefix(&family.to_lowercase())
            .is_some_and(|rest| !rest.starts_with(char::is_alphanumeric)),
    };
    is_in.then_some(0)
}
