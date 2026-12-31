# Guide de génération automatique de l'application Android (.APK) via GitHub

Ce projet est configuré avec **GitHub Actions** et **Capacitor Android** pour générer automatiquement l'application mobile Android (.apk) dès que vous poussez le code sur GitHub.

---

## 📁 Fichiers et configuration ajoutés pour la génération APK

1. **`.github/workflows/build-apk.yml`** :
   - Le workflow GitHub Actions qui s'exécute automatiquement sur une machine virtuelle Ubuntu (`ubuntu-latest`).
   - Configure Java 17, Node.js 22 et le SDK Android.
   - Compile le projet web avec Vite et synchronise les ressources avec Capacitor.
   - Lance la compilation native Gradle pour produire le fichier **`app-debug.apk`**.
   - Met à disposition le fichier `.apk` directement dans la section **Artifacts** et dans les **Releases** de votre dépôt GitHub.

2. **`capacitor.config.json`** :
   - Configuration du package Android (`com.saned.clinic`), du nom de l'application (« Saned Clinic ») et des autorisations réseau.

3. **`android/`** :
   - Dossier complet du projet natif Android avec Gradle, `AndroidManifest.xml`, icônes et configuration AndroidX.

4. **`package.json`** :
   - Contient les scripts `cap:sync` et `cap:build` ainsi que les dépendances `@capacitor/core`, `@capacitor/cli` et `@capacitor/android`.

---

## 🚀 Comment obtenir votre fichier .APK sur GitHub

### Méthode 1 : Automatique (dès que vous poussez votre code)
1. Poussez votre code sur votre dépôt GitHub (`git push origin main` ou en important le projet).
2. Ouvrez votre dépôt sur GitHub et cliquez sur l'onglet **Actions** en haut.
3. Vous verrez le workflow nommé **« Build Android Application (.APK) »** se lancer automatiquement.
4. Dès qu'il se termine (icône verte ✔️), cliquez sur la tâche.
5. Dans la section **Artifacts** en bas de la page, cliquez sur **`Saned-Clinic-Android-APK`** pour télécharger votre fichier **`.apk`**.
6. Transférez le fichier `.apk` sur votre téléphone ou tablette Android pour l'installer directement !

---

### Méthode 2 : Lancement Manuel en 1 clic
1. Sur votre dépôt GitHub, cliquez sur l'onglet **Actions**.
2. Dans la colonne de gauche, cliquez sur **« Build Android Application (.APK) »**.
3. Cliquez sur le bouton **« Run workflow »** à droite, puis validez.
4. Le workflow va compiler l'application et générer le fichier `.apk` téléchargeable.
