"""Repackage the unchanged Paddock native release with the updated web game."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from subprocess import run
base=Path('marketing/cinematic-release/storm-v1/build')
source=Path('Neon-City-Paddock-Play.aab')
target=base/'Neon-City-Storm-Play.aab'
vault=Path('../.neon-publisher')
asset='base/assets/index.html'
payload=(base/'NEON-VELOCITY.html').read_bytes()
with ZipFile(source) as old,ZipFile(target,'w',ZIP_DEFLATED) as new:
 assert asset in old.namelist()
 for item in old.infolist():
  if not item.filename.upper().startswith('META-INF/'):
   new.writestr(item,payload if item.filename==asset else old.read(item))
run(['jarsigner','-keystore',vault/'upload.p12','-storepass:file',vault/'upload.pass',target,'neonupload'],check=True)
run(['jarsigner','-verify',target],check=True)
with ZipFile(target) as new,ZipFile(source) as old, ZipFile(base/'Neon-City-Storm-No-Ads.apk') as apk:
 assert new.read(asset)==apk.read('assets/index.html')==payload
 for name in old.namelist():
  if name!=asset and not name.upper().startswith('META-INF/'): assert old.read(name)==new.read(name)
print('Native contents match, APK and AAB both contain the offline game')
