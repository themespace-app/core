//! One question to a server, and its answer.
use serde_json::Value;

/// What the server said, whatever it was.
pub(super) struct Answer {
    pub status: u16,
    /// Nothing when the connection was lost halfway.
    pub text: Option<String>,
}

pub(super) struct Question<'a> {
    pub method: &'static str,
    pub address: &'a str,
    /// The `Authorization` header.
    pub login: Option<String>,
    pub body: Option<Value>,
}

/// Nothing when the server couldn't be reached.
#[cfg(not(target_family = "wasm"))]
pub(super) fn ask(question: Question) -> Option<Answer> {
    use ureq::http::{Request, header::AUTHORIZATION, header::CONTENT_TYPE};
    let mut request = Request::builder()
        .method(question.method)
        .uri(question.address);
    if let Some(login) = question.login {
        request = request.header(AUTHORIZATION, login);
    }
    if question.body.is_some() {
        request = request.header(CONTENT_TYPE, "application/json");
    }
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(std::time::Duration::from_secs(15)))
        .max_redirects(0)
        .http_status_as_error(false)
        .user_agent(concat!("themespace-rust/", env!("CARGO_PKG_VERSION")))
        .build()
        .into();
    let answer = match question.body {
        Some(body) => agent.run(request.body(body.to_string()).ok()?),
        None => agent.run(request.body(()).ok()?),
    };
    let mut answer = answer.ok()?;
    Some(Answer {
        status: answer.status().as_u16(),
        text: answer.body_mut().read_to_string().ok(),
    })
}

/// The same in a web page, which has no threads to wait on, so the page waits too.
#[cfg(target_family = "wasm")]
pub(super) fn ask(question: Question) -> Option<Answer> {
    let request = web_sys::XmlHttpRequest::new().ok()?;
    let (method, address) = (question.method, question.address);
    request.open_with_async(method, address, false).ok()?;
    if let Some(login) = question.login {
        request.set_request_header("Authorization", &login).ok()?;
    }
    let sent = question.body.map(|body| body.to_string());
    if sent.is_some() {
        let kind = "application/json";
        request.set_request_header("Content-Type", kind).ok()?;
    }
    request.send_with_opt_str(sent.as_deref()).ok()?;
    Some(Answer {
        status: request.status().ok()?,
        text: request.response_text().ok()?,
    })
}
