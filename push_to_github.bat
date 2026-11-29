@echo off
setlocal EnableExtensions
title myceliation.github.io - push to GitHub
cd /d "%~dp0"
set "OWNER=myceliation"
set "REPO=myceliation.github.io"
set "URL=https://github.com/%OWNER%/%REPO%.git"

echo.
echo  myceliation.github.io  ^|  push to GitHub
echo  ------------------------------------------------------------
echo.

echo [1/6] Checking for git...
where git >nul 2>nul
if errorlevel 1 ( echo   [FAIL] Git is not installed. Get it from https://git-scm.com/download/win & goto :end )
echo   [OK]

echo [2/6] Rebuilding generated files (optional, needs Python)...
where python >nul 2>nul
if errorlevel 1 (
  echo   [SKIP] Python not found. The GitHub Action will rebuild after the push.
) else (
  python tools\build.py >nul
  if errorlevel 1 ( echo   [FAIL] tools\build.py found a problem in data\hub.json. Fix it and run this again. & goto :end )
  echo   [OK]
)

echo [3/6] Checking whether the repository exists on GitHub...
set "EXISTS=0"
git ls-remote "%URL%" >nul 2>nul && set "EXISTS=1"
if "%EXISTS%"=="1" ( echo   [OK] It exists. ) else (
  echo   Not found. Creating %OWNER%/%REPO% ...
  powershell -NoProfile -ExecutionPolicy Bypass -File "tools\create_repo.ps1" -Owner %OWNER% -Repo %REPO%
  if errorlevel 1 ( echo   [FAIL] Could not create the repository. & goto :end )
  echo   [OK] Created.
)

echo [4/6] Preparing the local repository...
if not exist ".git" ( git init -q )
git checkout -q -B main
git remote remove origin >nul 2>nul
git remote add origin "%URL%"
git add -A
git diff --cached --quiet && ( echo   [OK] Nothing new to commit. ) || (
  git commit -q -m "Publish myceliation hub" && echo   [OK] Committed.
)

echo [5/6] Keeping a backup of anything already on GitHub...
if "%EXISTS%"=="1" (
  git fetch -q origin main >nul 2>nul
  if not errorlevel 1 (
    git push -q origin FETCH_HEAD:refs/heads/archive/pre-hub-%RANDOM% >nul 2>nul && echo   [OK] The old main branch is saved under archive/pre-hub-*. || echo   [SKIP] Nothing to back up.
  ) else ( echo   [SKIP] Nothing to back up. )
) else ( echo   [SKIP] New repository. )

echo [6/6] Pushing...
git push -u -f origin main
if errorlevel 1 ( echo   [FAIL] Push failed. If it mentions "workflow" scope, sign in again with: git credential-manager github login & goto :end )
echo   [OK]

echo.
echo  Done. The site will be live in a minute or two at:
echo    https://%REPO%/
echo  GitHub Pages for a ^<name^>.github.io repository turns on by itself.
echo  If it does not: Settings ^> Pages ^> Source: Deploy from a branch ^> main / root.
start "" "https://github.com/%OWNER%/%REPO%"
:end
echo.
pause
