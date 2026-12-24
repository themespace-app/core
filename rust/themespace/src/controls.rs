use std::ops::RangeInclusive;

use serde::{Deserialize, Serialize};

use crate::{Appearance, Settings, Style, style};

/// One slider of an appearance panel, so every toolkit's panel offers the
/// same choices in the same words.
#[derive(Clone, Debug)]
pub struct Control {
    pub label: &'static str,
    pub hint: &'static str,
    pub unit: &'static str,
    pub range: RangeInclusive<f64>,
    pub step: f64,
    /// Whether it moves things around, which can take the slider from under the
    /// pointer. Apply these when the pointer lets go.
    pub moves_layout: bool,
    of_style: fn(&Style) -> f64,
    change: fn(&mut StyleChanges) -> &mut Option<f64>,
}

impl Control {
    /// The value in use: the person's, or else the theme's.
    pub fn get(&self, settings: &Settings, appearance: Appearance) -> f64 {
        (self.of_style)(&settings.worn(appearance).style)
    }

    /// The nearest value on a step and within the range.
    pub fn snap(&self, value: f64) -> f64 {
        let value = (value / self.step).round() * self.step;
        value.clamp(*self.range.start(), *self.range.end())
    }

    /// Keeps the value on a step and within the range.
    pub fn set(&self, settings: &mut Settings, value: f64) {
        *(self.change)(&mut settings.changes) = Some(self.snap(value));
    }

    /// Whether the person moved it.
    pub fn is_changed(&self, settings: &Settings) -> bool {
        (self.change)(&mut settings.changes.clone()).is_some()
    }

    /// Goes back to the app's own size, or else to what the theme says.
    pub fn reset(&self, settings: &mut Settings) {
        *(self.change)(&mut settings.changes) = None;
    }

    /// What a button that resets it does.
    pub fn reset_hint(&self, settings: &Settings) -> &'static str {
        match (self.change)(&mut settings.base.changes()) {
            Some(_) => "Go back to this app's own size",
            None => "Go back to what the theme says",
        }
    }

    /// "100%", "14 px"
    pub fn text(&self, settings: &Settings, appearance: Appearance) -> String {
        self.text_of(self.get(settings, appearance))
    }

    /// The same for a value that isn't in use yet.
    pub fn text_of(&self, value: f64) -> String {
        format!("{value}{}", self.unit)
    }
}

/// The app's own sizes, in place of the theme's. See [`Settings::base`].
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct BaseSizes {
    pub size: Option<f64>,
    pub code_size: Option<f64>,
}

impl BaseSizes {
    pub(crate) fn changes(&self) -> StyleChanges {
        StyleChanges {
            size: self.size,
            code_size: self.code_size,
            ..StyleChanges::default()
        }
    }
}

macro_rules! controls {
    ($($field:ident, $label:literal, $hint:literal, $unit:literal, $range:ident, $step:literal, $moves:literal;)*) => {
        /// What the sliders changed. Anything left alone follows the app's own sizes or
        /// the theme.
        #[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
        #[serde(default)]
        pub struct StyleChanges {
            $(
                #[doc = $hint]
                #[serde(skip_serializing_if = "Option::is_none")]
                pub $field: Option<f64>,
            )*
        }

        impl StyleChanges {
            pub(crate) fn apply(&self, style: &mut Style) {
                $(if let Some(value) = self.$field.filter(|v| v.is_finite()) {
                    style.$field = value.clamp(*style::$range.start(), *style::$range.end());
                })*
            }
        }

        /// The sliders, in the order to show them.
        pub const CONTROLS: [Control; 6] = [$(Control {
            label: $label,
            hint: $hint,
            unit: $unit,
            range: style::$range,
            step: $step,
            moves_layout: $moves,
            of_style: |s| s.$field,
            change: |c| &mut c.$field,
        },)*];
    };
}

controls! {
    size, "Text size", "Menus, buttons and labels", " px", SIZE, 1.0, true;
    code_size, "Code size", "Code and other fixed-width text", " px", CODE_SIZE, 1.0, true;
    contrast, "Contrast", "How strongly text and borders stand out", "%", CONTRAST, 5.0, false;
    glass, "Menu opacity", "Lower lets what's behind a menu show through", "%", GLASS, 5.0, false;
    radius, "Roundness", "Corners of buttons, menus and windows", " px", RADIUS, 1.0, false;
    spacing, "Spacing", "Room around and between things", " px", SPACING, 1.0, true;
}
