@echo off
chcp 65001 >nul
setlocal

set "TOOL_ROOT=i:\JIJI_Stusio_Antigravity\tools\android-build"
set "JAVA_HOME=%TOOL_ROOT%\jdk-21"
set "ANDROID_HOME=%TOOL_ROOT%\sdk"
set "ANDROID_SDK_ROOT=%TOOL_ROOT%\sdk"
set "PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\cmdline-tools\latest\bin;%ANDROID_HOME%\platform-tools;%PATH%"
set "SIGN_CFG=%TOOL_ROOT%\keystore\signing.env.json"

cd /d "%~dp0"

echo [1/3] WebアセットをAndroidプロジェクトへ同期中...
call npx cap sync android
if errorlevel 1 (
  echo [エラー] cap sync に失敗しました。
  pause
  exit /b 1
)

echo [2/3] 固定署名鍵を読み込み中...
for /f "usebackq tokens=1,* delims==" %%A in (`powershell -NoProfile -Command "$c = Get-Content '%SIGN_CFG%' -Raw | ConvertFrom-Json; Write-Output ('ANDROID_KEYSTORE_PATH=' + $c.keystorePath); Write-Output ('ANDROID_KEYSTORE_PASS=' + $c.storePassword); Write-Output ('ANDROID_KEY_ALIAS=' + $c.keyAlias); Write-Output ('ANDROID_KEY_PASS=' + $c.keyPassword)"`) do (
  set "%%A=%%B"
)

echo [3/3] 固定署名付きリリースAPKをビルド中...
cd /d "%~dp0android"
call gradlew.bat assembleRelease
if errorlevel 1 (
  echo [エラー] Gradle ビルドに失敗しました。
  pause
  exit /b 1
)

copy /Y "%~dp0android\app\build\outputs\apk\release\app-release.apk" "%~dp0naval-command.apk" >nul
echo.
echo ====================================================
echo  署名済みAPKのビルド完了！（毎回上書きアップデート可能）
echo  出力先: %~dp0naval-command.apk
echo ====================================================
pause
