fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_themespace::init())
        .run(tauri::generate_context!())
        .expect("Notebook couldn't start");
}
