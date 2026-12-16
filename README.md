# WeaveGen AI – Generative Intelligence for Handloom Design Innovation

Final-year B.Tech AI & DS major project (CVR College of Engineering).

**Stack**: React 19 + Vite + Tailwind CSS | FastAPI + Uvicorn | TensorFlow/Keras Conditional GAN (cGAN) | OpenCV / Pillow / scikit-learn | ReportLab | Supabase (PostgreSQL, Auth, Storage, RLS).

---

## Implemented Screens (All 16 + Admin)
1. **Landing Page** (`/`) – Editorial dark hero, pillars, heritage about section, workflow steps, gallery, and 7 Indian regional traditions.
2. **Login / Signup** (`/login`, `/signup`) – Supabase Auth, validation, forgot-password reset, Google OAuth hook.
3. **Multi-User Role Selection** (`/role`) – Artisan / Designer selection persisted to DB (Admin is administrator-provisioned).
4. **Dashboard** (`/dashboard`) – Real DB counts, quick actions, recent designs, recent activity.
5. **Generate Design** (`/generate`) – Motif, region, multi-color picker, symmetry, density, optional reference image.
6. **Generated Variations** (`/variations`) – Grid preview with honest cGAN vs procedural-preview labeling.
7. **Product Selection** (`/product`) – Saree, Dupatta, Fabric (Meter), Stole, Lehenga, Other.
8. **Region Mapping** (`/region`) – Pochampally, Mangalagiri, Ilkal, Baluchari, Patola, Kanchipuram, Sambalpuri, Other Regions.
9. **Product Visualization** (`/visualize`) – Multi-region Body/Border/Pallu draping (`Full`, `Close-up`, `Pallu`, `Border`, `Body` views) + PNG download.
10. **Design Analysis** (`/analysis`) – K-Means dominant colors, RGB distance, symmetry bars, Canny edge density, similarity score.
11. **Design Editor** (`/editor`) – Non-destructive mirroring, symmetry, motif scaling, contrast, brightness, palette recoloring, save copy.
12. **My Designs / Library** (`/designs`) – All, Favourites, Recent, Collections, search, download, delete confirmation.
13. **Production Tools** (`/production`) – Specs, visual weave simulation grid, HEX/RGB codes, repeat preview, cost estimator, PDF export.
14. **AI Design Assistant** (`/assistant`) – Configurable Gemini provider with honestly labeled local handloom fallback.
15. **Community & Inspiration** (`/community`) – Trending/Latest/Popular/Challenges, search/tags, single-like constraint, upload.
16. **Profile & Settings** (`/profile`) – Profile info, preferences, notifications, privacy, help.
17. **Admin Console** (`/admin`) – Dataset inventory review & community moderation (Admin RBAC enforced).

---

## Quick Start (Windows)

### 1. One-Time Supabase Setup
Run these 3 SQL files in order inside **Supabase Dashboard → SQL Editor**:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_storage.sql`

Full guide: `docs/SUPABASE_SETUP.md`.

### 2. Run the Backend (Terminal 1)
```powershell
cd backend
.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
- API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health?check_db=true`

### 3. Run the Frontend (Terminal 2)
```powershell
cd frontend
npm run dev
```
- Web App: `http://localhost:5173`

### 4. Run Automated Tests
```powershell
# Backend
cd backend
.venv\Scripts\pytest.exe -v

# Frontend
cd frontend
npm test
npm run build
```

---

## AI / cGAN Training (Google Colab GPU Recommended)
- Dataset audit & manifest: `data/processed/dataset_manifest.json` (346 unique non-corrupt Neural-Loom images) & `ml/reports/dataset_samples.png`.
- Open `ml/WeaveGen_cGAN_Colab.ipynb` in Google Colab (T4 GPU), train the cGAN, and download `generator.keras` into `backend/checkpoints/generator.keras`.
- To enable live TensorFlow inference inside `.venv`, install: `backend\.venv\Scripts\pip.exe install -r backend\requirements-ml.txt`.

---

## Honest Limitations
- Neural-Loom contains Assamese Mekhela Chador and unlabelled saree photos; unverified motif/regional labels are not fabricated.
- When `backend/checkpoints/generator.keras` is absent, `/api/generation/generate` clearly labels outputs as `procedural_preview` (`is_ai_generated: false`).
- When `GEMINI_API_KEY` is unset in `backend/.env`, `/api/assistant/chat` uses an explicitly labeled local handloom fallback.
- Weave simulation and cost estimates are planning previews only (not validated loom punch cards or vendor quotes).
