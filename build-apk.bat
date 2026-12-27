@echo off
chcp 65001 >nul
setlocal

set "TOOL_ROOT=i:\JIJI_Stusio_Antigravity\tools\android-build"
set "JAVA_HOME=%TOOL_ROOT%\jdk-21"
set "ANDROID_HOME=%TOOL_ROOT%\sdk"
set "ANDROID_SDK_ROOT=%TOOL_ROOT%\sdk"
set "PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\cmdline-tools\latest\bin;%ANDROID_HOME%\platform-tools;%PATH%"

cd /d "%~dp0"

echo [1/2] WebアセットをAndroidプロジェクトへ同期中...
call npx cap sync android
if errorlevel 1 (
  echo [エラー] cap sync に失敗しました。
  pause
  exit /b 1
)

echo [2/2] APKをビルド中...
cd /d "%~dp0android"
call gradlew.bat assembleDebug
if errorlevel 1 (
  echo [エラー] Gradle ビルドに失敗しました。
  pause
  exit /b 1
)

copy /Y "%~dp0android\app\build\outputs\apk\debug\app-debug.apk" "%~dp0naval-command.apk" >nul
echo.
echo ====================================================
echo  ビルド完了！
echo  出力先: %~dp0naval-command.apk
echo ====================================================
pause
