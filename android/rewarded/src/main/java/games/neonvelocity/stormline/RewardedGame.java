package games.neonvelocity.stormline;

import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

// Only the packaged game receives the bridge. Ad content uses the SDK's own view.
public final class RewardedGame extends Game {
    private WebView game;
    private ConsentInformation consent;
    private boolean updated, initialized, refreshing, presenting;
    private int pending;

    @Override protected void configure(WebView view) {
        game = view;
        consent = UserMessagingPlatform.getConsentInformation(this);
        view.addJavascriptInterface(new Bridge(), "NeonRewards");
        // Refresh on every launch. Only display forms in the paused pit stop.
        refresh();
    }

    private boolean alive() { return hasGameView() && !isDestroyed() && !isFinishing(); }

    private final class Bridge {
        @JavascriptInterface public boolean testing() { return BuildConfig.DEBUG; }
        @JavascriptInterface public boolean privacyRequired() {
            return consent.getPrivacyOptionsRequirementStatus() ==
                ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
        }
        @JavascriptInterface public void privacy() {
            runOnUiThread(() -> {
                if (alive() && pending == 0 && privacyRequired()) {
                    UserMessagingPlatform.showPrivacyOptionsForm(RewardedGame.this, error -> {
                        if (alive()) game.evaluateJavascript("window.neonPrivacy?.(" + (error == null) + ")", null);
                    });
                }
            });
        }
        @JavascriptInterface public void cancel(int id) {
            runOnUiThread(() -> {
                if (!presenting && pending == id) finishRequest(id, "closed");
            });
        }
        @JavascriptInterface public void watch(int id) {
            runOnUiThread(() -> {
                if (!alive() || id <= 0 || pending != 0) return;
                pending = id;
                if (updated) ask(id);
                else if (!refreshing) refresh();
            });
        }
    }

    private void refresh() {
        refreshing = true;
        consent.requestConsentInfoUpdate(this, new ConsentRequestParameters.Builder().build(), () -> {
            refreshing = false;
            updated = true;
            if (pending != 0) ask(pending);
        }, error -> { refreshing = false; if (pending != 0) finishRequest(pending, "unavailable"); });
    }

    private void ask(int id) {
        if (!alive() || pending != id) return;
        UserMessagingPlatform.loadAndShowConsentFormIfRequired(this, error -> {
            if (!alive() || pending != id) return;
            if (error != null || !consent.canRequestAds()) {
                finishRequest(id, "unavailable");
                return;
            }
            if (initialized) load(id);
            else new Thread(() -> MobileAds.initialize(getApplicationContext(), status ->
                runOnUiThread(() -> { initialized = true; load(id); }))).start();
        });
    }

    private void load(int id) {
        if (!alive() || pending != id || !consent.canRequestAds() || !hasWindowFocus()) {
            finishRequest(id, "unavailable");
            return;
        }
        RewardedAd.load(this, BuildConfig.REWARD_UNIT, new AdRequest.Builder().build(),
            new RewardedAdLoadCallback() {
                @Override public void onAdFailedToLoad(LoadAdError error) {
                    finishRequest(id, "unavailable");
                }
                @Override public void onAdLoaded(RewardedAd ad) {
                    if (!alive() || pending != id || !hasWindowFocus() || !consent.canRequestAds()) {
                        finishRequest(id, "unavailable");
                        return;
                    }
                    ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override public void onAdDismissedFullScreenContent() { finishRequest(id, "closed"); }
                        @Override public void onAdFailedToShowFullScreenContent(AdError error) {
                            finishRequest(id, "unavailable");
                        }
                    });
                    presenting = true;
                    ad.show(RewardedGame.this, reward -> {
                        if (alive() && pending == id) send(id, "earned");
                    });
                }
            });
    }
    private void send(int id, String result) {
        game.evaluateJavascript("window.neonReward?.(" + id + ",'" + result + "')", null);
    }
    private void finishRequest(int id, String result) {
        if (!alive() || pending != id) return;
        presenting = false;
        pending = 0;
        send(id, result);
    }
}
