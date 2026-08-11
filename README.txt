JARVIS Full Offline Installer - README

Steps to build the offline installer (high-level):
1) Edit installer/installer_config.json and fill the following URLs:
   - ollamaInstallerUrl: full URL to Ollama offline installer (.exe)
   - models: array of full URLs to model archive files (tar/zip)
   - ffmpegUrl: static Windows build ZIP of FFmpeg
   - pythonEmbeddableUrl: optionally the Microsoft Python embeddable zip

2) Place your built app files (Electron frontend + backend exe/py) into the 'app' folder next to this installer folder.

3) Install NSIS (makensis) and ensure makensis is in PATH.

4) Run PowerShell as Administrator and execute:
   .\installer\build_installer.ps1

5) The script will download artifacts into installer_build\staging and produce the NSIS installer in installer_build\output when complete.

Notes:
- The offline model downloads are large (1–6 GB each). Ensure sufficient disk space.
- The NSIS script is a template: adjust silent installer flags for specific installers.
- After installation, launch JARVIS and use the "Connect to ChatGPT" button to authenticate via Edge if desired.

If you want, I can:
- Auto-fill common free model URLs for Ollama (requires internet now).
- Start the build script and monitor progress.
