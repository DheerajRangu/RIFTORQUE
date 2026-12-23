# Paddock 1.42.0 · Release candidate

R-REX Solutions is the proposed public developer name. No upload or publication has taken place. Use version code 64 for this candidate, package games.neonvelocity.stormline, target SDK 36. Keep private signing files outside the project.

- Neon-City-Paddock-No-Ads.apk is the locally signed offline test build.
- Neon-City-Paddock-Play.aab is the signed Play candidate with the existing optional rewarded ads. It contains the same game HTML as the test APK. The ad-free and Play editions use different signing certificates. Use a separate device or profile for installation tests to protect saves.
- Gradle was blocked by the local lock service. This bundle reuses the cached release base module from 1.9.0. The native activity sources predate the module. The new offline game and versioned manifest were packaged with bundletool 1.18.3, signed with the existing upload certificate and validated. This was not a fresh native Gradle build. No current test-ad APK was built.
- Reproduce a fresh build with JDK 21, Android SDK 36, Gradle 8.14.3 and the original private publisher directory. Run npm ci, npm run bundle, bash android/build.sh and gradle -p android/rewarded assembleDebug bundleRelease. Copy Neon-City.apk and the Gradle release output to the names above. Copy the debug APK to Neon-City-Test-Ads.apk. Run python3 tools/check-packages.py to include all three or add --candidate to check only the two candidate packages.

## Open checks

The menu navigation test uses a simulated DOM. Browser launch and real WebView performance are unverified. Check all tabs in landscape, a cold start, switching cars, resuming after backgrounding, returning from the garage and driving during a long pursuit on the target phone. Test ad completion, dismissal and offline recovery with test ads. Do not interact with live ads during development.

Confirm the public support email, retention details, effective date and published privacy URL. The draft in play-kit is incomplete. Review all Play Console declarations, content ratings and testing requirements against the final build, including advertising and user consent. The existing listing screenshots show older game builds and need review before submission.

Earlier release records follow.

# Horizon 1.41.0 · Offline test

Version code 63. Ad-free test APK, 11,457,069 bytes. Verified the signing certificate and embedded HTML. All 34 Node test scripts passed. Physical Android performance and memory have not been measured for this release.

Earlier releases follow.

# Impact 1.40.0 · Offline test

Version code 62. Signed ad-free test APK, 11,452,973 bytes. The embedded HTML matches the browser game. Both Medium runs completed all three rescues, retried and verified the saved score after reload. Ultra was checked through the first boss shot. All 33 Node test scripts passed.

Desktop Chrome with an 854 × 393 mobile viewport. Five-second game render samples and JS heap snapshots. Physical Android performance and device memory remain unmeasured.

| Loadout and graphics | Wave | FPS | JS heap MiB |
| --- | --- | --- | --- |
| Valkyrie Medium | 1 | 28.6 | 118 |
| Valkyrie Medium | 2 | 30.0 | 130 |
| Valkyrie Medium | 3 | 30.0 | 154 |
| Warden Medium | 1 | 28.5 | 116 |
| Warden Medium | 2 | 30.0 | 142 |
| Warden Medium | 3 | 30.0 | 147 |
| Valkyrie Ultra | 1 | 57.4 | 124 |

Earlier build notes follow.

# Nightfall 1.39.0 · Offline test

Version code 61. Signed ad-free APK, 11,448,877 bytes. The offline HTML matches the APK payload. Both Medium touch runs rescued all six survivors and verified the saved score after reload. Ultra was checked through the first boss shot only.

Desktop Chrome with an 854 × 393 mobile viewport. Five-second game render samples and JS heap snapshots. Medium targets 30 FPS and Ultra targets 60 FPS. Device memory and physical Android performance remain unmeasured.

| Loadout and graphics | Wave | FPS | JS heap MiB |
| --- | --- | --- | --- |
| Valkyrie Medium | 1 | 23.8 | 110 |
| Valkyrie Medium | 2 | 30.0 | 129 |
| Valkyrie Medium | 3 | 30.0 | 134 |
| Warden Medium | 1 | 28.6 | 130 |
| Warden Medium | 2 | 30.0 | 131 |
| Warden Medium | 3 | 30.0 | 135 |
| Valkyrie Ultra | 1 | 55.6 | 117 |

Earlier build notes follow.

# Neon City · Afterdark 1.38.0

Open **Pause → Zombie Apocalypse**. Warden carries twin ammunition drums and Valkyrie carries arc capacitors. The rescue crew now wears radios and headlamps. Each wave has a different mutant silhouette. Vehicle strikes and weapon blasts send infected sliding away from the impact. Downed enemies cannot deal damage or score twice.

Version code 60 is an offline, ad-free, locally signed test build. The APK is 11,448,877 bytes. Both touch runs rescued six survivors, retried and retained their scores after reload. Samples taken during active waves in desktop Chrome with an 854 × 393 mobile viewport. These are five-second render samples and JS heap snapshots. Device memory, thermal behaviour and Android frame rates remain unmeasured.

| Loadout | Wave | FPS | JS heap MiB |
| --- | --- | --- | --- |
| Valkyrie | 1 | 29.4 | 107 |
| Valkyrie | 2 | 30.0 | 131 |
| Valkyrie | 3 | 30.0 | 139 |
| Warden | 1 | 29.2 | 109 |
| Warden | 2 | 30.0 | 142 |
| Warden | 3 | 30.0 | 151 |

The following notes and measurements describe earlier releases.

# Zombie Apocalypse 1.37.0 · Offline test

Version code 59 is a locally signed ad-free test APK. Earlier builds and measurements below are historical.

# Monster Truck Mayhem 1.36.0 · Offline test

Version code 58 is a locally signed ad-free test APK. Earlier builds and measurements below are historical.

# The Unstoppable Train 1.35.0 · Offline test

Version code 57 is a locally signed ad-free test APK. Earlier builds and measurements below are historical.

# Midnight Blackout 1.34.0 · Offline test

Version code 56 is a locally signed ad-free test APK. Earlier builds and measurements below are historical.

# Volcano Apocalypse 1.33.0 · Offline test

Version code 55 is a locally signed ad-free test APK. The store artifacts and device measurements below are historical.

# Skybreak 1.14.0 · Offline test

Version code 36 is a locally signed ad-free APK. Store builds and device measurements below are historical.

# Chaos Mode 1.13.0 · Offline test

Version code 35 is a locally signed ad-free APK. Earlier store packages and device measurements do not represent this release.

# Legendary Cars 1.12.0 · Ad-free test

Version code 34 is an offline test build. Previous store builds and performance measurements below apply to earlier versions.

# Disaster Run 1.11.0 · Ad-free test

Only the offline game and test APK were rebuilt at version code 33. The Play artifacts and device measurements below are historical.

# Adrenaline 1.10.0 · Offline test

Code 32 is an ad-free APK and browser update. The store packages, screenshots and measurements below describe the previous build. No new Play upload or ad configuration was made.

# Neon City · Worlds 1.9.0

This is a signed Android release candidate. No store listing, upload or public release was made. The app and the Pit Stop Credits rewarded unit have been created in AdMob. No live ads were requested during testing.

## Which file to use

| File | Use |
| --- | --- |
| Neon-City-Worlds-No-Ads.apk | Play offline. Locally signed with the previous Android test key. |
| Neon-City-Test-Ads.apk | Try Google's sample ads on a separate save. |
| Neon-City-Play.aab | Signed upload for the new Play app, configured for the publisher's live IDs. Keep private until ready to submit. |
| NEON-VELOCITY.html | Offline browser version. |
| play-kit | Draft listing, eight game captures, icon, feature art, privacy draft and app-ads.txt. |

The Play build retains the original application ID `games.neonvelocity.stormline`, version code 31, min SDK 26 and target SDK 36. Confirm the package before the first upload. The test ads build adds `.testads`. The offline APK shares the Play package name but uses a different certificate. Use a separate emulator or device for Play testing to avoid uninstalling an existing save. All progress is local.

## Graphics and device checks

The 1.9.0 ad-free build is 10.83 MiB. On the Android 14 emulator, five-second Medium samples gave 28.7 FPS during a drive and 28.6 FPS during a five-star pursuit. App and renderer memory snapshots together were 359 and 403 MiB PSS. See [verification notes](City-Update/TEST-REPORT.md) in the project for method, limitations and captures. Hardware performance, long sessions and the current rewarded flow still need verification. Older Play listing captures remain drafts.

## District venues

Version 1.8.0 integrated 14 themed neighborhoods, a guided drive, 31 GPS targets and persistent stamps into Neon City. The full World Tour remains available. The ad-free build ran on a temporary Android 14 emulator. Touch controls opened the combined map, selected Halo Station, started the guided drive and earned the first stamp and 75 CR. The GPS advanced to Candy Circuit. See `City-Update/worlds.html` in the source archive for screenshots.

Version 1.7.0 added eight first-person visits inside Neon City. A read-only Android 14 emulator ran the ad-free APK. Checks covered the map, walking through automatic doors at Akari Ramen, receiving the 50 CR reward and accelerating back on the road. Mobile Chrome emulation covered all eight counter interactions and saving. No physical Vivo measurements or live ad requests were made.

## Worlds expansion

Version 1.9.0 ships 15 destinations, 15 Free Drive challenges and 30 tour races. Five starting destinations are free. The original Aftershock save can be used with the offline upgrade. The browser tests use mobile touch emulation and scripted physics. Test on Android hardware before submission, especially rapid map changes, sky effects, wing retraction, heavy traffic and sustained driving.

Vault Run brings two delivery routes to each of the 14 destinations outside Neon City. Test both exits, targeting an airborne courier and the Ember train, retry after a wreck, record persistence, and the first air win paint unlock. Vault Run payouts require no ad.

Ember Basin Free Drive follows one 3.49 km loop through Sandstorm, Canyon Valley and Rockfall Pass. Tap the minimap to hide the route or check landmark visits. Canyon escape and Vault Run keep their separate event starts. Verify crash recovery, manoeuvring around a blocked bend, train clearance, repeated map changes and sustained frame pacing on physical Android hardware.

## Validation history

The Android 16 emulator and ad request results below are from 1.0.0. The 1.9.0 APKs and bundle were rebuilt and checked locally. The rewarded edition and physical device performance still need testing.

| Check | Outcome |
| --- | --- |
| Android packaging | Both APK signatures and the AAB signature verified. Each package contains the same offline HTML. The demo and release identifiers match their intended editions. The offline APK has no INTERNET permission. |
| Browser gameplay | Separate scripted physics tests cleared the two city races and the 28 circuit races, reaching World legend. The 1.2 bundled game loaded all 15 maps by touch and retained an isolated older save and new purchases after reload. Ring tests exercised 36 pickups and repeat claims at scripted positions. All 12 pad effects were checked. |
| Vault Run | Scripted mobile Chrome drives completed both exits on all 14 maps and reached five stars on every air route. A Torii Vale run hijacked the hunter and used both shots. The offline HTML was checked through the cargo pickup and takeoff. Node tests cover duplicate payouts, old saves, drone targeting, guarding, timeouts and wrecks. |
| Free Drive | Scripted positions checked all 15 discoveries, first-clear credits, repeat visits, race isolation and save reloads. A separate steering run exercised the spring launch and laser split. |
| Ember Basin | A scripted drive in Chrome with mobile touch emulation completed all 548 route samples, crossed both bridges and registered all three landmarks. Toggling the guide preserved the paused drive. Switching to Canyon escape cleared the guide and triggered five stars on acceleration. |
| Offline reward accounting | A separate test ran the final HTML in an isolated mobile Chrome profile. It banked 400 CR for First Light, retained the balance on a simulated unavailable ad and credited one 200 CR reward despite a duplicate callback. After reload it unlocked Ember Basin once and left 150 CR. |
| Android 16 emulator | Both APKs launched. The offline edition opened World Tour with touch. The demo build completed First Light with scripted input and offered 200 CR on top of 400 CR. Android System UI became unresponsive during testing and recovered. This run does not establish phone performance. |
| Ad delivery | Google Mobile Ads logged a test device request. The emulator also logged certificate validation errors and the ad failed to load. The game displayed the unavailable message and retained the 400 CR base award. Successful native reward playback, consent flows in other regions and sustained performance on the vivo T4x 5G still need device testing. |

### Repeat the reward check on Android

Use Neon-City-Test-Ads.apk on a device with internet access. On a fresh save, tap World Tour and First Light. Hold gas down the straight and hit the centre of all five gates. Close the results and tap Pause. Expect 400 CR in the garage and an optional 200 CR test offer. If the offer does not say **Watch test ad**, stop and confirm the installed package. Check that a skipped ad leaves the base balance intact. After completing one test ad, expect 600 CR and no second claim after restarting the app.

For the offline simulation use `node tools/test-offline-reward.cjs` from neon-velocity with Chrome and Playwright installed. This test uses a mock Android bridge and cannot confirm ad delivery.

## Before the first upload

1. Back up the private sibling folder `../.neon-publisher` to encrypted storage. It contains the new upload key, its password file and the publisher configuration. Never put these files into a repository or a shared download. Keep the original local test key separately if maintaining offline updates. Review [Play App Signing](https://developer.android.com/studio/publish/app-signing) and use Google-managed app signing for the new listing.
2. Confirm the developer identity, support email and developer website. Complete the draft privacy policy with accurate publisher and retention details, publish it on an accessible site and supply the URL in Play Console. Align the in-game notice in index.html with the final policy, including the contact and policy URL. The current pause menu explains local saves and ad data. [Google Play user data guidance](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en)
3. Review the audience, rating, ads declaration, advertising identifier and Data safety forms. Describe the collisions with pedestrians, police pursuits and demolition accurately. This build includes optional ads. Check the actual dependencies, Mobile Ads 25.4.0 and UMP 4.0.0, against [Google's SDK data disclosure](https://developers.google.com/admob/android/privacy/play-data-disclosure). Include IP-derived location, interactions, diagnostics and identifiers where applicable. Check developer-site practices separately.
4. Configure relevant consent messages in AdMob Privacy & messaging. Check privacy controls, consent changes, unavailable inventory and reward handling with the demo APK. [Android consent guidance](https://developers.google.com/admob/android/privacy) and [rewarded ads testing](https://developers.google.com/admob/android/rewarded)
5. Check the app-ads.txt entry against AdMob. Merge it into the existing file at the developer site's root or upload it as a new file. Use the same developer website in Play. Verify the app when prompted. [Google's verification process](https://support.google.com/admob/answer/14538460?hl=en)
6. Test performance on the vivo T4x 5G, cold launches, a long pursuit, repeated map changes, interrupted saves, network loss and returning from an ad. Check screenshots and asset rights before submission. Use test devices for any testing of a release install. Never interact with your own live ads.
7. Start with internal testing, review Play pre-launch reports and complete any additional testing Play Console requests. [New personal developer account requirements](https://support.google.com/googleplay/android-developer/answer/14151465) Once published, link the listing to the existing Neon City entry in AdMob and check verification and [app readiness review](https://support.google.com/admob/answer/10564477?hl=en). Revenue depends on approval, valid ad delivery and user participation.

## Rebuild

Use Node 24, JDK 21, Android SDK platform 36, build tools 36.0.0 and Gradle 8.14.3. Set ANDROID_HOME. Run these commands inside neon-velocity.

```sh
npm ci
npm run bundle
bash android/build.sh
cp Neon-City.apk Neon-City-Worlds-No-Ads.apk
gradle -p android/rewarded assembleDebug
cp android/rewarded/build/outputs/apk/debug/NeonRewarded-debug.apk Neon-City-Test-Ads.apk
gradle -p android/rewarded bundleRelease
cp android/rewarded/build/outputs/bundle/release/NeonRewarded-release.aab Neon-City-Play.aab
python3 tools/check-packages.py
```

The last three commands require the private publisher files. Release builds expect `upload.p12` with alias `neonupload`, `upload.pass` and `ads.properties` with NEON_ADMOB_APP and NEON_REWARDED_UNIT in the private folder. Keep the Play version code increasing after the first upload. The check script is pinned to this candidate's version. It verifies the signatures, ad identifiers, embedded game and network permission split. The signed AAB necessarily contains the live ad IDs, which are public identifiers. The source archive omits the private publisher files and the binaries.
