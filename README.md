# PRISM for Android

This is the full Android project. GitHub can build it into an APK for free, so you don't need to install anything.

## Build the APK with GitHub

1. Sign in at github.com and create a new **private** repository called `prism-android`.
2. Choose **uploading an existing file**.
3. Unzip this project. Drag everything inside the `prism-android` folder onto the page, including the `.github` folder. If your computer hides that folder, turn on hidden files first.
4. Click **Commit changes**.
5. Open the **Actions** tab and wait for **Build PRISM APK** to get a green tick. This takes about 5 minutes.
6. Open **Releases** on the repository page and download `PRISM.apk` on your phone while signed in to GitHub.
7. Open the file. Android will ask you to allow installs from your browser or Files app.

Every later upload builds a new APK. It installs over the old one and keeps your data.

## Build with Android Studio instead

Open this folder in Android Studio, wait for it to sync, then choose **Build > Generate App Bundles or APKs > Generate APKs**. The APK appears in `app/build/outputs/apk/`.

## Change the app

The app's code is in `src/`: one HTML template, one stylesheet, and the scripts in `src/js`, numbered in the order they load. They share one page, so a name defined in one file is visible in the others.

1. Edit the files in `src/`.
2. Run `node build.js`. It joins them into `app/src/main/assets/index.html` for the Android app and `prism.html` for a browser. Don't edit those two files directly, because the next build replaces them.
3. Run `npm test` (see `tests/README.md`).
4. Push to GitHub, or build in Android Studio. The GitHub build runs steps 2 and 3 for you.

Raise `versionCode` in `app/build.gradle` and `APP_VERSION` in `src/js/services/helpers.js` for each release.

## Signing key

Every APK must be signed with the same key, or Android refuses to install it over the last one, and uninstalling wipes the app's saved data. The key is not in the repository. The GitHub build restores it from four repository secrets (Settings > Secrets and variables > Actions):

| Secret | Value |
|---|---|
| `PRISM_KEYSTORE_BASE64` | The key file, base64-encoded: `base64 -w0 prism-personal.jks` (on a Mac, `base64 -i prism-personal.jks`) |
| `PRISM_STORE_PASSWORD` | The keystore password |
| `PRISM_KEY_ALIAS` | The key alias (`prism`) |
| `PRISM_KEY_PASSWORD` | The key password |

To build on your own computer, put the key at `app/prism-personal.jks` and the three passwords in a `keystore.properties` file in the project folder (`PRISM_STORE_PASSWORD=...` and so on). Git ignores both.

The build downloads the graph and PDF libraries into the app, so they work offline. Diagram scanning from screenshots still needs a connection the first time.

API keys are stored with the Android Keystore in the app, not in web storage.

## How AI requests are sent

In a browser, PRISM calls each provider directly: Gemini through its native streaming API with an `x-goog-api-key` header, Anthropic with its browser-access header, and OpenAI-compatible providers with a Bearer key.

In the app, every AI request goes through Android instead (`aiRequest` and `aiAbort` in `MainActivity.java`), so browser rules such as CORS never apply. The page gets the status and content type first, then the reply text as it arrives, then a done or error event. Plain http is allowed, so Ollama or LM Studio on your home network works. On the phone, use your computer's network address, not localhost.

The app needs Android 8.0 or newer.
