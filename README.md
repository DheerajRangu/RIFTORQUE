# Neon City · Paddock 1.42.0

Open NEON-VELOCITY.html offline. Drag the car on Home to rotate it. Play starts driving, and Pause returns to the same screen with Resume. Choose Modes for Racing, Pursuits, Survival, Disasters or Underworld. Each group has five activities. Garage changes the equipped car. Worlds opens travel options. Workshop has vehicle upgrades, paint and any pending optional rewarded credit offer. Settings includes privacy, graphics, camera, repairs and controls.

Run `npm ci` then `npm run bundle` to rebuild. The posters in src/cards are captures from previous game builds. Run `node tools/test-launch.mjs` for an isolated navigation test. With Playwright and Chrome installed, run `node tools/test-paddock.cjs` for touch and display checks. Older browser scripts that assume the game immediately starts driving may need a tap on Play first.

See PLAY-RELEASE.md for the current package names. Earlier build documentation follows.

# Neon City · Horizon 1.41.0

This graphics pass covers Neon City and its 14 destination worlds. It adds a shared road wear texture, surface relief on destination roads and rocks, a revised rear spoiler, exhausts, lighting details and new pedestrian and infected features. The original geometry and textures remain procedural or sourced from earlier editions of the project. The new roadside props are decorative and share the existing distance culling system. They have no new collision bodies.

| Destination | Roadside detail |
| --- | --- |
| Neon City | Podium service galleries and mechanical units |
| Ember Basin | Double guardrails and timber posts |
| Aurora Pass | Snowbanks and snow depth poles |
| Torii Vale | Capped lanterns and fences |
| Sunken Court | Ruined stone arcades |
| Redwood Run | Split rails and trail markers |
| Magma Core | Geothermal vents |
| Prism Hollow | Paired mineral spires |
| Storm Forge | Transformer banks |
| Luna Base | Survey instruments and solar panels |
| Mars Colony | Pressure tanks and pipe manifolds |
| Halo Station | Docking arms |
| Lumen Reef | Coral fans |
| Candy Circuit | Wafer barricades |
| Midnight Grid | Covered transit stops |

Open NEON-VELOCITY.html offline. To rebuild, run `npm ci` and `npm run bundle`. Run `node tools/test-roadside.mjs` for placement checks. For Android run `bash android/build.sh`, copy Neon-City.apk to Neon-City-Horizon-No-Ads.apk and run `python3 tools/check-packages.py --offline`.

The following sections and previous screenshots document earlier builds.

# Neon City · Impact 1.40.0

Select **Pause → Zombie Apocalypse**. Both rescue vehicles have deformable rear armour tied to hull damage. Reaching a safe house repairs the armour along with the hull. The checkpoint now has steel trusses, warning lights and recessed workstations. Striking a parked wreck sends it sliding and rolling according to impact speed.

Each regular infected has a reusable 15-point rig. A 60 Hz constraint solver simulates falls relative to the knockback trajectory with floor contact and friction. This is a lightweight approximation. It does not simulate collisions between every limb and every object. Bosses retain their separate scripted falls. The character models are procedural.

Run `npm ci` and `npm run bundle` to create NEON-VELOCITY.html. Use `node tools/test-impact.mjs` and `node tools/test-outbreak.mjs` for physics and mission tests. With Chrome and Playwright installed, run `node tools/test-outbreak-touch.cjs` for Valkyrie or add `--warden`. The `--ultra` flag selects Ultra. For the offline Android build run `bash android/build.sh`, copy Neon-City.apk to Neon-City-Impact-No-Ads.apk, then run `python3 tools/check-packages.py --offline`.

The following entries describe older builds.

# Neon City · Nightfall 1.39.0

Open **Pause → Zombie Apocalypse** in the offline game. Drive toward the rescue gate with Warden or Valkyrie. The route now has burning wrecks and drifting smoke. Moving people and vehicles interrupt the headlights. Shadows use simplified articulated shapes so a full crowd shares one draw call in the headlight pass.

Medium uses four samples for light scattering. High and Ultra use seven and apply the film pass with ambient occlusion and bloom. Low and the adaptive resolution floor skip the extra headlight pass. The characters and equipment use procedural meshes.

Build with `npm ci` then `npm run bundle`. Run `node tools/test-outbreak.mjs` for mission checks. With Playwright and Chrome installed, use `node tools/test-outbreak-touch.cjs` and repeat with `--warden` for the two touch runs. Build the offline Android package with `bash android/build.sh`. For packaging checks copy Neon-City.apk to Neon-City-Nightfall-No-Ads.apk and run `python3 tools/check-packages.py --offline`.

Earlier version notes follow.

# Neon City · Afterdark 1.38.0

Open **Pause → Zombie Apocalypse**. Warden carries twin ammunition drums and Valkyrie carries arc capacitors. The rescue crew now wears radios and headlamps. Each wave has a different mutant silhouette. Vehicle strikes and weapon blasts send infected sliding away from the impact. Downed enemies cannot deal damage or score twice.

Version code 60 is an offline, ad-free, locally signed test build. The following notes and measurements describe earlier releases.

# Neon City · Zombie Apocalypse 1.37.0

Select **Pause → Zombie Apocalypse**. Warden equips reinforced armour and a twin cannon. Valkyrie equips a larger-radius arc launcher with half the magazine capacity. These are temporary equipment sets for the selected car. Both are available immediately.

Follow the northbound avenue. Hold Fire or B at the red prompt to target the mutant. Release and press again for the next wave. Red ground rings warn of incoming attacks. Boost into a mutant for extra ram damage if you run out of ammunition. After defeating the mutant, cross the amber rescue gate to pick up two survivors. Deliver them to the green safe house to regain up to 32 fuel, 20 hull and either five cannon rounds or three arc charges. Nitro is separate from the mission fuel shown beside the district name.

Rescue all six in 85 seconds. The reward is 6,000 credits plus 15 per infected cleared and 45 per full second remaining. A lost run pays no mission reward. The highest successful payout saves locally.

The custom 3D character parts, armoured vehicle attachments and markers run offline. They appear in this event. Ordinary city pedestrians and traffic return in free drive.

Use Node 24 with `npm ci` and `npm run bundle`. Run `node tools/test-outbreak.mjs` for mission logic. With Chrome and Playwright available, run `node tools/test-outbreak-touch.cjs` and repeat with `--warden` for both mobile browser routes. Run `python3 tools/package-source.py --outbreak` to package the project.

# Neon City · Monster Truck Mayhem 1.36.0

Select **Pause → Monster Truck Mayhem**, then Dust Bowl or Midnight Dome. Drive Ravage 07 for 45 seconds. Crush eight cars, score 5,000 points and keep the truck running. Accelerating starts the clock. Use the steering arrows, drift, reverse and nitro as usual. Press **Flip** or **B** while rising from a jump. A complete rotation earns 1,500 points on landing. A fast head-on hit or a boosted ram can disable an interceptor.

Each car earns 400 points, each breakable stand 850 and a police ram 950. Consecutive hits within 2.3 seconds add up to 100 bonus points per hit. A winning round pays 2,000 credits plus 40% of your score rounded down. Each arena records its own best score. Engine upgrades improve acceleration, tyres improve turning and speed retention, and suspension increases launch speed and softens impacts. Each part has three levels costing 600, 1,200 and 1,800 earned credits. Changes apply at the next start.

Run `npm ci` and `npm run bundle` to build the offline game. Use Node 24 for `node tools/test-mayhem.mjs`. With Playwright and Chrome installed, `node tools/test-mayhem-touch.cjs` plays a complete round, purchases upgrades in an isolated save and checks persistence. Use `python3 tools/package-source.py --mayhem` to package this version.

# Neon City · The Unstoppable Train 1.35.0

Open **Pause → The Unstoppable Train**. The freight starts moving with your car. Hold gas and let steering assist follow the road. Tap Pulse (B) on **Board** to leap onto the tail. Keep accelerating and tap Pulse on each **Jump** to clear three marked tank cars. Each landing cuts the wagons behind you loose. Two collapsing bridge spans set intermediate deadlines. Hit Pulse at **Brake** with more than 20 metres left to stop before East Depot.

Roof movement and jumps are guided. On the road the usual driving physics apply. The locomotive cruises at 20 m/s and takes two seconds to brake. A successful run awards 7,500 CR plus 20 CR for each full two metres left after stopping. Your best payout saves locally.

Run `npm ci` then `npm run bundle` to build the offline HTML. Run `node tools/test-train.mjs` with Node 24 to check mission rules. With Playwright and Chrome available, run `node tools/test-train-touch.cjs` for a clean mobile save, both outcomes and screenshots. Use `python3 tools/package-source.py --train` to package the source and gameplay captures.

# Neon City · Midnight Blackout 1.34.0

Select **Pause → Midnight Blackout**. Hold gas on the northbound avenue. You have 40 seconds from first movement. Tap Pulse (B) when prompted to jam each helicopter or steer around the blue pools. At 100% lock the run ends. The turquoise gate transfers you into the underground service tunnel. Use Pulse again at two or more amber gates and finish between the posts at Grid Control.

Earn 4,200 CR plus 800 per generator and 80 per full second left. An undetected finish adds 1,500 CR. Your best payout saves locally. Run `node tools/test-blackout.mjs` for the mission tests and `python3 tools/package-source.py --blackout` for the source archive.

# Neon City · Volcano Apocalypse 1.33.0

Open Pause → Volcano Apocalypse. Stay on the freight road, outrun the lava and cross the south bridge before the 31-second timer expires. Hold gas with steering assist on to follow the bends. Nitro overrides speed assistance. Clear the two tunnels before the roof falls. Use Pulse (B) within 64 metres of a marked rock. A direct impact costs 36 hull. Each successful Pulse restores up to 15 nitro.

Reach the green gate for 3,600 CR plus 650 per rock cleared and 60 per full second remaining. Your best payout saves locally. Run node tools/test-volcano.mjs for the mission rules.

# Neon City · Tsunami Escape 1.32.0

Choose Pause → Tsunami Escape. Drive north through three green siren gates along the waterfront. Tap Fly after the third gate, keep accelerating and follow the beam to the roof of Skyport 03. With steering assist enabled, release the steering buttons and nitro for a guided approach. Tap Land when you are above the pad. Landing within 55 seconds pays 4,800 CR plus 55 per full second left. Your best payout saves locally.

Run node tools/test-surge.mjs for checks of the wave, checkpoints, roof and reset. The original tsunami rescue remains in Natural Disasters.

# Neon City · Titan Pursuit 1.31.0

Open Pause → Titan Pursuit. Hold gas to close on the truck. The approach limiter helps you keep your distance while driving, and nitro bypasses it. Keep steering assist on to follow the bridge. You have 72 seconds from first motion or takeoff.

* Break three rear plates with Pulse (B) within 43 metres.
* Intercept three drones within 68 metres. Their lights change to cyan after launch. Each missed interception costs 18 hull.
* Pulse the core twice within 39 metres when its shield opens. Each missed window costs 26 hull. An early Pulse has a 0.7 second cooldown.

Finish for 5,200 CR plus 40 per full second left and 1,200 for no missed attack windows. Best payout saves locally. Run node tools/test-titan.mjs to check phase transitions, counter windows, damage and reset.

# Neon City · Skyjack 1.30.0

Choose Pause → Skyjack. You start in flight above the bay. Hold gas to close on the amber ring. Tap Pulse (B) when the ring turns cyan within 54 metres. Wait until 25 metres for a precision bonus. Each payload restores up to 24 boost and increases police heat. Capture all three before flying through the cyan exit gate. You have 65 seconds once moving.

The approach limiter eases speed near the marked carrier. Nitro overrides the limiter. If you overshoot, turn back toward the arrow. Stay airborne and keep your wings open to capture and deliver. Delivery pays 3,800 CR plus 700 per precision capture and 35 per full second remaining. Your best payout saves locally.

Run node tools/test-skyjack.mjs to test the approach, delivery and mode reset.

# Neon City · Cascade Run 1.29.0

Open Pause → Cascade Run. You have 75 seconds from first movement or ignition. Ram a waterfront tanker or use Pulse within 39 metres. One hit links the three groups of tankers. Follow the bend onto Bay Bridge, trigger a second chain and use Fly before the deck gives way. Reach the green beacon after all nine waterfront trucks and the first three spans go down. Stay within 85 metres horizontally while the last blast resolves. A tow costs eight seconds. A wreck, arrest or timeout ends the run.

A win pays 4,500 CR plus 45 per full second remaining. Retry restores the road, vehicles and city. Heavy impacts can break off mirrors, the splitter and the rear bumper. Repair restores the fittings. Debris flight and bounce are cosmetic, with a local ground plane.

Run node tools/test-cascade.mjs to check propagation and scoring conditions. This version uses the ad-free offline build.

# Neon City · Ultimate Graphics 1.28.0

Tap the camera button once from Chase or press C for Cockpit. The display shows speed, direction, boost fuel on the left and remaining hull on the right. Try Kasumi Central in rain to see how painted lane lines and shop reflections break up across the wet road. Tower glass approximates the opposite skyline from a shared texture. The road uses the engine's reflected scene pass.

This offline edition uses the existing controls and progress format. Build with npm ci, npm run bundle and bash android/build.sh. Copy Neon-City.apk to Neon-City-Volcano-No-Ads.apk for the offline package check. Run python3 tools/package-source.py --volcano to archive the source and comparison captures.

# Neon City · Project Apocalypse 1.27.0

**Pause → Project Apocalypse** starts a 100-second evacuation. Follow the ambulances and bus from the city to the bay shelter. Keep the accelerator down for assisted pacing. Nitro overrides it. Use normal steering or the existing bridge assist for the bends.

Six drones attack in sequence. Tap Pulse (B) within 39 m before the four-second countdown ends. Each missed interception costs 24 convoy health. Falling more than 105 m away costs another 3 per second. The player and convoy have separate health. Hold rear view (L) to watch the bridge fall. A tow costs eight seconds.

Reach the shelter within 50 m of the convoy before the deadline. A clean win pays 8,900 CR. Your best reward saves locally. Retry rebuilds the city. Run `node tools/test-apocalypse.mjs` and `node tools/test-paradise.mjs` to verify the escort, explosion and bridge rules.

# Neon City · Criminal Empire 1.26.0

**Pause → Criminal Empire** opens the management screen. Hire Mika for free, then select Street wars and challenge the Glass Tigers. Each 1.6 km event has six opponents, eight gates and up to three supporting drivers. Finish first to unlock the next crew. Pulse slows rivals within 39 m. First victories include 2,500 extra credits.

- Available drivers join the race at launch. Mika jams a rival within 55 m. Ren restores 8 hull per gate. Sora restores 36 nitro per gate.
- Dispatch drivers for 60, 90 or 120 seconds of active gameplay. Credits transfer automatically at completion. Dispatched drivers sit out races that start during their assignment. Menus pause timers.
- Secure a garage in City Takeover and choose HQ & businesses to build there. Each level adds one floor and unlocks another business. Move to another secured garage for free. Owned businesses keep earning even if the garage is lost.
- The tuning shop, freight yard and nightclub together transfer 490 credits every 30 seconds of play, separately from garage collections. No real-money purchases or ads.

Run `node tools/test-syndicate.mjs` for recruitment, dispatch, income, HQ and progression checks.

# Neon City · City Takeover 1.25.0

Choose **Pause → City Takeover** and pick a rival garage. Race north through four gates. Use nitro to pass the rival or Pulse within 39 m to slow them for 2.3 seconds. Each of six garages pays 1,800–3,300 CR on capture and becomes a free-drive destination.

Each secured garage banks 45–100 CR per 30 seconds of active gameplay. Use **Collect** to transfer the bank to your garage wallet. The shared bank holds 25,000 CR. After three minutes a rival raids one garage and its earnings pause. Win the faster defence race to keep the garage and earn a bonus. Losing costs that garage. Retiring leaves the challenge pending. The game never resolves raids while closed.

Run `node tools/test-takeover.mjs` to check ownership, raids, income and recovery.

# Neon City · Underground Black Market 1.24.0

Open **Pause → Boss Pursuits → Black Market**. Equipment uses in-game credits and applies to all Boss Pursuits. The separate Black Market heists remain available. Each reactive plate absorbs one boss attack per run. The rail cannon removes two layers per hit with a 1.4 second recharge. Toggle it off in Equipment for the faster standard cannon. The arc mine reaches 10 m and the phase shield lasts 5 seconds.

**Legendary crews** is a free four-race ladder on the pursuit avenue. Glass Tigers sprint at the start of the rival stage. Ash Union trucks have three layers of armour. Zero Orbit launches missiles every two seconds. Night Shift boosts over the last 300 m. Each first victory pays an extra 2,500 CR and fits a new spoiler and sill kit to your selected car for pursuit events. Change kits along the bottom of the shop. Best times are separate from regular pursuit records.

Run `node tools/test-arsenal.mjs` for purchase, save, unlock and scoring checks.

# Neon City · Vehicle Combat 1.23.0

Open **Pause → Boss Pursuits**. Accelerate to arm the three controls in any difficulty. Tap while driving or use the number row.

| Key | System | Effect | Recharge |
| --- | --- | --- | --- |
| 1 | Shield | Blocks truck, boss roadblock, missile and rival hits for 3 seconds. Ordinary collisions and arrests still count. | 9 s |
| 2 | Shockwave cannon | Fires forward up to 120 m. Two hits strip a truck, one clears a barricade or stuns a rival. Fire during a missile warning to intercept it. | 0.85 s |
| 3 | EMP mine | Drops behind the car and lasts 5.5 seconds. Disables nearby patrols and slows rivals for 2.8 seconds. | 6 s |

Pulse still works at close range. Equipment resets on retry. Run `node tools/test-combat.mjs` for timing and range checks.

# Neon City · Boss Pursuits 1.22.0

Open **Pause → Boss Pursuits**. Choose Street, Outlaw or Apex. Each tier has a separate record and a 2,000 CR first-win bonus. Pass nine gates on the centre avenue. The timer starts when you drive.

1. **Armour** — Dodge two lane-blocking trucks. Pulse within 39 m to clear one.
2. **Air strike** — Change lanes or speed after the helicopter predicts your position. Pulse during the countdown to cancel the strike.
3. **Rivals** — Cross the last gate before both rival cars. Pulse within 39 m slows them for 1.6 seconds.

At each stage change you get fresh nitro and Pulse. Clear or avoid each barricade for another 200 CR. A wreck, arrest, timeout, route exit or loss earns no mission payout. Run `node tools/test-boss.mjs` for the route and scoring checks.

# Neon City · Natural Disasters 1.21.0

Open **Pause → Natural Disasters**. Pick any of four free missions. Accelerate to start. Pass through all eight gates in order, slowing below 50 km/h inside the green rings at gates 3 and 6. Leave both groups at the final shelter. A first rescue earns an extra 1,500 credits. Each route saves its fastest time locally.

- Neon City — The wave advances at 21 m/s. Stay on the centre straight and watch the gap.
- Torii Vale — Steer away from the funnel as its pull increases.
- Luna Base — Amber rings mark rock bursts. Avoid red zones.
- Magma Core — Dodge falling lava and the brief blast after impact.

Run `node tools/test-rescue.mjs` to check hazard timing and payouts.

# Neon City · Destruction Paradise 1.20.0

Choose **Pause → Destruction Paradise**. Survive 120 seconds and score at least 6,000 points. The clock starts with motion, flight or ignition. The 27 parked tankers are grouped along Bay Bridge, the north causeway and the city approach on the south waterfront.

Ram a tanker or tap **Pulse** (B) within 39 m. A blast ignites nearby tankers. The first explosion on each marked bridge section starts a 2.45-second countdown. Accelerate past the section or fly over the gap. A fall into the bay triggers a tow and costs eight extra seconds. Use the dashboard arrow to find another tanker or head downtown to collapse towers.

- Each tanker pays 200 points plus another 100 per consecutive blast, up to 600 per tanker. The chain expires after 2.5 seconds.
- Each collapsed span scores 1,100 points. Towers score 350 and other recorded street objects score 15.
- Finish above the threshold or exactly on it to earn 1,500 credits plus one credit per four points. A wreck or arrest ends the run without a challenge payout. Best scores save locally.
- Retry rebuilds the bridge and resets all charges. Free drive leaves the challenge. Run `node tools/test-paradise.mjs` for the timer, chain, score and bridge gap checks.

## Black Market Heists

Open **Pause → Black Market** and choose a free contract. Hold the accelerator to chase the carrier. Within 42 metres, tap **Take** or press **B** to switch into the cargo car. Use its power to evade the police, follow six gates and enter the tunnel. The last gate transfers you to a separate underground road 46 metres below the surface. The car and escorts leave the convoy at takeover. Your borrowed car lasts for one mission.

| Contract | Map | Car | Garage | Limit | First base payout |
| --- | --- | --- | --- | --- | --- |
| Ghost Freight | Neon City | Phantom X | Pier 09 | 62 s | 1,200 CR |
| Borrowed Time | Torii Vale | Chronos | Koi Station | 85 s | 1,700 CR |
| Ash Runner | Magma Core | Vortex | Kiln 12 | 80 s | 2,200 CR |

Each gold scanner pays an extra 150 CR on delivery and restores up to 18 nitro. Centre the car at the garage door to deliver. Keeping the car intact earns up to 400 CR extra. Repeat deliveries pay 35% of the base plus bonuses. Your best time for each job saves locally. The garage selection stays unchanged. Run `node tools/test-heist.mjs` for scanner, map and payout checks.

## Overtime

After a **Most Wanted** escape the game saves your bounty immediately. Choose **Keep bounty** for free drive or **Retry** for another standard chase. Both keep your credits.

**Overtime** is optional. The red button spends exactly the last escape payout in game credits. All eight barriers must fall in 70 seconds, with both hunters and ten stars from the start. A win pays twice the stake in total. A loss, restart, exit or change of mode forfeits the stake. The original escape and best time stay on record. Overtime has a separate best time and win count. An Overtime win ends the challenge.

## Most Wanted

Choose **Pause → Most Wanted** to start a 3.33 km escape down Neon City's central avenue. Accelerate to start the 85-second timer. Break all six barriers on the road. Flying over one or leaving the avenue ends your run.

- Follow the gold chevrons for a 1.6-second radar jam and up to 25 nitro. Red panels cost 10 hull and slow the car.
- Heat climbs from 3 to 10 stars. Watch for helicopter searchlights and EMP warnings. Pulse can counter EMP or clear nearby spikes.
- Viper targets your rear quarter at seven stars. Spectre tries to pass and box you in at ten, when the second helicopter arrives.
- A first escape pays 15,000 CR. Repeat escapes pay 3,500 CR. Add 500 CR per gold panel and 25 CR per whole second left. Your best time saves locally.

Run `node tools/test-wanted.mjs` for the barrier, timer and payout tests.

## Underground Slipstream

Choose **Pause → Underground**. Each crew starts in a free world. Pick **Free entry** and accelerate to start. Follow the checkpoint arrow and pass the gates in order before the rival finishes. Rivals steer, overtake, collide and recover on the course. Their driving styles favour launches, cornering, sector boosts or late surges. A perfect gate refills up to 22 nitro and adds 25 CR on a win.

**Slipstream** — Follow closely in line at speed, about 6–32 m behind the rival for 1.1 seconds. When **Pull out now** appears, move sideways into a clear lane within 2.5 seconds for a 1.55-second boost. Get a car length ahead without contact within four seconds of triggering the boost to earn 100 extra CR on a win, once per race. Contact cancels an unfinished pass.

Run `node tools/test-duel.mjs` to verify both entry modes, opponent driving, contact and slipstream timing.

Advance through each crew in order. Use earned credits to buy permanent access to any required locked destinations. World purchases are shared with World Tour. Race records are separate. Win all 15 duels for the Empire Champion title and a one-time 5,000 CR bonus.

The optional **Stake** button immediately spends in-game credits. The rival’s target speed rises by 12%. A win pays the listed total including three times the stake, plus perfect gates. Losing, quitting or restarting forfeits the stake. Standard entry remains free. Repeat wins earn a quarter of the base prize.

After a boss win select **Find garage** in that crew’s panel. Drive straight into the lit bay to claim the car. Select **Equip** there or use **Pause → Garage → Bosses**. All four cars use the shared flight chassis and their own body kits.

| Crew | Boss | Garage | Prize and special ability |
| --- | --- | --- | --- |
| Glass Tigers | Rei in Torii Vale | Lantern Works | Kitsune · Flash launches the car and restores 40 nitro |
| Ash Union | Cinder in Prism Hollow | Kiln Nine | Anvil GT · Forge repairs 18 hull and shields the car |
| Zero Orbit | Kepler in Halo Station | Dock Zero | Apogee · Vector increases grip and steering response |
| Night Shift | Vesper in Midnight Grid | The Last Lift | Nocturne · Ghost combines jamming and thrust |

Run `node tools/test-empire.mjs` to test campaign coverage, progression, payouts and credit requirements. The source archive includes Underground.jpg, Underground-Duel.jpg and Underground-Garage.jpg from the offline browser build.

## Skybreak

Fly in free drive or Chaos Mode. With wings extended, climb above 12 m and reach 44 km/h. Tap **ROLL** or press **Space** to roll right. Hold left while triggering the roll to go left. The manoeuvre moves the car about 8.6 m over 1.04 seconds. Leave room for the wings. A collision can interrupt the roll. Recharge takes four seconds. **E** climbs and **Q** descends.

In Chaos Mode, wait for the gold roll cue just before an EMP. A perfect roll returns up to 25 nitro, jams police for 1.5 seconds and strikes the closest visible airborne patrol within 75 m. It counts as an 80 CR dodge plus a 220 CR bonus, paid on a successful clear. Road stunts and ground drift controls are unchanged.

Use `node tools/test-air-roll.mjs` to check the manoeuvre at different time steps.

## Chaos Mode

Open **Pause → Chaos Mode / 7★** on the Neon City map. Press the accelerator to start at Mirage Mile. The pursuit escalates every eight seconds. Property damage and disabling vehicles can bring the finale forward by up to 24 seconds. Level 3 adds aerial tracking, level 4 adds EMP attacks, level 5 brings spike strips, and level 6 introduces reinforced units and falling towers. Hit reinforced units twice. Helicopters and drones are support effects and have no collision bodies.

At level 7, survive for 180 seconds at 29 km/h or faster. The countdown pauses below that speed. Keep moving to clear the stall meter. Ten seconds of accumulated stall, arrest, sinking or wrecking ends the attempt. Dive and quick repair are disabled. Change speed, turn or climb to escape the shrinking EMP ring. Pulse counters it during the warning. An EMP hit drains 32 nitro and cuts boost for 2.4 seconds.

The first win grants 12,000 CR and a permanent Turbo Cell that regenerates one extra nitro unit per second in free driving. Further wins grant 3,500 CR. Each win also pays 80 CR per EMP evaded, 200 per clean ramp landing and another 250 per extreme landing. These bonuses are separate from regular stunt earnings.

**Extreme stunts** work on Mirage Mile in free drive too. Use the right lane at 75 km/h or more. Release nitro before the jump and tap it when prompted near the apex with at least 15 nitro available. A clean extra rotation pays 125 additional CR. In Chaos Mode, clean landings repair 6 hull points or 15 for an extreme landing.

Run `node tools/test-chaos-mode.mjs` to exercise the simulation clock and scoring. Build instructions follow below. Use `python3 tools/package-source.py --volcano` for the source archive.

## Legendary Cars

Open **Pause → Garage → Legends I or II**. Drag the preview to rotate. Buy cars with earned credits. Each kit uses the original chassis and wings. The special button or **T** triggers the equipped ability in free drive. Switching cars ends active powers and keeps the remaining cooldown.

| Car | CR | Ability |
|---|---:|---|
| Phantom X | 2,100 | Cloak breaks capture and speeds up evasion during a pursuit. |
| Titan V12 | 2,600 | Ram combines armour, acceleration and spike protection. |
| Spectre Rift | 3,100 | Blink advances up to 42 m on a clear level road or in flight. |
| Vortex | 3,500 | Quake sends out a 55 m destruction wave. |
| Reaper | 4,000 | Drain recovers up to 35 hull points and converts damage into nitro and thrust. |
| Valkyrie | 4,500 | Jet launches into fast climbing flight. |
| Chronos | 5,200 | Warp slows road traffic and police for six seconds. |
| Leviathan | 6,000 | Dive transforms the car over deep water in Neon City. |

For a dive, fly out over the bay away from bridges, then press **T** or the special button. Use normal steering and pedals underwater. Use altitude controls or **E/Q** to change depth and **T** to resurface. The car rises automatically near shore or when the timer ends.

Build with `npm run bundle`, then `bash android/build.sh` for the offline APK. Copy Neon-City.apk to Neon-City-Volcano-No-Ads.apk and run `python3 tools/check-packages.py --offline`.

## Disaster Run

Choose **Pause → Disaster Run** to race the Last 90 route with five hazards. Follow the side shown in the warning to avoid a rockfall, flash flood and grid fault. Deploy your wings after the third gate and dodge the falling crane and arc storm. The dangerous side alternates from a randomly chosen starting side. Hold roughly 42 m altitude for the sky ring and carrier.

Warnings begin 260 m out. Pulse within 180 m when available to clear the path for 15 adrenaline points. A clean dodge earns 30 and leaves the hazard active for pursuing vehicles for up to 3.5 seconds or 245 m. Trapping one earns 20. The chain multiplier applies to these base amounts. The route awards 125 additional CR per save on successful extraction. The 25,000 CR first clear is shared across the three Last 90 variants. Disaster Run has an independent local best time.

Flood hits cost four hull points and most of the other hazards cost ten. Electrical hits also drain 32 boost units. The events use animated meshes and swept lane checks. They are confined to the event. Free drive and World Tour retain their normal rules.

Run `node tools/test-disaster.mjs` for the hazard crossing checks. With Playwright and Chrome installed, run `node tools/test-disaster-run.cjs` after building the offline game. Run `node tools/test-trap.cjs` with Vite on port 5237 for staged patrol and vehicle impacts. To archive the project use `python3 tools/package-source.py --disaster`.


## Last 90 Seconds

Open **Pause → Last 90 Seconds** or press **N**. This starts a fresh event on Mirage Mile. Use the right lane to jump the four ramps. Cross three amber gates on the ground. The storefronts lose power and nearby towers start to fall. Pulse can clear spikes. After the third gate tap **FLY** or press **F**. If the car needs more room to climb under the railway, takeoff queues until the deck clears. Tap Fly again to cancel the queued launch. Hold the line at 42 m to reach the blue ring, then fly through the ring under the moving carrier. The pursuit ramps up to six interceptors. Crossing the ring completes extraction.

The clock starts with throttle, motion or flight. You lose on timeout, a missed gate, a wreck, sinking or arrest. Repairs are locked during a run. Open Pause to restart or use Repair & reset to leave. The first extraction pays 25,000 in-game credits. Repeat wins pay 250 CR plus 50 per best chain step and 5 per whole second remaining.

Chain stunts within six seconds. Drifts, clean ramp landings, sky cells, close passes and gates add adrenaline. Fold your wings and recover after dropping over 15 m below a starting height, with less than 18 m altitude remaining, for a dive bonus. At 100% charge, throttle activates eight seconds of extra thrust. The chain caps at ×5.

**Redline** is available after a run. After six seconds, driving below 150 km/h drains a ten-second reserve. Recover 0.35 seconds per second at or above the limit. Running out ends the challenge. Redline has its own record and doubles repeat finish rewards. Race again starts the standard event. Records are local to this install.

Run `node tools/test-adrenaline.mjs` with Node 24. Build with `npm run bundle`, then `bash android/build.sh` for the offline test APK. The previous World Tour comparisons and device measurements are from 1.9.


## Gameplay comparison

[Compare 21 matched viewpoints](City-Update/compare.html) or read the [measurement notes](City-Update/TEST-REPORT.md). Open NEON-VELOCITY.html to play offline. For the first comparison, visit Mars Colony in World Tour. For the city route, visit Kasumi Grand Crossing, then follow the Worlds tab below.

Version 1.9 adds individually modeled roadside sites on all 14 courses and their themed city streets. It uses original procedural geometry, existing art and a new 2048² road surface. Torii Vale, Redwood Run, Magma Core, Prism Hollow, Luna Base, Mars Colony and Candy Circuit have gentle elevation changes. Vehicle handling now accounts for the slope, braking grip and lateral load. The new Hood view follows Wide in the camera cycle.

## One continuous Neon City

Tap the minimap or press **G** in Free Drive. Under **Worlds**, **Drive all 14** guides you to the first uncollected set of light strips. Cyan arrows on the pavement and the minimap guide you between stops. Drive through at more than 7.2 km/h. The first 13 stamps pay 75 CR each and the last pays 425 CR, for 1,400 CR total. Repeat visits refill boost after a cooldown. Your stamps are saved locally. Resume the remaining drive from the same button, or replay the whole route after completing it.

See [the combined map and gameplay photos](City-Update/worlds.html). These are free neighborhoods inspired by World Tour. The full destinations, purchases and races remain in World Tour. **Set GPS** before picking a stop in any of the three tabs to keep your current car, damage and police pursuit. **Clear** removes guidance. **Fast travel** resets the run. Skyport requires flight.

Run `node tools/test-neon-map.mjs` on Node 24 to check routes, stamps, flight guidance and replay.

## Walkable venues

Open the [indoor gallery](City-Update/index.html#inside) for operating hours and services. In Free Drive, stop in a district without an active event or pursuit. At Skyport, land on pad 03. Tap **Visit** or press **E**. Each venue uses a separate first-person room. Driving and police simulation pause during the visit.

Use the left stick or **WASD** to walk. Drag the view to turn or hold **Q** and **R**. Approach the automatic doors. Closed shops offer a button to advance the clock. At the counter, use the action button or **E**. Tap **Return to car** or press **Escape** to leave.

The Kasumi hotel offers a 164 m observation lift. SkyRail offers a one-way ride with car delivery to Kasumi. The marina and lodge change the time of day. The other counters provide boost or repair services. The map marks visited counters in green, separately from driving objective checks. Each first counter interaction pays 50 CR. All eight earn an extra 320 CR. These services remain free on repeat visits.

## Neon City districts

Tap the minimap or press **G** in Neon City. Choose **Districts** to visit the eight new stops or **Classic stops** for the original nine. Travel restores destroyed objects and ends active events and pursuits. You can also drive between districts without resetting the city.

Open [the district gallery](City-Update/index.html) for actual in-game views. In Free Drive, four first-time objectives earn 400 CR in total. A check mark on the map menu tracks each completed stop.

| Stop | Objective | Reward |
| --- | --- | --- |
| Underground Neon | Turn right at the lifting shutter just past the Akari sign. Stop inside the marked parking bay. | 60 CR |
| Industrial Harbour | Stay on the quay road heading north past the next two container cranes. | 100 CR |
| Mountain Heights | Take Ridge Road north, cross the summit and continue to the far exit without flying. Use steering assist and keep to about 55 km/h through the bends. | 150 CR |
| Skyport International | Approach the centre of pad 03, slow down and tap Land or press F. Tap Fly to leave. | 90 CR |

Kasumi has a timed pedestrian scramble. Watch for an express at SkyRail and cyclists beside Royal Marina. Follow the utility lines in Old Town to the temple. At Royal Marina, drive clear of the rail overpass before taking off. Most shop fronts and the street vehicles are scenery and traffic. The alley garage is a drive-in space. The elevated mountain route, garage walls, pad and homes have fixed colliders. Downtown retains its existing destructible towers.

Open **NEON-VELOCITY.html** offline in a modern WebGL2 browser, or install **Neon-City-Disaster-No-Ads.apk** on Android. The APK is a locally signed test build with a fullscreen landscape WebView and bundled game. It requires Android 8+ and an up-to-date WebView with hardware WebGL2 support. It requests no network access. The browser build supports landscape and portrait.

You start in free drive at Tideway Quay. Tap the map to visit Kasumi Grand Crossing or another district. Hold accelerate and tap **Pulse** to start a pursuit. To play the nine career events, tap the Neon City logo or press V. This Android build uses the same local test key and app ID as the previous version.

## World Tour

Select **World Tour** at the port, use **Pause → World Tour / Maps** anywhere, or press **U**. The free browser version, the offline APK and the demo ad APK all let you complete the game without ads. The two Android test builds, the signed Play bundle and the listing kit are separate downloads. See [PLAY-RELEASE.md](PLAY-RELEASE.md) for signing, test instructions and the remaining publisher steps.

[Preview all 15 destinations](WORLD-GUIDE.html) with game screenshots, challenge instructions, credit prices and a filter for free maps.

### Vault Run

[Road pickup](Vault-Run-Road.jpg) · [Taking flight](Vault-Run-Flight.jpg)

Tap **World Tour → Vault Run → Start run** for a free first delivery in Torii Vale. Once you own Ember Basin the shortcut on the city page points to its freight train. Pick any of the 14 destinations outside Neon City to start a run there after unlocking that map.

1. Hold the accelerator to start the 65-second timer. Tap **Pulse** (B) within 37 m of the gold courier or a passing wagon. Watch for **GRAB**.
2. Drive through the blue arch to repair 12 hull points and refill nitro. Use Pulse to break the hunter drone’s lock before it hits for 9 damage and drains 34 nitro. Cover also breaks its line of sight. At 75% lock the Pulse button reads **HACK**. Use it before the hit to turn the drone into an ally for 8 seconds, or 12 with MAX. It can disable two patrol cars within 85 m if it has a clear shot.
3. Take the green road gate for 240–360 credits or lift off and cross the pink ring at 42 m. The air exit adds 45 seconds, raises pursuit to five stars and pays double if you pass three more rings. Use altitude up and down (E and Q) to match the height on the HUD.
4. Your first air delivery unlocks Wildfire paint. Each world saves separate road and flight records. Getting busted, wrecking or running out of time forfeits the delivery. Tap **Run again** on the result screen to retry.

Slide to fill the bar under Pulse in Free Drive and Vault Run outside the city. At **MAX**, Pulse has an extra 27 m of range, refills nitro and jams police for three seconds. A charged hit also knocks out the hunter for nine seconds.

Run `node tools/test-vault.mjs` with Node 24 to check routes, rewards, save migration and failure cases.

### Ember Basin · Three connected areas

Choose **World Tour → Origins → Ember Basin**. The map costs 450 driving credits. **Canyon escape** starts a five-star pursuit on acceleration or takeoff. Stay out of sight until the escape timer expires to keep your chase bonus. **Free drive** starts without police. Redline and Chain reactor keep their race gates and timers.

Tap **Free drive** to start on the west side of Sandstorm. The mint arrows trace a [3.49 km loop](Ember-Basin-Loop.jpg) through all three areas. You can leave the road, fly, use the mill shortcut or turn back. The guide picks up the route again wherever you rejoin it. Police, damage, freight and weather carry across the whole basin.

Tap the minimap or press **G** to pause and check your position, the train, the dust front and the three numbered landmarks. Drive or fly within 26 m of each marker to check it off for this drive. Choose **Hide route** to explore without arrows. **Resume drive** keeps your position. Starting another event or resetting your car starts a new session.

| Area | What to try |
| --- | --- |
| [Canyon Valley](Ember-Canyon-Valley.jpg) | Cross the south bridge by the water tower. Turn north under the freight line, then follow the gravel bends and return across the north bridge. |
| [Sandstorm](Ember-Sandstorm.jpg) | Follow the train through the settlement. Watch the orange band on the radar as the storm catches up to the wagons. Flying above the dust improves visibility. |
| [Rockfall Pass](Ember-Rockfall-Pass.jpg) | Pass the eastern railway tunnel and follow the cliff road. Four new rockfall sites are marked with yellow signs. The train uses the tunnels. Cars use the roads beneath the tracks. |

The loop uses both river bridges and returns along the western highway. Steering off the rim can send you into the river. Wait for a tow or use the tow control to return to the road. A river plunge ends a Vault Run. During the heist, grab a wagon before the train enters the eastern tunnel.

Run `node tools/test-basin.mjs` on Node 24 to check route connections, train timing and bridge clearance.

[Freight pass screenshot](Ember-Basin-Highway.jpg) · [Canyon escape screenshot](Ember-Basin-Chase.jpg)

- Watch the yellow warning diamonds at eleven unstable road cuts. Approaching at speed can dislodge stone. Pulse, exploding power cells and heavy strikes can also start slides. An orange radar marker shows an active fall. Pulse again after cooldown to throw debris clear.
- Dust shortens police sight range. Crossing loose sand costs speed and lateral grip. The diagonal shortcut has a paved surface. A moving sandstorm crosses the map and thins above the ground.
- Cruisers take different lines through bends. At high heat, watch for stationary or rolling blocks. Pass along the far side shown on the police display. Five-star spike strips can cover part of that lane. Aim for the outer edge or clear a nearby strip with Pulse.
- Free Drive and Canyon escape include the slides and sandstorm. The timed races skip these hazards. The freight train, trestle, canyon walls and wind farm are present in both modes. Main cliffs use sampled convex hulls. Small plants and some secondary outcrops are scenery.

### Free Drive discoveries

Select **Free drive** in World Tour and follow the pink radar marks. Each of the 15 challenges pays 180 CR once per save, for a total of 2,700 CR. The check mark in World Tour records the clear. Partial progress resets when you leave or restart. Races use their own gates, handling and rewards.

| World | What to try |
| --- | --- |
| Neon City | Hold 130 km/h through both cameras on Tideway Quay. |
| Ember Basin | Keep 90 km/h through the moving dust column and correct for crosswind. |
| Aurora Pass | Leave the road for the central ice lake and accumulate two seconds of drifting. |
| Torii Vale | Thread three pink circles to light the lanterns and top up nitro. |
| Sunken Court | Cross the shallow water at 55–100 km/h without boost. Expect extra drag. |
| Redwood Run | Weave through all three glowing swarms. |
| Magma Core | Enter a vent in flight below 60 m to catch an updraft. |
| Prism Hollow | Trigger Pulse within 35 m of the paired crystals for a dash. |
| Storm Forge | Arrive while the arc is blue for a full nitro charge. |
| Luna Base | Fold your wings and descend into the 5–18 m zone over a beacon. Reopen promptly. |
| Mars Colony | Boost through a launch site to send up a rocket. |
| Halo Station | Fly through both portals at 42 m for a slingshot. |
| Lumen Reef | Fly at 30–54 m and spend two seconds with the moving shoal. |
| Candy Circuit | Aim for the striped spring at 80 km/h or faster to launch into flight. |
| Midnight Grid | Cross both laser beams in order within four seconds. |

### Choose a region

| Region | Open immediately | Buy with driving credits | Buy with driving credits |
| --- | --- | --- | --- |
| Origins | Neon City | Ember Basin · 450 CR | Aurora Pass · 850 CR |
| Wilds | Torii Vale | Sunken Court · 650 CR | Redwood Run · 950 CR |
| Rift | Magma Core | Prism Hollow · 800 CR | Storm Forge · 1,150 CR |
| Orbit | Luna Base | Mars Colony · 900 CR | Halo Station · 1,350 CR |
| Dreams | Lumen Reef | Candy Circuit · 950 CR | Midnight Grid · 1,500 CR |

Tap the region, select a card and choose Free drive or a race. Unlocking a paid map takes two taps to confirm the credit price. You can explore the four new regions in any order. Win a new world's forward race to unlock the reverse pursuit on that course. Earn Supernova paint and a one-time 3,000 CR reward for all 30 wins.

- **Free flight** — Launch with Fly or F. Follow the gold marker on the minimap and match the displayed altitude. Three gold rings per new map give 75, 75 and 200 CR in collection order. They stay collected on this save. The Moon and Mars have slower falls with folded wings.
- **Road pads** — Hold gas on gold arrows for extra thrust. Blue jams pursuit for four seconds. Mint restores nitro and 15 hull. Orange blasts nearby power cells. Each pad takes eight seconds to recharge.
- **Progress** — Aftershock saves retain original race times, cars, upgrades, credits and championship rewards. Browser storage is specific to your browser and file location. Android saves are specific to each installation. Install the new offline APK over the previous offline APK to keep that save.
- **World design** — Each new world is a compact, stylised 3D driving and flying area with a distinct circuit, shortcut, sky, scenery and handling. The terrain is level. Landmarks use simplified collision shapes and some scenery is decorative. Volcanic lift and reef currents are local effects. There is no full fluid simulation. Each world loads on selection.

### Origins

1. Hold gas to start **First light**. Aim for the floating diamonds. Every centre hit tops up nitro and pays 20 CR on completion. Three in a row repair 14 hull and take 1.5 seconds off the clock.
2. Use **Pulse** alongside buildings on **Power cut**. Take down two towers and finish the gate sequence. The first two wins cover the 450 CR needed for Ember Basin.
3. Select the desert map and confirm the unlock. Drive **Redline**, then take the reverse route under pursuit in **Chain reactor**. Hit the orange cells in pairs or detonate them with Pulse. Green supply drops repair damage and restore fuel.
4. Spend 850 earned CR to open **Aurora Pass**. Brake early in **Polar drift**. In **Last signal**, trigger eight cells and pass all twelve gates while surviving the five-star chase.
5. Clear the six Origins races for Comet paint and the Elite toggle. Elite adds police heat, cuts the time limit by 32% and pays an extra 250 CR per win. You can replay for medals, better times and more credits.

The Workshop adds three levels each of Pulse coil, air jets, capacitor, tyres, field kit and tuner for all cars. Motor, boost tank and armour remain in the pit stop. The new tracks are compact free-roam circuits with off-road shortcuts and flying enabled outside races. Pedestrians and civilian traffic stay in the main city. The snow course uses stylised geometry, static rock obstacles and simplified tree collisions.

Run `node tools/test-discoveries.cjs` on the dev server to check challenge conditions, first clears, repeats, reload and driving. Run `node tools/test-realms.cjs --offline` to travel across all 15 destinations with an isolated Aftershock save and check reloading. Run `node tools/test-sky.cjs` with the dev server to check all 36 ring rewards and road pads. These scripts require Playwright and Chrome as described under Development.

Run `node tools/test-worlds.cjs` to check unlocks, rewards, failure, retry and save persistence. Run `node tools/test-circuits.cjs` to drive the 28 circuit races with scripted steering and the actual physics. Both use the browser setup under Development. The source archive includes the game and source, with older gallery images, recordings and Android packages distributed separately.

Run `node tools/test-offline-reward.cjs` against the bundled HTML to verify the World Tour payout, duplicate callback handling, reload and purchase with a simulated ad bridge.

## Crosswalk

In free drive, pedestrians can step around a parked car or dodge an approaching car. A collision causes a stumble or a fall followed by recovery. The animation uses speed and direction, with a short cooldown for each person. Pedestrians react to the player’s car in forward and reverse. A car flying above head height clears them.

An impact slows the car and alerts police. The wanted display shows **Pedestrian hit**. A stronger hit raises the wanted level faster. These collisions add no credits or combo points. Career events, Overdrive and Impact Lab exclude pedestrian collisions.

Run `node tools/test-sidewalk.mjs` under Node 24 to check the swept collision and reaction timing. With Chrome, Playwright and Vite running on port 5196, run `node tools/test-crowd.cjs` to check driving, police dispatch, rewards and reset.

## Breakpoint

Try a shopfront in free drive. An angled scrape can crack a window and turn the car along the building. A direct hit above about 29 km/h can knock out a display pane. Aim between the corner supports. The car can travel another 2.2 metres before the interior wall stops it. Broken windows stay open when you leave a block and return.

The new tower windows simulate room depth using a shader. The shops have real recessed bays, lit signs and reflective glass. Their back walls use images. Upper floor impacts can crack glass and damage the car. Repeated heavy impacts, Bastion’s Guard and Pulse can still bring down a tower. The collapse is a staged animation with physical debris.

**Breakpoint.webm** is a silent slow-motion capture from the game using a scripted camera. The Kestrel struck the glass at 72 km/h and hit the inner wall at 62 km/h. The speed in the crash notification measures how fast the car moved into the wall.

Run `node tools/test-frontage.cjs` with Playwright, Chrome and the Vite server on port 5196. Add `--capture` to save the scripted views in the operating system’s temporary directory. The test checks head-on, glancing, airborne, boosted and Guard impacts and verifies that resetting repairs the city.

## Tideline

Take the Kestrel down the wet waterfront road and brake to light up the rear blades. Tap **Fly** to deploy the two wing fans. The dashboard shows speed, gear, hull and nitro together. Breakpoint-Shops.jpg, Breakpoint-Impact.jpg and Breakpoint-Towers.jpg show the game in a mobile browser viewport.

Fly low alongside the orange cranes. A fast hit on a support can damage the car and topple the crane into the harbour. You can also fire **Pulse** close to the structure. The beams have collision shapes while standing. The fall and splash are animated. Reset the city to rebuild the docks.

Run `node tools/test-tideline.cjs` with Playwright and Chrome installed and the dev server on port 5196 to check the starting location, crane impact, reset and Pulse.

## Overdrive

Tap **Overdrive** when parked at the start or open it from **Pause** anywhere. On a keyboard, press **O**. Choose a route and hold the accelerator to start the 60-second clock. Starting a route resets the current event, vehicle position and city. Closing the picker without starting a run returns you to where you were.

- **Mirage** has eight gates and four stunt ramps. Stay on the right for takeoff and hold Drift at the lip for an extra spin.
- **Lockdown** has ten gates and an escalating pursuit. Dodge the rolling blocks and use Pulse to clear spikes. Getting busted ends the run.
- **Airwave** has nine flight rings. Use + and − or E and Q to follow the height targets.

The cyan gate counts as a hit. The gold zone adds 36 nitro and more points. Gates, clean landings, drifts, close passes, takedowns, police escapes and sky cells build a seven-second chain up to 5×. Hard hits and misses reset it. The orange radar dot points to the next gate. Lane assist helps straighten the car after steering on these routes.

Cross the finish within 60 seconds with six hits for Bronze. For Silver, miss at most one gate and hit three gold zones. For Gold, hit every gate and at least five gold zones. Each new medal tier pays 100 CR once per route, plus up to 210 CR per qualifying run based on score. A finish adds 20 points per full second remaining. On a failed run you keep ordinary driving rewards.

Earn a medal on all three routes to unlock Plasma lime paint. Earn Gold on all three for Nova pink. Cycle through **Paint** in the pit stop to equip them. Your best score per route saves locally with a non-colliding ghost. On retries the split compares your position to the ghost at the same elapsed time. **Retry** restarts immediately. **Free drive** returns you to Kasumi Centre.

## Mobile performance update

Tap **Pause → Graphics** to cycle Low, Medium, High and Ultra. The setting is saved locally. On phones, Low caps resolution most aggressively. Medium is the default and adjusts resolution after repeated slow frames. At the lowest resolution it also shortens the detail range and skips projected shadows. Both target 30 FPS. High and Ultra allow up to 60 FPS and add post-processing. Full car and water reflections are limited on phones. Pause after at least five seconds of uninterrupted driving to see the most recent completed FPS sample. Use Low on a phone that stutters.

The original atlas sources remain in src. With cwebp installed, run `node tools/compress-atlases.mjs` and `node tools/asphalt.mjs` to regenerate the WebP textures. Normal builds use the supplied WebP files directly.

This update keeps the offline Android package ID and local signing key. Install over the previous offline APK to retain local progress. The first load prepares shaders and textures before driving. To disable intentional slow motion on hits and jumps, turn off Action Cam from Pause.

## Manhunt · ad-free Android build

**Neon-City-Disaster-No-Ads.apk** and **Neon-City.apk** are identical local test builds with no network permission or ad SDK. They use the offline app ID. They can install alongside the test-ad app, which has separate saves.

- **Pause → ★★★★★ Manhunt** or **P** starts a five-star pursuit. This resets the city and the current event. Accelerate immediately. At three stars or above, patrols split into lanes and try to hit your rear quarter. Watch for **PIT LEFT** or **PIT RIGHT**. Dodge before they touch you, use Pulse or countersteer after the hit.
- Rolling roadblocks brake as you approach. Pass on the open side. At higher levels patrols alternate moving blocks with stationary barricades. A five-star stationary block also has spikes.
- **Drift** by steering into a turn at speed, tapping Drift or Space and applying throttle. Ease off the handbrake and steer against the slide to catch it. The camera follows the path of travel, tyre noise and spray build with slip, and credits depend on the measured angle. The handling is still arcade-assisted.
- **Pause → Action cam** controls the brief slow-motion moves for hard impacts, takedowns and jumps in free drive with the chase camera. The setting persists locally. Reduced motion turns it off. The Impact Lab replay also eases through the moment of impact.
- **Manhunt.webm** is a silent, fixed-step preview of the in-game camera. It shows a barrel roll, drift and five-star pursuit with Pulse. The three clips use scripted inputs and staging.

## Mirage Mile

Choose **Pause → Stunts** or press **J**. Fast travel ends the current event, resets the city and forfeits any pursuit bonus. Follow the colored radar arrows down the right side of the avenue. Hold gas and reach at least 75 km/h at the lip. The cyan, amber, pink and green ramps trigger a barrel roll, backflip, flat spin and corkscrew. Hold **Drift** or **Space** at takeoff for an extra 360°. Steering sets the launch path before the jump. The arcade flight path and trick rotation are assisted. The wings stay closed until the landing.

Chain all four clean landings in order for **350 CR** or **470 CR** with all four extra spins. A clean landing restores 24 nitro points. Impacts, misses and long gaps break the chain. Your best time from the first launch to the fourth landing saves locally. Tap the Mirage Mile card or press Enter in the stunt district to retry. Press V to run a career event.

The new midway features a moving Ferris wheel, illuminated gates, glass hotels and neighborhood rooftops. High and Ultra add horizontal light scatter, color grading and edge blur at speed. Reduced motion disables the extra jump camera roll, zoom and speed blur. **Mirage-Mile.webm** shows the four jumps captured in the actual game with scripted cameras and a fixed time step, without sound.

**Neon-City-Test-Ads.apk** is the 1.9.0 Android test build with optional rewarded ads. Stunts and World Tour finishes qualify for one optional bonus through Pause. The largest unclaimed offer is kept. It uses Google demo IDs and generates no revenue. Read [REWARDED-ADS.md](REWARDED-ADS.md) for Android testing and the remaining steps to go live.

## Skyfall

Watch **Skyfall.webm** for a silent preview of all three cars captured in the game with scripted cameras and fixed time steps.

Open **Pause → Garage** to rotate the cars, compare ratings and buy or equip a model. To earn the first car, win a career event for the first time. Drifts, close passes, collecting sky cells and escaping police also pay credits. The game stores your purchases, current model and upgrades locally when storage is available. The browser and APK keep separate saves.

| Model | Price | Free drive ability |
| --- | ---: | --- |
| Kestrel | Included | Balanced chassis with Pulse and folding wings |
| Vanta R | 550 CR | Surge launches the car for three seconds without spending nitro |
| Bastion | 950 CR | Guard reduces impact damage, increases ramming power and counters spikes for five seconds |
| Spectre | 1,450 CR | Jam interrupts police tracking for five seconds. Use the time to turn out of sight |

- Use **T** or the named ability button in free drive. Pulse stays available on every car. Swapping cancels an active ability and keeps its cooldown. The models share a flight chassis and collision shape. Each has its own body panels, factory finish and tuning. Career runs use standard handling with your existing upgrades.
- In free flight, climb higher than five metres and tap **Fold** or press **Z**. Your car falls with its forward momentum. Tap **Open** or press **Z** again to pull up. Drop into open water to sink. Near the island and shallow terrain the wings reopen automatically.
- A vertical impact at 20 m/s or faster sends a shockwave across the impact surface. Try dropping from the default hover at Kasumi Centre. A bigger fall can damage buildings and scatter traffic farther away. The impact also costs hull strength.
- Hold the mirror button or **L** during a chase for the rear camera. Patrols brake, flank, search the last known position and try to box you in. Sound on gives directional sirens. At five stars, look for the red spikes ahead of the blockade. Take the open outside lane, fly over them, use Guard or hit Pulse within 39 metres. Spikes slow the car and pull the steering for four seconds. Repair clears the effect.

## High Tide

Watch **High-Tide.webm** for a silent in-engine preview of the lighthouse, a bridge crash and a tower collapse. It uses a scripted camera and fixed time steps.

- Open the map with **G** or tap the radar and choose **Bay Bridge**. In free drive, accelerate along the bridge, then turn sharply toward the open water. A hard sideways impact can tear out sections of the barrier. Glancing hits and the portions over land stay solid.
- For a controlled dive, take off with **F** or **FLY** and head away from the bridge. When the button changes to **DIVE**, tap it or press **F** again. The car falls, hits the waves, bobs and floods. Tap **Tow now** or press **R** to recover early. Automatic towing kicks in about five seconds after splashdown. Towing preserves ruins, broken barriers and the wanted level. Career events disable dives and barrier breaks.
- Fly around **Beacon Point** for a close look at the rotating lantern, gallery, wet stone and coastal scrub. Moving clouds respond to the weather in both graphics presets.
- Watch the towers lean toward the damaged side, split along column lines and vent dust as floors land. Some heavy fragments can scatter street furniture and shove cars.

## Free drive and demolition

- Tap the orange **Pulse** button or press **B**. A shockwave hits nearby buildings, traffic and street objects. Try it parked at Kasumi Centre in chase view to see the collapse from the side. Driving or dragging the view returns control immediately. Enable sound for the low rumble and the impacts of falling floors. It takes five seconds to recharge. Try it under an elevated track and fly through the opening.
- Strike the same building repeatedly or use Bastion’s Guard to break through the structure. Glancing impacts do less structural damage. Once a tower falls, its footprint becomes a shortcut. You can also hit towers in flight. Watch your hull and use **Repair** or **X**.
- Start a chase by causing damage. More destruction raises the wanted level from one to five stars. Patrols get faster, search farther and follow your route into the air. At four stars and above, look out for roadblocks on long straight streets.
- Keep moving to avoid arrest. Break sight around corners or open a gap. When the escape countdown ends, you bank the credits shown on the HUD. If police hold you at low speed until the arrest meter fills, you lose that bonus. Earned credits and upgrades stay with you. Check the pit stop for the highest wanted level escaped.
- Destruction persists as you drive, including after arrest or escape. Reset, fast travel, starting an event or reloading restores the city and ends the chase without a payout. Traffic is recycled. Career runs use fixed structures and separate event rules.

Tap the minimap or press **G** to travel. Explore the cargo yards and mill stacks at **Foundry Works**, glass spires and neon plazas at **Hikari Heights**, lanterns and tiled roofs at **Akari Market**, or palms and terraced apartments at **Shiosai Beach**. The other stops are **Tideway Quay**, **Kasumi Centre**, **Bay Bridge**, **Beacon Point** and **North Causeway**.

## Impact Tour

Tap the **Neon City** logo, press V or open **Career** from the pit stop. Choose any event and tap **Start run**. The results screen offers a retry, the next uncleared challenge, career selection and free drive. There are nine events and 27 stars. Faster times earn better medals in races and deliveries. Speed Trap and Impact Lab reward higher speeds. Evading capture in Hot Pursuit earns gold. Win all nine events for 1,500 extra credits and **Champion gold** in the Paint menu. The game saves your selected paint, graphics and lane assist on this device when storage is available.

**Impact Lab** is a closed stunt course. Hold the accelerator through three glass panels and hit the target building at 190 km/h or faster within 24 seconds. Hold boost for a faster impact. A wreck at the target still counts. Tap **Watch replay** after a tower hit to see the final approach and impact from a trackside camera. The replay uses a short in-memory recording of the vehicle movement. Particles are generated again. Replays grant no additional credits.

## Meridian Tide

Travel to Bay Bridge and tap **FLY**. Look across the water south of Beacon Point for the two-deck passenger ferry. On desktop at High and Ultra, the water captures nearby buildings, bridge supports, the ferry and the lighthouse. Waves distort the reflections. Switch to Low to skip this extra camera pass.

This browser project and its APK use Three.js and Rapier. The separate NeonUnity source preview shares the original art, road and vehicle geometry. Its controls and rendering are implemented in Unity. The Unity preview uses a previous snapshot of the world and predates the Impact Tour and Citywide Chaos updates. The optional tools/export.cjs script regenerates Unity resources as described in that project.

## Weather and street life

Pause to change **Weather**. Auto cycles through showers, monsoon, sea fog and clear weather. Tap to select an individual condition and keep it until you change the setting or reload. **Time** jumps to the next phase of the day. Dawn, day, dusk and night each have different skies and lighting. The clock continues to run. Changes to rain and visibility take a few seconds. Roads stay wet for a while after the rain.

Choose the cockpit camera in the rain to see beads on the windshield and a moving wiper. Unmute to hear rain and delayed thunder. Monsoon includes occasional lightning flashes. The game suppresses them when the browser reports a preference for reduced motion.

Watch the station clock advance with the game clock, look for lanterns and drifting blossoms along the shopping street, and watch traffic queue at the lights. Wet pavement reduces braking and cornering grip, especially at speed. The rear wing adjusts with speed and braking. The bridge overlooks the waterfront and is a good place to compare weather settings. Cinematic graphics add sun shadows on the road, changing street reflections on the car, a moving cloud layer, bloom and color grading. If play feels slow, choose **Graphics / Performance** in the pause menu to skip these effects and lower the resolution cap.

## Free flight

Tap **FLY** on an open road to deploy wings and climb to 128 m over the bay or 42 m over the city. Hold the accelerator to fly forward. Steer even while hovering. Hold **+** or **−** to change altitude, then release to hover at that height. The flight ceiling is 235 m. Descend over an open street with **LAND**. Avoid the elevated rail, tunnels and towers. Street events lock flight.

## Crash damage and garage

Impacts crumple and darken panels near the contact point. Hard hits can fold the hood, bend wheels and twist a deployed wing. Storefronts and tower faces can crack and throw glass. Career events keep the structures solid. Cracks stay in the world until reset, fast travel or a new run, with a limit of 20 recent marks. At 32% damage the car starts smoking. Acceleration drops as hull strength falls. At zero hull the car is disabled. Use **Repair** in free drive or **Repair & reset** from the pit stop to return to spawn. Resetting ends the current event.

Earn credits for sustained drifts, close passes, collecting cyan sky cells and winning events. Sky cells also refill nitro. They respawn when the game reloads. Pause to spend credits on the motor, boost tank or armour. Each has three levels. Credits, upgrades and event records are saved in local storage when available.

### City controls

| Input | Action |
| --- | --- |
| W or ↑ | Accelerate |
| S or ↓ | Brake, then reverse |
| A / D or ← / → | Steer |
| Space | Drift while turning |
| Shift | Boost while moving forward |
| F | Take off or land |
| E / Q | Climb / descend |
| P | Start a five-star Manhunt |
| U | World Tour and Workshop |
| J | Travel to Mirage Mile for stunts |
| B | Pulse in free drive |
| T | Use the equipped car’s ability |
| Z | Fold or reopen wings in free flight |
| L | Hold for a rear view during pursuit |
| X | Repair in free drive |
| C | Cycle chase, cockpit, cinematic, wide and hood views |
| M | Enable or mute engine audio |
| Enter | Start or cancel the selected event |
| Esc | Pause, choose an event, change paint, camera, time or weather |
| G | Open or close the travel map |
| V | Open career and select an event |
| H | Hide or restore the instruments for photos |
| R | Cancel event, repair and return to the bridge or city start |

On touch screens hold the arrows to drive and tap the event name to start. Drag the scenery to orbit the car. Tap pause to change settings, turn off lane assist or hide the instruments. Tap again to restore them. Audio starts muted.

### City events

Tap the event name to start. Open Career to select another challenge. Starting an event resets the car and moves you to the start.

- **Impact Lab** — Smash the three glass gates, then hit the tower. Aim for 265 km/h to earn gold.
- **Skybreak** — Reach the launch point at 150 km/h or faster. The wings open automatically. Fly through rings at 42, 66, 42 and 42 m. Pass the last ring at 210 km/h or faster within 50 seconds.
- **Last Express** — Make three stops in 55 seconds. Drive straight and brake when the orange prompt appears. The cyan zone turns green when you are inside. Hold the brake until the pickup registers, then release it and accelerate. If you pass a zone, reverse back into it. Each stop refills nitro.
- **Beacon Run** — Clear ten checkpoints around the island in 95 seconds. Lane assist follows the bends when you let go of the steering controls. The bridge closes to traffic during this race.
- **Air Mail** — Pick up the parcel and deliver it within 105 seconds. Keep accelerating. The car takes off after pickup and helps steer toward the gates. Adjust your altitude with the plus and minus buttons. Fly at 128 m, drop to 95 m for two gates, then return to 128 m. The car lands automatically after the last ring. Drive through the delivery marker.
- **Midnight Run** — Beat the violet coupe through five gates. Slow down before each turn. Follow the orange line on the radar.
- **Speed Trap** — Cross the gate 800 metres ahead at 240 km/h or more. Save boost for the last few seconds.
- **Hot Pursuit** — Avoid arrest for 45 seconds. Another patrol joins every 15 seconds.
- **Skyline Relay** — Cross six gates in 60 seconds. The first pair are at 42 m, the next at 66 m, and the final pair at 42 m. Watch the altitude beside the diamond.

## Stormline · Caldera Coast

Choose **Switch to Stormline** at the pit stop. Changing mode abandons an active event.

Race the Kestrel across three broken bridge spans. Tap GO to accelerate automatically. Hold the lightning button to boost. Use the arrows to steer and the brake pedal to slow down. The car follows the course heading. You control lateral movement on the road and in the air. The wings deploy automatically.

Each of 18 rings restores energy and cuts half a second from the final time. Near misses also recharge boost. Finish the course to save a timed ghost locally, then replay to race it. Storage availability depends on browser settings. Pause to change paint, graphics or game mode. Adaptive mode reduces render resolution if the frame rate drops.

On a keyboard use W to start, A and D to steer, S to brake and Shift to boost. R resets, Esc pauses.

## Development

The game runs on Three.js, WebGL2, TypeScript and Rapier. Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Open the local URL printed by Vite. Run `npm run bundle` to type-check, build the static site in dist and regenerate the offline HTML. Serve dist over HTTP for phone testing. The offline HTML embeds the scripts, fonts and third-party notices.

Run `bash android/build.sh` after bundling to package the HTML using JDK 21, Android SDK platform 36, Build Tools 36.0.0 and zip. Set ANDROID_HOME if needed. This creates a local test keystore under android. That key is excluded from the distribution. A separately signed APK cannot update the included test APK in place.

For browser regression tests, install Playwright locally with `npm install --no-save --package-lock=false playwright` and use Chrome. Start Vite with `npm run dev -- --port 5196 --strictPort` then run `node tools/test-tour.cjs` from a second terminal for a fixed-step drive through the nine events. After bundling, run `node tools/test-tour.cjs --offline` to exercise the offline touch controls, replay, retry and saved record in a clean profile. Run `node tools/test-chaos.cjs` to check ramming, rail removal, flight, arrest, escape, max heat, roadblocks and career isolation. Pass `--offline` for the touch controls and district travel checks. Run `node tools/test-tide.cjs` for a bridge breach, sinking, recovery, flight and career isolation. Pass `--offline` to `test-tide.cjs` to try the flight, dive and tow controls through touch input.

Run `node tools/test-mirage.cjs` with Vite on 5196 to verify all four jumps, failed takeoff, chain payouts, personal best, ad skips, duplicate callbacks and persistence. The native SDK is simulated for this browser test.

- src/mirage.ts draws the midway, src/stunts.ts controls jumps and src/rewards.ts connects the pause menu to the optional Android rewarded ads build.
- src/career.ts and src/tour.ts define medal targets, event selection and results.
- src/demolition.ts manages destroyed lots, cladding, dust and sparks. src/collapse.ts animates floors, columns and windows and builds persistent rubble. src/debris.ts manages loose Rapier bodies. src/pursuit.ts manages the wanted level, patrol route, roadblocks and escape rewards.
- src/impact-lab.ts builds the test course. src/fracture.ts manages the pool of glass shards and impact marks. src/replay.ts records a rolling clip and renders the replay.
- src/entry.ts selects the mode at launch.
- src/storm.ts handles mobile input, the time trial, traffic, cameras and audio.
- src/coast.ts builds the road, water, sky, rings and bridges. The sky and distant islands use an AI-generated panorama in src/horizon.png.
- src/vehicle.ts models the Kestrel, wheels, turbine and wings.
- src/ghost.ts records the fastest run at five-metre intervals.
- src/car.ts builds vehicle geometry, paint and lighting details.
- src/city.ts and src/blocks.ts place buildings and collision shapes using a common 160 m grid. The storefronts, glass facades and distant skyline use AI-generated textures in retail.png, towers.png and skyline.png.
- src/kasumi.ts builds the station, clock, train, towers and lanterns. src/signals.ts keeps street signals and AI traffic in sync.
- src/greenery.ts handles tree motion and petals. The cherry tree texture in sakura.png is AI-generated.
- src/lighting.ts projects shadows onto roads and captures the city for car reflections. src/atmosphere.ts shades the moving clouds.
- src/crash.ts deforms the car mesh and simulates debris, smoke and sparks. src/trails.ts draws spray and exhaust.
- src/skills.ts and src/garage.ts handle skill rewards and saving upgrades.
- src/geography.ts defines the coastal road used by the renderer, steering, traffic and physics. src/atlas.ts draws the travel map.
- src/bay.ts builds the island, cable bridges, port, water and lighthouse. The distant sky and mountains in bay.png and palm texture in palm.png are AI-generated.
- src/tide.ts renders the harbour reflections and animates the passenger ferry and its wake.
- src/sky-wrap.ts keeps panorama sampling continuous through a full camera rotation, including the water reflections.
- src/climate.ts drives weather transitions, sky sampling, visibility and rain audio. src/rain.ts renders the rain, glass and wiper. The new sky and residential facade textures in atmosphere.png and apartments.png are AI-generated.
- src/crowd.ts animates instanced pedestrians. src/beams.ts draws traffic light pools and spray. src/finishes.ts adds materials for concrete, glass and wet car paint. src/optics.ts handles bloom and the final color pass.
- src/scene.ts renders the sky, rain and a second camera pass for wet asphalt.
- src/handling.ts controls yaw and lateral grip. src/action-camera.ts handles time ramps and framing. src/pursuit.ts manages roadblocks and flanking units.
- src/drive.ts runs fixed-step Rapier collisions and custom vehicle handling.
- src/events.ts manages routes, opponents and event results.
- src/hud.ts draws navigation and instruments.
- src/main.ts binds controls, cameras, settings, audio and the game loop.

## Prototype limits

Both modes have arcade handling. Stormline is a 3 km time trial with assisted steering and scripted altitude over the water. Neon City has a 3,968 m square world boundary. The city grid occupies the west and the bay occupies the east. Roads along the causeway are level. The city repeats some blocks and uses simple traffic. Distant mountains are scenery. City collisions use simplified volumes for the chassis, road traffic, towers and elevated structures. Fully deployed wings have simplified box colliders. Roads, bridge decks, island terrain, the lighthouse, the ferry, pedestrians and some decorations remain intact. Aerial vehicles and street objects use simplified proximity tests. Building failure uses a staged animation with gravity-based timing. Rapier simulates up to 72 loose pieces of concrete and metal. Rubble piles have simplified solid cores and the finer chips, glass and dust are visual effects. Failure uses arcade damage thresholds. Water impacts use a separate buoyancy and drag model with a timed tow. Patrols steer toward waypoints, check sight lines and avoid traffic using approximations. They use kinematic colliders and can still clip obstacles or one another in tight spaces. Damage is a mesh deformation effect. Wet grip follows a global road wetness value. Individual puddles have no separate physics. Pedestrian motion is procedural and some sidewalk paths intersect props. The sky uses panoramas and animated shaders. Streetlight pools and headlight scatter are approximations. The ferry is scenery and has no collision hull. Stormline retains its separate renderer. Performance depends on GPU and WebView support. The APK has been packaged and signature-checked but has not been tested on physical hardware.
