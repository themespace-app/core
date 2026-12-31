//! Files someone picks or drops.
use egui::Context;
use themespace::{Error, IMAGE_SIDE};

use crate::waiting::Waiting;

const THEME_LIMIT: usize = 1024 * 1024;
const IMAGE_LIMIT: usize = 12 * 1024 * 1024;

/// Nothing when they closed the window without picking.
pub(crate) fn pick<T: Send + 'static>(
    ctx: &Context,
    name: &str,
    endings: &[&str],
    read: fn(&[u8]) -> Result<T, Error>,
) -> Waiting<Option<T>> {
    // macOS wants the window made on this thread, and waited for on another.
    let window = rfd::AsyncFileDialog::new()
        .add_filter(name, endings)
        .pick_file();
    Waiting::on(ctx, async move {
        match window.await {
            Some(file) => read(&file.read().await).map(Some),
            None => Ok(None),
        }
    })
}

/// What a file is called, and what's in it.
pub(crate) type Named<T> = (String, Result<T, Error>);

/// The same for any number of files. One that can't be read is among them.
pub(crate) fn pick_many<T: Send + 'static>(
    ctx: &Context,
    name: &str,
    endings: &[&str],
    read: fn(&[u8]) -> Result<T, Error>,
) -> Waiting<Vec<Named<T>>> {
    let window = rfd::AsyncFileDialog::new()
        .add_filter(name, endings)
        .pick_files();
    Waiting::on(ctx, async move {
        let mut files = Vec::new();
        for file in window.await.unwrap_or_default() {
            files.push((file.file_name(), read(&file.read().await)));
        }
        Ok(files)
    })
}

/// Any number of files dropped on the app.
pub(crate) fn dropped_many<T: Send + 'static>(
    ctx: &Context,
    files: Vec<egui::DroppedFileHandle>,
    read: fn(&[u8]) -> Result<T, Error>,
) -> Waiting<Vec<Named<T>>> {
    let named = move |file: &egui::DroppedFileHandle, bytes: Result<Vec<u8>, String>| {
        let name = file.path().file_name().unwrap_or_default();
        let text = bytes.map_err(Error).and_then(|bytes| read(&bytes));
        (name.to_string_lossy().into_owned(), text)
    };
    #[cfg(target_family = "wasm")]
    return Waiting::on(ctx, async move {
        let mut read = Vec::new();
        for file in &files {
            read.push(named(file, file.bytes_async().await));
        }
        Ok(read)
    });
    #[cfg(not(target_family = "wasm"))]
    Waiting::ready(ctx, Ok(files.iter().map(|f| named(f, f.bytes())).collect()))
}

/// One file dropped on the app.
pub(crate) fn dropped<T: Send + 'static>(
    ctx: &Context,
    file: egui::DroppedFileHandle,
    read: fn(&[u8]) -> Result<T, Error>,
) -> Waiting<Option<T>> {
    let answer = move |bytes: Result<Vec<u8>, String>| read(&bytes.map_err(Error)?).map(Some);
    #[cfg(target_family = "wasm")]
    return Waiting::on(ctx, async move { answer(file.bytes_async().await) });
    #[cfg(not(target_family = "wasm"))]
    Waiting::ready(ctx, answer(file.bytes()))
}

pub(crate) fn theme(bytes: &[u8]) -> Result<String, Error> {
    if bytes.len() > THEME_LIMIT {
        return Err(Error("Choose a theme file smaller than 1 MB.".to_owned()));
    }
    let text = std::str::from_utf8(bytes);
    text.map(|text| text.trim_start_matches('\u{feff}').to_owned())
        .map_err(|_| Error("That file isn't a theme. Choose a ThemeSpace JSON file.".to_owned()))
}

/// The picture's pixels, small enough to read its colours from.
pub(crate) fn image(bytes: &[u8]) -> Result<Vec<u8>, Error> {
    if bytes.len() > IMAGE_LIMIT {
        return Err(Error("Choose an image smaller than 12 MB.".to_owned()));
    }
    let unreadable =
        || Error("This image could not be read. Choose a PNG, JPG, WebP or GIF.".to_owned());
    let mut reader = image::ImageReader::new(std::io::Cursor::new(bytes))
        .with_guessed_format()
        .map_err(|_| unreadable())?;
    let mut limits = image::Limits::default();
    limits.max_image_width = Some(16_384);
    limits.max_image_height = Some(16_384);
    reader.limits(limits);
    let mut image = reader.decode().map_err(|_| unreadable())?;
    if image.width().max(image.height()) > IMAGE_SIDE {
        image = image.thumbnail(IMAGE_SIDE, IMAGE_SIDE);
    }
    Ok(image.to_rgba8().into_raw())
}

/// Saves `text` to the person's downloads, as a web page does.
#[cfg(target_family = "wasm")]
pub(crate) fn save(ctx: &Context, name: &str, text: String) -> Waiting<Option<String>> {
    let saved = themespace::download(name, &text).map(|()| name.to_owned());
    let problem = || Error("That file couldn't be saved.".to_owned());
    Waiting::ready(ctx, saved.map(Some).ok_or_else(problem))
}

/// Saves `text` where someone chooses. The file's name, or nothing when they
/// closed the window.
#[cfg(not(target_family = "wasm"))]
pub(crate) fn save(ctx: &Context, name: &str, text: String) -> Waiting<Option<String>> {
    let window = rfd::AsyncFileDialog::new()
        .add_filter("Themes", &["json"])
        .set_file_name(name)
        .save_file();
    Waiting::on(ctx, async move {
        let Some(file) = window.await else {
            return Ok(None);
        };
        let problem = |_| Error("That file couldn't be saved. Choose another place.".to_owned());
        file.write(text.as_bytes()).await.map_err(problem)?;
        Ok(Some(file.file_name()))
    })
}
