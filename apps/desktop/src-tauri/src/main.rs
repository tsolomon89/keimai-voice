#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// use tauri::api::process::{Command, CommandEvent};
use tauri::Manager;

fn main() {
  tauri::Builder::default()
    .setup(|app| {
        let window = app.get_window("main").unwrap();
        
        // Spawn the sidecar
        // Spawn the engine process manually from resources
        let resource_path = app.path_resolver()
            .resolve_resource("resources/engine/engine.exe")
            .expect("failed to resolve engine resource");
            
        println!("Spawning engine from: {:?}", resource_path);

        let mut cmd = std::process::Command::new(resource_path);
        
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
        }

        cmd.stdout(std::process::Stdio::piped())
           .stderr(std::process::Stdio::piped());

        let mut child = cmd.spawn().expect("Failed to spawn engine");
        
        // Handle stdout
        let stdout = child.stdout.take().unwrap();
        let window_clone = window.clone();
        std::thread::spawn(move || {
            let reader = std::io::BufReader::new(stdout);
            for line in std::io::BufRead::lines(reader) {
                if let Ok(l) = line {
                    println!("ENGINE: {}", l);
                    window_clone.emit("engine-stdout", l).unwrap_or(());
                }
            }
        });

        // Handle stderr
        let stderr = child.stderr.take().unwrap();
        let window_clone2 = window.clone();
        std::thread::spawn(move || {
            let reader = std::io::BufReader::new(stderr);
            for line in std::io::BufRead::lines(reader) {
                if let Ok(l) = line {
                    eprintln!("ENGINE ERR: {}", l);
                    window_clone2.emit("engine-stderr", l).unwrap_or(());
                }
            }
        });
        
        Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
