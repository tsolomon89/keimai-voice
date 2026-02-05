from PIL import Image
import os
import sys

def generate_icons(source_path, target_dir):
    if not os.path.exists(target_dir):
        os.makedirs(target_dir)
        
    img = Image.open(source_path)
    
    # 32x32.png
    img.resize((32, 32)).save(os.path.join(target_dir, "32x32.png"))
    
    # 128x128.png
    img.resize((128, 128)).save(os.path.join(target_dir, "128x128.png"))
    
    # icon.ico
    # ICO typically contains multiple sizes
    img.save(os.path.join(target_dir, "icon.ico"), format='ICO', sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
    
    # icon.icns (Optional, simplistic approach, might fail strict validation but worth a shot if needed)
    # Pillow doesn't inherently save ICNS well without plugin? 
    # Actually, for Windows build we might not need it if we remove from config?
    # But let's try to save it or just skip it and rely on config removal if needed.
    # For now, let's just create a dummy file for ICNS or use png content renamed if not critical for Windows.
    # Actually, let's remove icns from tauri.conf.json if possible, but strict build might want it.
    
    print("Icons generated.")

if __name__ == "__main__":
    src = sys.argv[1]
    tgt = sys.argv[2]
    generate_icons(src, tgt)
