@echo off
rem One-time fix: GitHub's bot rebuilt data\hub.js and feed.xml while you edited them here.
rem Keeps your versions of those files (the bot regenerates them after the push), then pushes.
cd /d "%~dp0"
git rebase --abort >nul 2>nul
git add -A
git commit -q -m "Update hub (%date%)" >nul 2>nul
git fetch origin
git merge -X ours --no-edit origin/main
if errorlevel 1 (
  echo [X] Merge failed. Nothing was pushed. Copy this window's text into a new Claude session.
  pause & exit /b 1
)
git push -u origin main
if errorlevel 1 (
  echo [X] Push failed. Copy this window's text into a new Claude session.
) else (
  echo [OK] Hub pushed. The site updates within a few minutes.
)
pause
