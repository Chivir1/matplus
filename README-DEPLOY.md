# MaT+ — GitHub and Vercel deployment

This archive is the **prepared static website**, with the manifest, install icons and offline service worker at its root. It contains 51 files, so it fits GitHub's browser-upload limit. The existing live site is not changed by downloading this archive.

The package is a ready-to-serve build, **not editable application source code**. Keep a backup of the existing source repository before replacing anything. It also includes the required third-party notices; do not leave them out.

## 1. Back up first

- In the existing MaT+ app, use **Backup, sharing & offline** to export a backup of any important work, if that option is available. Backups are not encrypted; store them safely.
- Back up the existing GitHub repository, for example with **Code → Download ZIP**, and keep it somewhere safe. The editable source is not included in this static deployment archive.
- If the repository contains unrelated projects or sensitive files, do not delete or publish them. Use a dedicated app directory or repository instead. Files in a static output directory may be publicly accessible.

## 2. Upload the extracted files to GitHub

1. Extract the ZIP on a computer. GitHub does **not** unpack a ZIP uploaded as a single file.
2. In the GitHub repository connected to your Vercel project, create a new branch from the current production branch. This avoids deploying an incomplete replacement while you prepare it. Branch pushes may still create Vercel preview deployments, depending on your settings.
3. On that branch, remove the obsolete MaT+ app files and directories from the app's deployment location, after making the backup. For a dedicated MaT+ repository this means the previous app/build contents, including old `src/`, `public/`, build configuration and stale `assets/` if present. Do not remove unrelated projects. GitHub's file or directory menu can delete individual files or folders. A branch can have multiple commits; do not merge it until the replacement is complete.
4. At the **repository root**, choose **Add file → Upload files**. Drag in the **contents** of the extracted ZIP, not the ZIP itself and not an extra enclosing folder. Preserve the `assets/`, `licenses/` and `third_party/` folders. A desktop browser is recommended for dragging folders.
5. Check that `index.html`, `manifest.webmanifest`, `service-worker.js`, `matplus-192.png`, `matplus-512.png`, `apple-touch-icon.png` and `vercel.json` are all beside the `assets/` folder at the root. Commit the upload to your new branch. When you are ready to update the live site, merge it into the branch Vercel uses for production.

If you intentionally put the app in a subdirectory rather than the repository root, set Vercel's **Root Directory** to that exact subdirectory, where `vercel.json` and `index.html` sit together.

## 3. Check the Vercel project

The included `vercel.json` tells Vercel to serve this prebuilt site as static files: Framework **Other**, no install/build command, and output directory `.`. It also specifies revalidation and content types for the install files. In Vercel, confirm:

- The project is connected to the intended repository and production branch.
- **Root Directory** is the location where you uploaded `vercel.json` (the repository root by default).
- If adjusting settings manually, use **Other**, an empty Build Command and Install Command, and `.` as the Output Directory. Do not run `npm run build` on this already-built package.

After the merge, wait for the deployment for the **new commit** to finish successfully. If no deployment appears, check the Git connection and production branch. Redeploying an old deployment can rebuild the old commit rather than the new files. Settings or a custom Vercel configuration may require additional adjustment.

## 4. Verify before installing

On the deployed domain, check these addresses. Each must be a real file, not a 404 page or a copy of the app's HTML:

- `/manifest.webmanifest` — shows JSON with `start_url`, `scope` and the two PNG icons.
- `/service-worker.js` — shows JavaScript, served as JavaScript.
- `/matplus-192.png`, `/matplus-512.png`, `/apple-touch-icon.png` — show the MaT+ images.

For the current site, for example, open `https://mat-plus.vercel.app/manifest.webmanifest` and `https://mat-plus.vercel.app/service-worker.js`. If any file is missing, check the uploaded folder structure, Vercel Root/Output Directory and the new deployment's commit.

Open the site online, open the top-left menu → **Backup, sharing & offline**, and wait for the message that offline app resources are cached. Only then try a reload with the device offline. Browser storage can be blocked, cleared or evicted; always keep a manual backup of important work.

## 5. Install on your devices

- **Android:** open the HTTPS site in Chrome. Use Chrome's menu → **Install app** or **Add to Home screen**, or the install button inside MaT+ if it appears.
- **iPhone/iPad:** open the site in Safari, tap **Share → Add to Home Screen**. Availability and exact wording vary by iOS version.
- **PC:** use the install icon in the address bar or the install option in a supported browser's menu.

If the option is missing, check the file URLs above, try a supported browser outside private browsing, and reopen the site online. Prompt availability is controlled by the browser. Back up your work before clearing site data, uninstalling an old app, or removing a home-screen shortcut: doing so may remove stored data. An installed iPhone app can have separate browser storage; transfer work using a manual backup.

## Test locally

From the extracted folder, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://localhost:8000/`. The file paths are relative, so serving the whole folder at a subpath is also possible. Opening `index.html` directly as a `file://` file does not provide an installable service worker. Local success does not prove the Vercel deployment or a physical device will work.

## Data, notices and limitations

MaT+ stores work locally when browser storage is available; there are no accounts or automatic cross-device sync. Backups are unencrypted, and graph links reveal their contents to anyone with the link. Calculations and graphs should be independently checked for important work. See `LAUNCH-CHECKLIST.md` for additional device, accessibility and security checks. Third-party notices are in `licenses/NPM-LICENSES.txt` and `third_party/urw-base35/`; review distribution obligations before sharing.
