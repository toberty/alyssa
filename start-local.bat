@echo off
cd /d "%~dp0"
echo Starting Alyssa's library at http://localhost:5180
echo Press Ctrl+C to stop.
where py >nul 2>&1 && py -m http.server 5180 && goto :eof
where python >nul 2>&1 && python -m http.server 5180 && goto :eof
where npx >nul 2>&1 && npx --yes serve . -p 5180 && goto :eof
echo No Python or Node found.
pause
