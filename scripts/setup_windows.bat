@echo off
REM One-time setup. Run from the project root:  scripts\setup_windows.bat
echo === Checking tools ===
python --version || (echo Python not found. Install Python 3.11 or 3.12 from python.org & exit /b 1)
node --version   || (echo Node.js not found. Install Node 20+ LTS from nodejs.org & exit /b 1)
git --version    || echo (Git not found - optional but recommended)

echo === Backend ===
cd backend
python -m venv .venv
call .venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
if not exist .env copy .env.example .env
cd ..

echo === Frontend ===
cd frontend
call npm install
if not exist .env copy .env.example .env
cd ..

echo.
echo Done. Edit backend\.env and frontend\.env, then use scripts\run_backend.bat and scripts\run_frontend.bat
echo (TensorFlow is installed later in Phase 6:  pip install -r backend\requirements-ml.txt)
