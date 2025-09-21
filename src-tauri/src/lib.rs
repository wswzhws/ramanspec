#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            list_serial_ports,
            enable_laser,
            start_sampling,
            save_data,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

/// 列出所有可用的串口
#[tauri::command]
fn list_serial_ports() -> Result<Vec<String>, String> {
    let ports = serialport::available_ports().map_err(|e| e.to_string())?;
    Ok(ports.into_iter().map(|p| p.port_name).collect())
}

/// 使能激光器
#[tauri::command]
fn enable_laser(port: String) -> Result<String, String> {
    println!("Enabling laser on port: {}", port);
    // ⚠️ 这是占位符，实际需要在这里实现串口通信
    // 比如：
    // let mut serial_port = serialport::open(&port).map_err(|e| e.to_string())?;
    // serial_port.write_all(b"ENABLE\n").map_err(|e| e.to_string())?;

    Ok(format!("Laser enabled on {}", port))
}

/// 启动采样
#[tauri::command]
fn start_sampling() -> Result<String, String> {
    println!("Starting data sampling...");
    // ⚠️ 这是占位符，实际需要在这里启动数据采集和处理

    // 可以在这里创建一个后台线程来持续采集数据，并通过 tauri::AppHandle::emit_all() 实时发送数据到前端
    // app_handle.emit_all("spectrum_data", &data);

    Ok("Sampling process started.".to_string())
}

/// 保存数据到文件
#[tauri::command]
fn save_data(path: String, file_name: String, data: Vec<f64>) -> Result<String, String> {
    println!("Saving data to path: {}", path);
    println!("File name: {}", file_name);
    println!("Data points: {}", data.len());

    // ⚠️ 这是占位符，实际需要将数据写入文件
    // 比如：
    // use std::fs::File;
    // use std::io::Write;
    // let file_path = std::path::Path::new(&path).join(&file_name).with_extension("csv");
    // let mut file = File::create(&file_path).map_err(|e| e.to_string())?;
    // for value in data {
    //     writeln!(file, "{}", value).map_err(|e| e.to_string())?;
    // }

    Ok(format!("Data saved successfully to {}", path))
}
