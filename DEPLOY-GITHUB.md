# Deploy Moda Sweets from GitHub → Vercel

This project is already a Git repository with one commit. Follow these steps once.

## 1. Create the repository on GitHub

1. Go to <https://github.com/new>
2. Repository name: `moda-sweets`
3. Leave it **empty** — do NOT tick “Add a README file”, “.gitignore” or “license”.
4. Choose **Private** if you prefer, then *Create repository*.

## 2. Push this code

Run these inside the `moda` folder (replace `YOUR-USERNAME` with your GitHub username):

```bash
git remote add origin https://github.com/YOUR-USERNAME/moda-sweets.git
git branch -M main
git push -u origin main
```

If GitHub asks for a password, create a **Personal Access Token**
(GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) →
*Generate new token*, tick **repo**) and use it as the password.

## 3. Import it into Vercel

1. <https://vercel.com/new> → **Import** the `moda-sweets` repository.
2. Vercel reads `vercel.json` automatically — do not change anything:

   | Setting | Value |
   |---|---|
   | Framework Preset | Vite |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |
   | Root Directory | `.` (repository root) |

3. **Before the first deploy**, open *Environment Variables* and paste the whole contents of
   `vercel.env` (the file is git-ignored — it never leaves your machine). Vercel splits it into
   separate variables.
4. Press **Deploy**.

## 4. After the first successful deploy

1. **Settings → Environment Variables → add `APP_URL`** = your real Vercel URL
   (e.g. `https://moda-sweets.vercel.app`) and **Redeploy** — password-reset links are built from it.
2. If you use Supabase, run the migration **once** from this folder (with the env vars filled in):
   ```bash
   npm run migrate
   ```
   This creates the `docs` table and pushes the local data into Supabase.
3. Sign in with your admin email, then **Admin → Settings**:
   - address, phone, WhatsApp, hours → the address block, map and WhatsApp button appear
   - **InstaPay address** → the transfer option appears at checkout
4. **Admin → Products** → set real names, prices and photos.

## Day-to-day

```bash
git add -A && git commit -m "what changed" && git push
```

Every push deploys automatically. Payment methods at checkout:

- **Cash on delivery** — always on.
- **InstaPay transfer** — appears as soon as you fill the InstaPay address in Settings;
  you confirm each transfer from **Admin → Orders**.
- **Card / wallet (Paymob)** — appears automatically the day you add real Paymob keys.
  Until then it stays hidden, so no customer is ever sent to a demo gateway.
