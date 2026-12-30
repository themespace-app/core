use std::sync::{Arc, Mutex};

use themespace::Error;

/// An answer being fetched on a thread of its own, so drawing never waits. A web page
/// has no other thread, so there it's fetched at once.
#[derive(Clone, Debug)]
pub(crate) struct Waiting<T>(Arc<Mutex<Option<Result<T, Error>>>>);

impl<T: Send + 'static> Waiting<T> {
    #[cfg(feature = "online")]
    pub fn start(
        ctx: &egui::Context,
        fetch: impl FnOnce() -> Result<T, Error> + Send + 'static,
    ) -> Self {
        let (waiting, fill) = Self::empty(ctx);
        aside(move || fill(fetch()));
        waiting
    }

    /// The same for something that has to be awaited, as choosing a file is.
    #[cfg(feature = "files")]
    pub fn on(
        ctx: &egui::Context,
        answer: impl Future<Output = Result<T, Error>> + MaybeSend + 'static,
    ) -> Self {
        let (waiting, fill) = Self::empty(ctx);
        #[cfg(not(target_family = "wasm"))]
        aside(move || fill(pollster::block_on(answer)));
        #[cfg(target_family = "wasm")]
        wasm_bindgen_futures::spawn_local(async move { fill(answer.await) });
        waiting
    }

    /// An answer that's there already.
    #[cfg(feature = "files")]
    pub fn ready(ctx: &egui::Context, answer: Result<T, Error>) -> Self {
        let (waiting, fill) = Self::empty(ctx);
        fill(answer);
        waiting
    }

    fn empty(ctx: &egui::Context) -> (Self, impl FnOnce(Result<T, Error>) + Send + 'static) {
        let slot = Arc::new(Mutex::new(None));
        let (filled, ctx) = (slot.clone(), ctx.clone());
        let fill = move |answer| {
            *filled.lock().unwrap() = Some(answer);
            // egui may be asleep until the next click.
            ctx.request_repaint();
        };
        (Self(slot), fill)
    }

    /// The answer, once, when it's there.
    pub fn take(&self) -> Option<Result<T, Error>> {
        self.0.lock().unwrap().take()
    }
}

/// Does something without holding up drawing, where there's a thread for it.
#[cfg(any(feature = "online", not(target_family = "wasm")))]
pub(crate) fn aside(task: impl FnOnce() + Send + 'static) {
    #[cfg(not(target_family = "wasm"))]
    std::thread::spawn(task);
    #[cfg(target_family = "wasm")]
    task();
}

/// `Send`, except in a web page, where nothing leaves the thread.
#[cfg(all(feature = "files", not(target_family = "wasm")))]
pub(crate) use Send as MaybeSend;
#[cfg(all(feature = "files", target_family = "wasm"))]
pub(crate) trait MaybeSend {}
#[cfg(all(feature = "files", target_family = "wasm"))]
impl<T> MaybeSend for T {}
