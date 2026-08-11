; NSIS script template for JARVIS Full Offline Installer
; Place this file next to build_installer.ps1 and run makensis on it.

!define PRODUCT_NAME "JARVIS - Viral Shorts Builder"
!define PRODUCT_VERSION "1.0.0"
!define COMPANY_NAME "Jarvis Labs"

; Staging folder passed via -DSTAGING="path"
Var STAGING
Var OUTPUT

Name "${PRODUCT_NAME} ${PRODUCT_VERSION}"
OutFile "${OUTPUT}\Jarvis_Offline_Installer_${PRODUCT_VERSION}.exe"
InstallDir "$PROGRAMFILES64\\JARVIS"
ShowInstDetails show
RequestExecutionLevel admin

Section "Install Files"
  ; Set working staging folder
  StrCpy $STAGING "$STAGING"

  ; Copy app
  SetOutPath "$INSTDIR"
  ; Copy folder contents from staging\app
  ; The build script should have placed everything under STAGING\\app
  ; Use copy command to copy recursively
  nsExec::ExecToLog 'cmd /C xcopy /E /I "$STAGING\\app" "$INSTDIR"'

  ; Install Ollama (silent) if present
  IfFileExists "$STAGING\\*.exe" 0 +2
  ; Example: run ollama installer silently if supports /S
  ; nsExec::ExecToLog '"$STAGING\\ollama_installer.exe" /S'

  ; Place models into %USERPROFILE%\\.ollama\\models
  ; Create the models folder and extract archives if needed
  CreateDirectory "$PROFILE\\.ollama"
  CreateDirectory "$PROFILE\\.ollama\\models"
  ; Copy model files
  nsExec::ExecToLog 'cmd /C xcopy /E /I "$STAGING\\models" "$PROFILE\\.ollama\\models"'

  ; Add desktop shortcut only (user requested only desktop icon)
  CreateShortCut "$DESKTOP\\JARVIS.lnk" "$INSTDIR\\jarvis.exe"

SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\\jarvis.exe"
  RMDir /r "$INSTDIR"
  DeleteShortCut "$DESKTOP\\JARVIS.lnk"
SectionEnd
