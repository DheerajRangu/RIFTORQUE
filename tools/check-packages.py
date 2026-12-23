"""Check local game payloads and ad configuration without printing publisher IDs."""
from pathlib import Path
from zipfile import ZipFile
import hashlib
import subprocess
import os
import sys
offline_only = "--offline" in sys.argv

home = Path(os.environ.get('ANDROID_HOME', '/opt/homebrew/share/android-commandlinetools'))
sdk = home / 'build-tools' / '36.0.0'
config = {} if offline_only else dict(line.split('=', 1) for line in Path('../.neon-publisher/ads.properties').read_text().splitlines() if '=' in line)
live = [] if offline_only else [config[name].strip().encode() for name in ('NEON_ADMOB_APP', 'NEON_REWARDED_UNIT')]
demo = [b'ca-app-pub-3940256099942544~3347511713', b'ca-app-pub-3940256099942544/5224354917']
game = Path('NEON-VELOCITY.html').read_bytes()
assert b'ca-app-pub-' not in game
for edition, filename in [('offline','Neon-City-Paddock-No-Ads.apk'),('demo','Neon-City-Test-Ads.apk'),('play','Neon-City-Paddock-Play.aab')]:
    if offline_only and edition != "offline": continue
    if "--candidate" in sys.argv and edition=="demo": continue
    play = edition == 'play'
    if play:
        result = subprocess.check_output(['jarsigner','-verify',filename], text=True)
        assert 'jar verified' in result and 'unsigned entries' not in result, result
    else:
        subprocess.check_call([sdk/'apksigner','verify',filename])
        meta = subprocess.check_output([sdk/'aapt','dump','badging',filename],text=True)
        assert "targetSdkVersion:'36'" in meta and "versionCode='64'" in meta
        assert ('.testads' in meta) == (edition == 'demo')
        assert ('android.permission.INTERNET' in meta) == (edition == 'demo')
    with ZipFile(filename) as z:
        assert z.testzip() is None
        names = z.namelist()
        assert not any(n.endswith(('.p12','.pass','.jks')) or Path(n).name == 'ads.properties' for n in names)
        assert z.read(('base/' if play else '') + 'assets/index.html') == game
        manifest = z.read('base/manifest/AndroidManifest.xml' if play else 'AndroidManifest.xml')
        code = b''.join(z.read(n) for n in names if n.endswith('.dex'))
        for ids, expected in [(live,play),(demo,edition=='demo')]:
            if not ids: continue
            app,unit = ids
            assert (app in manifest or app.decode().encode('utf-16-le') in manifest) == expected, edition+' app ID'
            assert (unit in code) == expected, edition+' reward unit'
        if edition == 'offline':
            assert b'com/google/android/gms/ads' not in code
        if play:
            assert b'games.neonvelocity.stormline' in manifest and b'.testads' not in manifest
    print(edition, 'signature, ad IDs and embedded game OK',hashlib.sha256(Path(filename).read_bytes()).hexdigest())
