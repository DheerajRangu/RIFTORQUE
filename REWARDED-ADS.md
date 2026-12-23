# Neon City · Optional rewarded ads

**The included APKs are test builds. Neither earns money.** Only Neon-City-Test-Ads.apk has the Android ads SDK. It installs separately from Neon-City.apk and has a separate local save. The website and single-file game use the offline reward rules and have no ad SDK. There are no automatic ad breaks, paid cars or cash withdrawals.

## Player experience

1. Choose **Pause → Stunts**. Hold gas and land a jump on Mirage Mile. The garage receives the credits immediately.
2. Open **Workshop** from Home or Pause. The reward button displays the extra credits available. World Tour wins also qualify for half the race payout rounded to the nearest credit, up to 300 CR. The largest unclaimed offer is retained.
3. Choose **Watch test ad** on the test build. Completing the rewarded ad adds the displayed amount once. Dismissal without earning, lack of inventory and load failures leave the original award and offer intact. Resume to cancel a pending load. Consent and privacy controls depend on the consent service response.
4. From a new save, a four-jump run with extra spins pays 470 CR before ads. The final 230 CR landing is eligible for one additional 230 CR. Balances and claims are local to the installation. Clearing storage removes them.

## Build and test

Use Node 24, the Android SDK with platform 36, JDK 21 and Gradle 8.14.3. Set ANDROID_HOME to the SDK path. From the neon-velocity directory run

```sh
npm ci
npm run bundle
gradle -p android/rewarded assembleDebug
```

The result is android/rewarded/build/outputs/apk/debug/NeonRewarded-debug.apk. The debug application ID ends in .testads and always uses Google's [demo app ID](https://developers.google.com/admob/android/quick-start) and [rewarded test ad unit](https://developers.google.com/admob/android/test-ads). Keep test traffic on demo IDs or registered test devices. Never click your own live ads.

The shared Game activity serves only packaged content. RewardedGame uses native Google Mobile Ads and the User Messaging Platform. The game requests an ad only after a player chooses the reward. It refreshes consent information on startup, handles required forms at the opt-in point, and checks whether it may request ads. Settings exposes privacy options when required. Review [consent setup](https://developers.google.com/admob/android/privacy) and the [rewarded callback contract](https://developers.google.com/admob/android/rewarded).

The Chrome tests in tools/test-mirage.cjs and tools/test-offline-reward.cjs simulate callbacks. The Android 16 emulator confirmed that a failed test ad preserved the 400 CR race award. Successful Android playback is still unverified. Before release, test a real device on first launch, after changing privacy settings, offline, on dismissal, after completion, after switching apps, and on reloading the garage. Confirm that returning from an ad leaves driving paused. Check the test ad label and the APK package before interacting. Check WebGL performance and heat on target devices. Credits are a local arcade economy. This implementation has no server-side verification or account recovery.

## Play candidate

Neon City is registered as an unpublished Android app in AdMob. The Pit Stop Credits unit awards one credit bonus. In game the player sees its exact CR value before deciding to watch. Each earned callback is associated with the pending offer and repeated callbacks are ignored. Local saves can be modified and do not support a real-money economy.

The signed release loads the two AdMob identifiers from the private publisher configuration. Follow [PLAY-RELEASE.md](PLAY-RELEASE.md) for build commands, signing, account setup, verification and review. Keep live IDs out of test builds.
