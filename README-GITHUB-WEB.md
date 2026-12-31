# Guide d'hébergement Web sur GitHub Pages & Pack Serveur Web (.ZIP)

Ce dépôt est configuré avec deux workflows **GitHub Actions** dédiés au Web, **sans modifier le comportement des versions bureau (`.exe`) et mobile (`.apk`)** :

---

## 🌐 1. Site Web complet hébergé directement sur GitHub Pages (`.github/workflows/deploy-pages.yml`)

- Compile directement l'interface complète de **Saned Clinic** (`vite build`) avec le chemin de base du dépôt (`/<nom-du-depot>/`) et le mode autonome navigateur (`localStorage`).
- Publie automatiquement le site sur **`https://<utilisateur>.github.io/<nom-du-depot>/`** (par exemple `https://drbencherki13-glitch.github.io/Koko/`).
- En ouvrant le lien, vous accédez directement à l'application Saned Clinic (connexion médecin/réception, dossiers patients, odontogramme, agenda, finances) avec sauvegarde locale dans le navigateur.

### Activation (1 seule fois)
1. Dans votre dépôt GitHub, ouvrez **Settings** -> **Pages**.
2. Sous **Build and deployment -> Source**, sélectionnez **GitHub Actions**.
3. Poussez votre code sur `main` ou lancez **Deploy Web App (GitHub Pages)** dans l'onglet **Actions**.

---

## 📦 2. Pack Serveur Web complet (`.github/workflows/build-web.yml`)

- Compile le frontend Vite (`dist/`) et le serveur backend Express + SQLite (`dist/server.cjs`).
- Génère l'archive **`Saned-Clinic-Web-Server.zip`** dans **Artifacts** et dans la release **`v1.0.0-web`** pour un déploiement multi-postes sur VPS, serveur local, Railway ou Render :
  ```bash
  npm install --omit=dev --legacy-peer-deps
  NODE_ENV=production APP_PORT=3000 node dist/server.cjs
  ```
