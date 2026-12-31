# Guide de génération automatique de l'exécutable Windows (.EXE) via GitHub

Ce projet est configuré avec **GitHub Actions** et **Electron Builder** pour générer automatiquement l'application Windows (.exe) dès que le code est envoyé sur GitHub.

---

## 📁 Fichiers ajoutés pour la génération .EXE

1. **`.github/workflows/build-exe.yml`** :
   - Le workflow GitHub Actions qui s'exécute sur une machine virtuelle Windows (`windows-latest`).
   - Installe Node.js et les dépendances nécessaires.
   - Compile le frontend Vite et le serveur Express backend.
   - Emballe l'application en installateur Windows officiel (`Saned Clinic Setup.exe`).
   - Publie l'exécutable dans la section **Artifacts** de GitHub.

2. **`electron/main.cjs`** :
   - Point d'entrée de l'application de bureau Electron.
   - Lance automatiquement le serveur local en arrière-plan.
   - Ouvre l'application en **Plein Écran complet (`fullscreen: true`)** recouvrant totalement la barre des tâches Windows (horloge, date, bouton démarrer).
   - Prise en charge de la touche **F11** et du bouton d'interface pour basculer facilement entre le plein écran et le mode fenêtré.

3. **`electron/preload.cjs`** :
   - Script de sécurité et d'isolation de contexte.

4. **`package.json`** :
   - Contient la configuration `build` pour `electron-builder` et les scripts `electron:build`.

---

## 🚀 Comment obtenir votre fichier .EXE sur GitHub

### Méthode 1 : Automatique (dès que vous poussez le code)
1. Envoyez votre code sur votre dépôt GitHub (`git push origin main` ou via l'interface GitHub).
2. Rendez-vous sur votre dépôt GitHub et cliquez sur l'onglet **Actions** en haut.
3. Vous verrez le workflow nommé **« Build Windows Application (.EXE) »** s'exécuter automatiquement.
4. Une fois terminé (icône verte ✔️), cliquez sur la tâche terminée.
5. En bas de la page, dans la section **Artifacts**, téléchargez l'archive **`Saned-Clinic-Windows-EXE`**.
6. Vous y trouverez directement votre fichier **`.exe`** prêt à être installé ou lancé !

---

### Méthode 2 : Lancement Manuel en 1 clic
1. Sur votre dépôt GitHub, cliquez sur l'onglet **Actions**.
2. Dans la colonne de gauche, cliquez sur **« Build Windows Application (.EXE) »**.
3. Cliquez sur le bouton **« Run workflow »** à droite, puis validez.
4. Le build se lancera et produira l'exécutable dans les Artifacts.
