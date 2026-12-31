//! `themespace::hub::Link` for Node.
use std::sync::{Arc, Mutex, PoisonError};

use napi::{Env, Result, Task, bindgen_prelude::AsyncTask};
use napi_derive::napi;
use themespace::hub::{Hub, Link};

#[napi]
pub struct NativeLink(Arc<Mutex<Link>>);

pub struct Ask {
    link: Arc<Mutex<Link>>,
    request: String,
}

/// Off the main thread: it reads files.
impl Task for Ask {
    type Output = String;
    type JsValue = String;

    fn compute(&mut self) -> Result<String> {
        let mut link = self.link.lock().unwrap_or_else(PoisonError::into_inner);
        Ok(link.answer(&self.request))
    }

    fn resolve(&mut self, _: Env, answer: String) -> Result<String> {
        Ok(answer)
    }
}

#[napi]
impl NativeLink {
    #[napi]
    pub fn answer(&self, request: String) -> AsyncTask<Ask> {
        let link = self.0.clone();
        AsyncTask::new(Ask { link, request })
    }
}

/// `null` where the hub doesn't work yet. `program` is for an app that Electron's own
/// program runs, as while it's being made.
#[napi]
pub fn link(name: String, program: Option<String>) -> Option<NativeLink> {
    let folder = Hub::folder()?;
    let hub = match program {
        Some(program) => Hub::of_program(&folder, &name, &program),
        None => Hub::new(&folder, &name),
    };
    Some(NativeLink(Arc::new(Mutex::new(Link::new(hub)))))
}
