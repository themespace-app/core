#![doc = include_str!("../README.md")]
use std::sync::{Mutex, PoisonError};

use tauri::{
    Manager, Runtime, State,
    plugin::{Builder, TauriPlugin},
};
use themespace::hub::{Hub, Link};

/// Empty where the hub doesn't work yet, so the panel leaves its row out.
struct Shared(Option<Mutex<Link>>);

/// `js/src/core/hub.ts` asks. Not on the main thread: it reads files.
#[tauri::command(async)]
fn ask(shared: State<'_, Shared>, request: &str) -> Result<String, &'static str> {
    let link = shared.0.as_ref().ok_or("There's no hub here.")?;
    let mut link = link.lock().unwrap_or_else(PoisonError::into_inner);
    Ok(link.answer(request))
}

/// Connects the panel to the person's other apps. They see this one as its `productName`.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("themespace")
        .invoke_handler(tauri::generate_handler![ask])
        .setup(|app, _| {
            let name = &app.package_info().name;
            let link = Hub::folder().map(|folder| Mutex::new(Link::new(Hub::new(&folder, name))));
            app.manage(Shared(link));
            Ok(())
        })
        .build()
}
