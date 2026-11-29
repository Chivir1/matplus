# MaT+ offline production build

The offline production archive contains the installable website build, not the single-file interactive preview. Nothing has been published.

## Try it locally

Extract the whole archive into a folder. In that folder, run:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://localhost:8000/` in a supported browser. Visit while online and keep the app open until **Backup, sharing & offline** reports that app resources are cached. You can then try reloading offline or use the browser's install option. Installation and offline support vary by browser and device; browser storage can be cleared or evicted.

## Data and limitations

Work is stored in the current browser when storage is available. Backups are unencrypted, and graph links reveal their contents to anyone with the link. There are no accounts or automatic cross-device sync. Different origins and devices have separate storage, so use manual backups when moving work. Calculations and graphs have limits and should be independently checked for important work.

## Hosting and notices

Public hosting requires separate authorization. For any authorized hosting, serve the entire build over HTTPS (or localhost for testing), preserve the relative paths, and read `LAUNCH-CHECKLIST.md` for caching, security, update and device-testing guidance. The app has not received independent accessibility or security audits.

`third_party/urw-base35/` contains the selected favicon's source-font attribution and license. `licenses/NPM-LICENSES.txt` contains the inventory, metadata and license notices for dependencies installed for this build. Review redistribution obligations before sharing the build.

## Uploading through GitHub

This archive contains 50 files. Extract it first, then upload the contents of the extracted folder to the repository root, preserving the `assets/`, `licenses/` and `third_party/` folders. Do not upload the ZIP itself as the website. Repository upload and site publication are separate steps.
