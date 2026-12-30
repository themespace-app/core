//! Files only this person can read.
use std::{
    fs::{self, File},
    io,
    path::Path,
};

fn options() -> fs::OpenOptions {
    #[allow(unused_mut)]
    let mut options = fs::OpenOptions::new();
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::mode(&mut options, 0o600);
    options
}

/// Makes a folder, if it isn't there.
pub(crate) fn folder(path: &Path) -> io::Result<()> {
    let mut make = fs::DirBuilder::new();
    make.recursive(true);
    #[cfg(unix)]
    std::os::unix::fs::DirBuilderExt::mode(&mut make, 0o700);
    make.create(path)
}

/// Opens a file, and makes it if it isn't there.
pub(crate) fn open(path: &Path) -> io::Result<File> {
    options()
        .write(true)
        .create(true)
        .truncate(false)
        .open(path)
}

#[cfg(feature = "online")]
pub(crate) fn read(file: &Path) -> Option<String> {
    #[cfg(target_family = "wasm")]
    return storage()?.get_item(file.to_str()?).ok()?;
    #[cfg(not(target_family = "wasm"))]
    fs::read_to_string(file).ok()
}

#[cfg(feature = "online")]
pub(crate) fn remove(file: &Path) {
    #[cfg(target_family = "wasm")]
    if let (Some(storage), Some(name)) = (storage(), file.to_str()) {
        let _ = storage.remove_item(name);
    }
    #[cfg(not(target_family = "wasm"))]
    let _ = fs::remove_file(file);
}

/// A web page has no files, only this.
#[cfg(all(target_family = "wasm", feature = "online"))]
fn storage() -> Option<web_sys::Storage> {
    web_sys::window()?.local_storage().ok()?
}

/// The same as for a real file.
#[cfg(all(target_family = "wasm", feature = "online"))]
pub(crate) fn write(file: &Path, text: &str) -> io::Result<()> {
    let kept = storage()
        .zip(file.to_str())
        .and_then(|(storage, name)| storage.set_item(name, text).ok());
    kept.ok_or_else(|| io::ErrorKind::Unsupported.into())
}

/// Replaces a file whole. It's never readable by anyone else, not even for a moment.
#[cfg(not(all(target_family = "wasm", feature = "online")))]
pub(crate) fn write(file: &Path, text: &str) -> io::Result<()> {
    use std::{io::Write as _, time::SystemTime};
    if let Some(parent) = file.parent() {
        folder(parent)?;
    }
    let stamp = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map_or(0, |d| d.as_nanos());
    let mut name = file.as_os_str().to_owned();
    name.push(format!(".{}-{stamp}", std::process::id()));
    let written = options()
        .write(true)
        .create_new(true)
        .open(&name)
        .and_then(|mut out| out.write_all(text.as_bytes()))
        .and_then(|()| fs::rename(&name, file));
    if written.is_err() {
        let _ = fs::remove_file(&name);
    }
    written
}
