# MaT+ deployment and verification checklist

This checklist describes a prepared build, not a guarantee of production readiness. The existing website is controlled by its owner; this package does not publish or update it by itself. Accounts and automatic cross-device synchronization are not included.

## Before replacing an existing deployment

- Export a manual backup of important MaT+ work. Backups are unencrypted. Back up the existing source repository separately: this archive contains a compiled static site, not editable source.
- Use a separate branch to prepare the complete replacement. Remove obsolete MaT+ deployment/source files from its deployment location after backing them up, but do not delete unrelated projects. Never put credentials in a public static output directory.
- Upload the entire extracted build with its folders intact. Confirm the root contains the manifest, worker, icons, `index.html` and `vercel.json`; the ZIP itself is not a website.
- Confirm Vercel's project root, Git repository and production branch. The included configuration is for **Other**, no build or install command, and output directory `.`. Verify the deployment corresponds to the new commit.

## After an authorized deployment

1. Check the actual HTTPS origin: `manifest.webmanifest`, `service-worker.js`, both PNG install icons and the Apple touch icon must return the intended contents rather than 404 or an HTML fallback. The manifest and worker should be served as manifest/JSON and JavaScript respectively.
2. Visit online until **Backup, sharing & offline** reports that resources are cached. Then test a reload offline, calculator, 2D graph, 3D graph, solver, fonts and saved work. Close old tabs to let a waiting service-worker update activate. An old client may need old hashed assets until it updates.
3. Test Android Chrome installation, iPhone Safari Share → Add to Home Screen, and a supported desktop browser on real devices. Test portrait and landscape, touch, keyboard and long dialogs. Install availability, WebGL, updates and storage behavior vary. An iPhone home-screen app may have separate storage; use manual backups to move work.
4. Back up before clearing site data or uninstalling an old app. Browser storage can be unavailable, cleared or evicted. Verify backup/restore and any update or rollback procedure before depending on the app.
5. Review correctness and limitations for the intended audience. Numerical results and graphs are approximations in some cases and should be independently checked for important decisions.
6. Arrange real-device accessibility and security/privacy review, including screen readers, keyboard, touch target sizes, zoom/reflow, contrast, imports, service-worker updates, CSP, dependency advisories, storage quotas and privacy notices. Automated checks are not a conformance or security audit.
7. Preserve and review distribution obligations in `licenses/NPM-LICENSES.txt` and `third_party/urw-base35/`, including the selected favicon font attribution/license. The build contains large JavaScript chunks; assess download time and performance on lower-end devices.

The browser checks used Chromium viewport and touch emulation; they are not tests on physical Android or iOS devices and do not verify Apple's Safari engine. The Vercel configuration has not been tested by deploying it to the owner's project. No GitHub push or publishing was performed for this package.
