# MaT+ launch preparation — not yet published

This is a practical handoff, not a statement of production readiness. The requested scope is **offline-first and prepare-only**. Do not publish, connect a repository or set up a public service without separate authorization. Accounts and automatic cross-device synchronization are not included.

## Already prepared

- A reproducible `npm ci`, serial `npm test`, production build and self-contained preview build.
- Browser-local work, explicit unencrypted backup/restore, graph-only files and review-before-apply graph links. No account, backend or automatic synchronization.
- A production web manifest with the selected MaT+ icon and a service worker that precaches the generated shell, local fonts, assets and lazy 3D code. Worker caches are versioned and scoped to the app path; updates wait for old tabs to close.
- A hosted-build content-security-policy baseline, constrained mathematical expression parsing and bounded, schema-validated imports. The standalone preview intentionally omits the hosted CSP and service worker so it remains a self-contained embedded file.
- Keyboard pan/zoom/rotation controls, focus-managed dialogs, a skip link and reduced-motion styling; animation starts only on request.
- Automated math, graph, storage, import, PWA-build and standalone-build tests. Chromium checks covered desktop/mobile flows, network-blocked standalone use, a subpath PWA offline reload including the lazy 3D chunk, and a simulated waiting service-worker update.
- At packaging, `npm audit` reported no known advisories for the installed dependency tree. Advisory data changes; this is not an independent security audit or a guarantee of safety.

## Before any authorized launch

1. **Review correctness.** Have qualified reviewers test math domains, numerical stability, complex roots, graph discontinuities, implicit contours and rounding. Validate sample problems independently. The app is not suitable for safety-critical, financial, medical or engineering decisions without appropriate verification.
2. **Commission accessibility review.** Test screen readers, keyboard-only flows, touch targets, zoom/reflow, focus order, contrast, forced colors, reduced motion and error messaging on real devices. The improvements above are not a WCAG conformance claim.
3. **Commission security and privacy review.** Review dependencies, CSP, service-worker lifecycle, import bounds/rollback, localStorage quota behavior, potentially sensitive URLs, file handling and browser storage eviction. Repeat `npm audit` and review dependency licenses. Backups are unencrypted and graph links expose graph data to anyone who has them.
4. **Review distribution rights.** Preserve `third_party/urw-base35/NOTICE.md` and the AGPL-3.0 font-license/exception for the selected favicon outline. Review the license obligations of all dependencies and assets before redistribution; no legal clearance is implied here.
5. **Test actual target browsers.** Verify Chrome/Edge/Android installation, Safari/iOS Add to Home Screen where supported, desktop/mobile offline reloads, cache eviction, blocked storage, backups, updates and WebGL-disabled fallbacks. Browser installation and storage behavior differ; a saved home-screen app may use separate storage.
6. **Improve performance as needed.** The 3D renderer is lazy-loaded and graph animation is opt-in, but Vite still warns about large JavaScript chunks. Measure first-load time, offline cache size, low-end devices and 3D/implicit animation; optimize and retest rather than just suppressing the warning.
7. **Prepare operational material.** Decide support/contact details, versioning, a privacy notice, license notices, incident/rollback procedures, backup guidance and a clear limitations statement appropriate for the planned audience.

## Hosting requirements once explicitly authorized

1. Run `npm ci`, `npm test`, `npm audit`, `npm run build`, and inspect `dist/`. Serve the **entire contents** of `dist/` from a stable HTTPS origin or `localhost`; preserve relative paths. A subpath such as `/math/` must end in `/` and retain all generated files. The development server and the single HTML preview are not the installable production build.
2. Serve `manifest.webmanifest` with a web-manifest/JSON MIME type and `service-worker.js` as JavaScript. Revalidate `index.html`, the manifest and `service-worker.js` (`Cache-Control: no-cache` or equivalent); do not mark the worker immutable. Hashed `assets/` files can use long-lived immutable caching. Deploy atomically and retain old hashed assets long enough for old clients.
3. Configure appropriate HTTP response headers at the host, including `X-Content-Type-Options: nosniff`, a suitable `Referrer-Policy`, a restrictive `Permissions-Policy`, and an intentional `frame-ancestors` CSP header (for example, `'none'` if embedding is not required). Apply HSTS only after confirming the whole relevant domain supports HTTPS. The in-page CSP is a baseline, not a substitute for host-level security headers or review.
4. Verify the actual deployed scope and MIME types. Load online until caching completes, then disable networking and reload the calculator, graph, solver, fonts and 3D. Test an update with an old tab open; it should wait until old controlled tabs close. Check rollback and browser storage eviction. Do not assume localhost results guarantee behavior on a real host.
5. Verify graph links on the intended public address. The project data lives in the URL fragment, not a server-side database; anyone with the link can read it, and recipients must be able to access the same app address. Oversized graphs should be shared as project files instead.

No GitHub push, hosting setup, independent audit or public deployment was performed as part of this preparation.
