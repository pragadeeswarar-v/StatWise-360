# StatWise 360

Sales analytics, statistical analysis, forecasting, and decision-support web application built with React, TypeScript, Vite, FastAPI, Pandas, NumPy, and SciPy.

## Project structure

- `frontend/` — React + TypeScript + Vite application
- `backend/` — FastAPI analytics API
- `backend/app/main.py` — API endpoints and analytics logic
- `backend/test/` — backend tests
- `backend/data/raw/` — place the Rossmann CSV files here (not committed)

## Dataset setup

Download the Rossmann Store Sales dataset and place these files in:

`backend/data/raw/`
- `train.csv`
- `store.csv`

Raw dataset files are excluded from Git to keep the repository lightweight. The backend expects both files at the paths above.

## Run the backend

From the repository root:

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API runs at `http://127.0.0.1:8000`. Interactive API documentation is available at `/docs`.

## Run the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite will show the local frontend URL (normally `http://localhost:5173`).

## Build and checks

```bash
cd frontend
npm run build
npm run lint
```

Run backend tests from `backend/` with:

```bash
pytest
```

## Notes

- Install dependencies from the provided manifests; do not commit virtual environments or `node_modules`.
- Keep API keys and local environment files out of Git.
- Statistical results should be interpreted with the assumptions and limitations described in the application.
