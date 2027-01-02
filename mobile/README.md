# Travvy phone app

One Android and iPhone app, built with [Capacitor](https://capacitorjs.com). It opens the Travvy site in the app's own layout: sign-in first, then a home screen with the next trip, a tab bar, no website footer. Everything the site does works in it, including the free 3D map (OpenFreeMap) and live guidance, and new site features arrive without reinstalling. It needs a connection.

| Part | Where |
|---|---|
| App home and tab bar | `frontend/src/components/app/` (shown when the browser says `TravvyApp`, or for the installed web app) |
| Opening and "can't be opened" screens | `prepare.mjs` writes them to `www/` |
| Android: back button, screen stays on while guiding, downloads | `android/app/src/main/java/com/travvy/app/MainActivity.java` |
| iPhone: swipe back | `ios/App/App/AppDelegate.swift` |
| Icons | `brand/make.py` draws them from `brand/travvy-logo.png` |

<img src="../docs/screenshots/phone-app.png" width="280" alt="The app home with the next trip">

## Try it for free

* **Android:** open the newest [release](https://github.com/EBHAVANI17/Travel-and-tourism-management-system/releases) on the phone, download `travvy.apk` and open it. Android asks to allow installs from that app. Each test build has a new key, so remove the old Travvy before installing a newer one.
* **iPhone:** open the site in Safari, tap Share, then *Add to Home Screen*. It opens full screen with the same layout. Apple allows no free way to hand out an iPhone app file.

To publish a new one, raise the number in `VERSION` and push. The *Phone app* workflow builds it, signs in on an emulator, and only then makes the release. Site changes need no new app.

## Build it yourself

Needs Node 22. Android also needs Java 21 and the Android SDK; iPhone needs a Mac with Xcode.

```bash
cd mobile
npm ci
TRAVVY_URL=https://your-site.example npm run sync   # leave TRAVVY_URL out for the test site
(cd android && ./gradlew assembleDebug)             # app/build/outputs/apk/debug/app-debug.apk
npx cap open ios                                    # then Run in Xcode
```

## Put it in the stores

1. Host the site on your own domain and build with `TRAVVY_URL` set to it. The app ID is `com.travvy.app`; change it before the first upload if you want your own, never after.
2. Google Play has a one-time developer fee, Apple a yearly one. Check the current prices with them.
3. Android: create a keystore and keep it safe, outside this repository. Set `ANDROID_KEYSTORE`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `VERSION_CODE` (higher every time) and `VERSION_NAME`, then run `./gradlew bundleRelease`.
4. iPhone: choose your team in Xcode, then Product, Archive.
5. Apple can turn down apps that are mostly a website. Notifications and offline trips would strengthen the case.
6. Try real Razorpay payments in the app before launch. Bank pages and UPI apps open outside it, and only the demo checkout has been used here.
