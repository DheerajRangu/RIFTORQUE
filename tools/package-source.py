"""Build the shareable archive from an allowlist, without local keys or binaries."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

project = Path(__file__).resolve().parents[1]
paths = '''
.gitignore src tools android/res android/Game.java android/AndroidManifest.xml android/build.sh
android/rewarded/build.gradle android/rewarded/settings.gradle android/rewarded/gradle.properties
android/rewarded/src package.json package-lock.json tsconfig.json vite.config.ts index.html
City-Update Ember-Basin-Loop.jpg Ember-Canyon-Valley.jpg Ember-Sandstorm.jpg Ember-Rockfall-Pass.jpg
Vault-Run-Road.jpg Vault-Run-Flight.jpg Ember-Basin-Highway.jpg Ember-Basin-Chase.jpg bundle.mjs README.md REWARDED-ADS.md PLAY-RELEASE.md NEON-VELOCITY.html WORLD-GUIDE.html
'''.split()
import sys
outputs = [('NEON-CITY-WORLDS.zip',paths), ('NEON-CITY-WORLDS-PLAY-KIT.zip',['play-kit','PLAY-RELEASE.md'])]
if '--adrenaline' in sys.argv:
    outputs = [('NEON-CITY-ADRENALINE.zip', paths)]
if '--disaster' in sys.argv:
    outputs = [('NEON-CITY-DISASTER.zip', paths)]
if '--legends' in sys.argv:
    outputs = [('NEON-CITY-LEGENDS.zip', paths)]
if '--chaos' in sys.argv:
    outputs = [('NEON-CITY-CHAOS.zip', paths+['Chaos-Apocalypse.jpg'])]
if '--skybreak' in sys.argv:
    outputs = [('NEON-CITY-SKYBREAK.zip', paths+['Skybreak-Roll.jpg'])]
if '--empire' in sys.argv:
    outputs = [('NEON-CITY-EMPIRE.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg'])]
if '--slipstream' in sys.argv:
    outputs = [('NEON-CITY-SLIPSTREAM.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg'])]
if '--wanted' in sys.argv:
    outputs = [('NEON-CITY-MOST-WANTED.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg'])]
if '--overtime' in sys.argv:
    outputs = [('NEON-CITY-OVERTIME.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg'])]
if '--heists' in sys.argv:
    outputs = [('NEON-CITY-HEISTS.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg'])]
if '--paradise' in sys.argv:
    outputs = [('NEON-CITY-PARADISE.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--evacuation' in sys.argv:
    outputs = [('NEON-CITY-EVACUATION.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--boss' in sys.argv:
    outputs = [('NEON-CITY-BOSS-PURSUITS.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--combat' in sys.argv:
    outputs = [('NEON-CITY-COMBAT.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--arsenal' in sys.argv:
    outputs = [('NEON-CITY-ARSENAL.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--takeover' in sys.argv:
    outputs = [('NEON-CITY-TAKEOVER.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--syndicate' in sys.argv:
    outputs = [('NEON-CITY-SYNDICATE.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Drivers.jpg','Businesses.jpg','Headquarters.jpg','Street-War.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--apocalypse' in sys.argv:
    outputs = [('NEON-CITY-APOCALYPSE.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Escort.jpg','Drone.jpg','Crossing.jpg','Rear-View.jpg','Span.jpg','Drivers.jpg','Businesses.jpg','Headquarters.jpg','Street-War.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--graphics' in sys.argv:
    outputs = [('NEON-CITY-GRAPHICS.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Cockpit-Before.jpg','Cockpit-After.jpg','Chase-Before.jpg','Chase-After.jpg','Escort.jpg','Drone.jpg','Crossing.jpg','Rear-View.jpg','Span.jpg','Drivers.jpg','Businesses.jpg','Headquarters.jpg','Street-War.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--cascade' in sys.argv:
    outputs = [('NEON-CITY-CASCADE.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Cascade.jpg','CascadeDeck.jpg','Cockpit-Before.jpg','Cockpit-After.jpg','Chase-Before.jpg','Chase-After.jpg','Escort.jpg','Drone.jpg','Crossing.jpg','Rear-View.jpg','Span.jpg','Drivers.jpg','Businesses.jpg','Headquarters.jpg','Street-War.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--skyjack' in sys.argv:
    outputs = [('NEON-CITY-SKYJACK.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Skyjack.jpg','Skyjack-Gate.jpg','Cascade.jpg','CascadeDeck.jpg','Cockpit-Before.jpg','Cockpit-After.jpg','Chase-Before.jpg','Chase-After.jpg','Escort.jpg','Drone.jpg','Crossing.jpg','Rear-View.jpg','Span.jpg','Drivers.jpg','Businesses.jpg','Headquarters.jpg','Street-War.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--titan' in sys.argv:
    outputs = [('NEON-CITY-TITAN.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Titan0.jpg','Titan3.jpg','Titan6.jpg','Skyjack.jpg','Skyjack-Gate.jpg','Cascade.jpg','CascadeDeck.jpg','Cockpit-Before.jpg','Cockpit-After.jpg','Chase-Before.jpg','Chase-After.jpg','Escort.jpg','Drone.jpg','Crossing.jpg','Rear-View.jpg','Span.jpg','Drivers.jpg','Businesses.jpg','Headquarters.jpg','Street-War.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--tsunami' in sys.argv:
    outputs = [('NEON-CITY-TSUNAMI.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Tsunami.jpg','Tsunami-Air.jpg','Tsunami-Pad.jpg','Titan0.jpg','Titan3.jpg','Titan6.jpg','Skyjack.jpg','Skyjack-Gate.jpg','Cascade.jpg','CascadeDeck.jpg','Cockpit-Before.jpg','Cockpit-After.jpg','Chase-Before.jpg','Chase-After.jpg','Escort.jpg','Drone.jpg','Crossing.jpg','Rear-View.jpg','Span.jpg','Drivers.jpg','Businesses.jpg','Headquarters.jpg','Street-War.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--volcano' in sys.argv:
    outputs = [('NEON-CITY-VOLCANO.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Volcano.jpg','Volcano-Tunnel.jpg','Volcano-Lava.jpg','Tsunami.jpg','Tsunami-Air.jpg','Tsunami-Pad.jpg','Titan0.jpg','Titan3.jpg','Titan6.jpg','Skyjack.jpg','Skyjack-Gate.jpg','Cascade.jpg','CascadeDeck.jpg','Cockpit-Before.jpg','Cockpit-After.jpg','Chase-Before.jpg','Chase-After.jpg','Escort.jpg','Drone.jpg','Crossing.jpg','Rear-View.jpg','Span.jpg','Drivers.jpg','Businesses.jpg','Headquarters.jpg','Street-War.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--blackout' in sys.argv:
    outputs = [('NEON-CITY-BLACKOUT.zip', paths+['Underground.jpg','Underground-Duel.jpg','Underground-Garage.jpg','Slipstream.jpg','Drafting.jpg','Most-Wanted.jpg','Final-Blockade.jpg','Overtime.jpg','Black-Market.jpg','Convoy.jpg','Tunnel.jpg','Blackout.jpg','Searchlight.jpg','Generator.jpg','Volcano.jpg','Volcano-Tunnel.jpg','Volcano-Lava.jpg','Tsunami.jpg','Tsunami-Air.jpg','Tsunami-Pad.jpg','Titan0.jpg','Titan3.jpg','Titan6.jpg','Skyjack.jpg','Skyjack-Gate.jpg','Cascade.jpg','CascadeDeck.jpg','Cockpit-Before.jpg','Cockpit-After.jpg','Chase-Before.jpg','Chase-After.jpg','Escort.jpg','Drone.jpg','Crossing.jpg','Rear-View.jpg','Span.jpg','Drivers.jpg','Businesses.jpg','Headquarters.jpg','Street-War.jpg','Takeover.jpg','Capture.jpg','Raid.jpg','Visit-Garage.jpg','Equipment.jpg','Tiger-Fang.jpg','Legendary-Crews.jpg','Combat-Shield.jpg','Combat-Missile.jpg','Boss-Pursuits.jpg','Armour.jpg','Air-Strike.jpg','Boss-Rivals.jpg','Evacuation.jpg','Tornado.jpg','Paradise.jpg','Tanker.jpg','Bridge-Fall.jpg'])]
if '--train' in sys.argv:
    outputs = [('NEON-CITY-TRAIN.zip', paths+['Rail-Chase.jpg','Rail-Board.jpg','Rail-Load.jpg','Rail-Jump.jpg','Rail-Brake.jpg','Rail-Fall.jpg'])]
if '--mayhem' in sys.argv:
    outputs = [('NEON-CITY-MAYHEM.zip', paths+['Truck-Pit.jpg','Truck-Start.jpg','Truck-Crush.jpg','Truck-Flip.jpg','Truck-Break.jpg','Truck-Pursuit.jpg','Truck-Night.jpg'])]
if '--outbreak' in sys.argv:
    outputs = [('NEON-CITY-OUTBREAK.zip', paths+['Outbreak-Pit.jpg','Outbreak-Valkyrie.jpg','Outbreak-Warden.jpg','Outbreak-Rescue.jpg','Outbreak-Safehouse.jpg'])]
if '--afterdark' in sys.argv:
    outputs = [('NEON-CITY-AFTERDARK.zip', paths+['Outbreak-Pit.jpg','Outbreak-Valkyrie.jpg','Outbreak-Warden.jpg','Outbreak-Rescue.jpg','Outbreak-Safehouse.jpg','Afterdark-Boss.jpg','Afterdark-Rescue.jpg','Afterdark-Warden.jpg'])]
if '--nightfall' in sys.argv:
    outputs = [('NEON-CITY-NIGHTFALL.zip', paths+['Afterdark-Boss.jpg','Afterdark-Rescue.jpg','Afterdark-Warden.jpg','Nightfall-Boss.jpg','Nightfall-Rescue.jpg','Nightfall-Warden.jpg','Nightfall-Ultra.jpg'])]
if '--impact' in sys.argv:
    outputs = [('NEON-CITY-IMPACT.zip', paths+['Nightfall-Rescue.jpg','Nightfall-Boss.jpg','Impact-Rescue.jpg','Impact-Boss.jpg','Impact-Warden.jpg','Impact-Ultra.jpg'])]
if '--horizon' in sys.argv:
    outputs = [('NEON-CITY-HORIZON.zip', paths+['Nightfall-Rescue.jpg','Nightfall-Boss.jpg','Impact-Rescue.jpg','Impact-Boss.jpg','Impact-Warden.jpg','Impact-Ultra.jpg'])]
if '--paddock' in sys.argv:
    outputs = [('NEON-CITY-PADDOCK.zip',paths),('NEON-CITY-PADDOCK-PLAY-KIT.zip',['play-kit','PLAY-RELEASE.md'])]
for name, items in outputs:
    output = project.parent / name
    with ZipFile(output,'w',ZIP_DEFLATED,compresslevel=5) as archive:
        for item in items:
            root = project / item
            assert root.exists(), item
            for file in sorted(root.rglob('*')) if root.is_dir() else [root]:
                if file.name == '.DS_Store' or file.is_dir() or '__pycache__' in file.parts:
                    continue
                assert file.resolve().is_relative_to(project) and not file.is_symlink()
                assert file.name != 'ads.properties' and file.suffix not in {'.p12','.jks','.pass','.apk','.aab','.env','.key'}
                archive.write(file, file.relative_to(project.parent))
    with ZipFile(output) as archive:
        assert archive.testzip() is None
        print(output, len(archive.namelist()), 'files')
