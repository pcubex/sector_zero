// ------------------------------------------------------------------
// Localisation (EN / UK)
//
// - `en` is the source of truth; `uk` must define every key (checked by tsc).
// - Plural forms use the suffixes _one / _few / _many / _other and are read with tn().
// - Static markup uses data-i18n, data-i18n-title and data-i18n-aria attributes.
// ------------------------------------------------------------------

export type Lang = 'en' | 'uk';
export const LANGS: readonly Lang[] = ['en', 'uk'];
export const LANG_KEY = 'sector_zero_lang_v1';

const en = {
  // ---- static markup
  'app.title': 'Sector Zero',
  'hud.wave': 'WAVE',
  'hud.wave.tip': 'Current Wave',
  'hud.lives.tip': 'Outpost Integrity',
  'hud.gold.tip': 'Requisition Credits',
  'btn.speed.aria': 'Toggle Game Speed',
  'btn.speed.tip': 'Toggle 1x / 2x / 3x Speed',
  'btn.sound': 'Toggle Sound',
  'btn.pause': 'Pause',
  'btn.pause.aria': 'Pause Mission',
  'btn.undo': 'UNDO',
  'btn.undo.aria': 'Undo last drop pod',
  'btn.cancelAuto.aria': 'Cancel Auto-Wave countdown',
  'hud.path': 'Path: {n}',
  'hud.autowave': 'AUTO',
  'hud.autowave.aria': 'Toggle Auto-Wave',
  'canvas.aria': 'Outpost Tactical Grid',
  'dock.fuse': 'TECH FUSE',
  'drawer.title': 'TECH FUSION ARMORY',
  'drawer.sub': 'Upgrade a Tier 1 turret; partner converts into a Barricade',
  'drawer.close': 'Close Tech Fusion Drawer',
  'drawer.ready': '{n} READY',
  'sector.aria': 'Sector Command',
  'brand.sub': 'Colonial Outpost Defense vs. Xenos Swarms',
  'deploy.tag': 'DEPLOY ›',
  'endless.title': 'ENDLESS BREACH',
  'pause.title': 'MISSION PAUSED',
  'pause.sub': 'Tactical state auto-saves after every drop phase and wave clear.',
  'pause.resume': 'RESUME',
  'pause.restart': 'RESTART SECTOR',
  'pause.menu': 'MAIN MENU',
  'btn.sectors': 'SECTORS',
  'btn.back': '‹ BACK',
  'victory.title': 'SECTOR SECURED',
  'victory.stars.aria': 'Stars Earned',
  'stat.lives': 'LIVES LEFT',
  'stat.kills': 'XENOS SLAIN',
  'stat.waves': 'WAVES',
  'stat.best': 'BEST WAVE',
  'summary.mvp': 'MVP TURRET',
  'summary.mvpNone': 'No combat data',
  'summary.mvpStats': '{dmg} DMG · {kills} kills',
  'summary.maze': 'MAZE',
  'summary.fusions': 'FUSIONS',
  'summary.totalDmg': 'TOTAL DMG',
  'gameover.title': 'BASE BREACHED',
  'gameover.sub':
    'Xenos overran the reactor blast door. Adjust barricade chokepoints and fuse earlier.',
  'gameover.retry': 'RETRY SECTOR',
  'lang.name': 'EN',
  'lang.tip': 'Language',

  // ---- main menu
  'menu.aria': 'Main Menu',
  'menu.badge': 'TACTICAL DEFENSE · v2.11',
  'menu.tagline': 'Fortify 15 colonial sectors against ground & aerial Xenos swarms.',
  'menu.play': 'PLAY CAMPAIGN',
  'menu.continue': 'CONTINUE MISSION',
  'menu.sectors': 'SECTORS (15)',
  'menu.lab': 'COMMAND LAB',
  'menu.contracts': 'CONTRACTS',
  'menu.codex': 'CODEX / ARMORY',
  'menu.settings': 'SETTINGS',
  'menu.endless': 'ENDLESS BREACH',
  'menu.footer': 'OFFLINE PWA · AUTO-SAVE ENABLED',
  'cloud.footer.syncing': 'TELEGRAM CLOUD · SYNCING…',
  'cloud.footer.synced': 'TELEGRAM CLOUD · SYNCED',
  'cloud.footer.offline': 'LOCAL SAVE · CLOUD OFFLINE',

  // ---- difficulty modes
  'diff.label': 'DIFFICULTY',
  'diff.normal': 'NORMAL',
  'diff.hard': 'HARD',
  'diff.insane': 'INSANE',
  'diff.normal.desc': '1.0× HP · 20 Lives',
  'diff.hard.desc': '1.4× HP · +12% SPD · -15% Clear Gold',
  'diff.insane.desc': '1.9× HP · +20% SPD · -25% Gold · 10 Lives',

  // ---- orbital modules
  'ability.loadout': 'ORBITAL MODULES (2/4)',
  'ability.slotHint': 'Q & E slots',
  'ability.hud.aria': 'Activate {name}',
  'ability.cd': '{name} {n}s',
  'ability.active': '{name} {n}s!',
  'ability.emp.name': 'EMP Pulse',
  'ability.emp.short': 'EMP',
  'ability.emp.desc': 'Freezes & shocks all Xenos (scales with EMP Lab).',
  'ability.overclock.name': 'Overclock',
  'ability.overclock.short': 'OVRCLK',
  'ability.overclock.desc': '+50% turret fire rate for 6s.',
  'ability.supply_drop.name': 'Supply Drop',
  'ability.supply_drop.short': 'SUPPLY',
  'ability.supply_drop.desc': '+25g in build / +20g in combat.',
  'ability.aegis_pulse.name': 'Aegis Pulse',
  'ability.aegis_pulse.short': 'AEGIS',
  'ability.aegis_pulse.desc': 'Base shield absorbs up to 3 life loss (12s).',

  // ---- desktop sidebar
  'sidebar.aria': 'Tactical Sidebar',
  'sidebar.inspector': 'INSPECTOR',
  'sidebar.fusions': 'TECH FUSIONS',
  'sidebar.directives': 'DIRECTIVES',
  'sidebar.hotkeys': 'Space Wave/Pause · 1-3 Spd · Z Undo · Q/E Mods',

  // ---- daily sector
  'daily.title': 'Daily Sector',
  'daily.badge': 'DAILY',
  'daily.meta': '12 Waves + Boss · {biome} · {date}',
  'daily.best': 'TODAY: {stars} · W{w} · P{p}',
  'daily.bestWave': 'TODAY: W{w} · P{p}',
  'daily.notPlayed': 'Not cleared today',
  'daily.replay': 'REPLAY DAILY',
  'daily.biome.rock': 'Basalt Ridge',
  'daily.biome.bulkhead': 'Cargo Hull',
  'daily.biome.ice': 'Cryo Vault',
  'daily.biome.crater': 'Bio Crater',
  'daily.biome.hive': 'Hive Spire',

  // ---- share card
  'btn.share': 'SHARE RESULT',
  'share.copied': 'COPIED!',
  'share.failed': 'COPY FAILED',
  'share.dailyHeader': 'Sector Zero · Daily #{date}',
  'share.campaignHeader': 'Sector Zero · S{code} {name}',
  'share.endlessHeader': 'Sector Zero · Endless',
  'share.waveFinite': 'Wave {n}/{total}',
  'share.waveEndless': 'Wave {n}',
  'share.path': 'Path: {n}',
  'share.mvp': 'MVP: {name}',
  'share.defeat': 'Breached',

  // ---- interactive tutorial
  'tut.step': 'STEP {i}/3',
  'tut.skip': 'SKIP',
  'tut.1': 'Drop 5 pods on the field to lengthen the Xenos route.',
  'tut.2': 'Pick 1 turret to keep — the other 4 lock as Barricades.',
  'tut.3': 'Tap Start Wave. Pair matching turrets to trigger a Tech Fusion.',

  // ---- combat contracts (achievements)
  'contracts.title': 'COMBAT CONTRACTS',
  'contracts.sub': 'Tactical milestones synced with your campaign profile',
  'contracts.close': 'Close Contracts',
  'contracts.progress': '{n}/{total} COMPLETED',
  'contracts.unlocked': 'DONE',
  'contracts.locked': 'LOCKED',
  'contracts.toast': 'CONTRACT: {name}',
  'contracts.first_clear.name': 'First Breach Held',
  'contracts.first_clear.desc': 'Clear any campaign sector.',
  'contracts.perfect_defense.name': 'Flawless Hold',
  'contracts.perfect_defense.desc': 'Clear a sector with 3★ (no lives lost).',
  'contracts.maze_architect.name': 'Maze Architect',
  'contracts.maze_architect.desc': 'Build a labyrinth path of 50+ tiles.',
  'contracts.fusion_master.name': 'Fusion Master',
  'contracts.fusion_master.desc': 'Trigger 4+ Tech Fusions in a single mission.',
  'contracts.no_sell_clear.name': 'No Salvage',
  'contracts.no_sell_clear.desc': 'Clear a campaign sector without selling any turret.',
  'contracts.early_bird.name': 'Early Bird',
  'contracts.early_bird.desc': 'Use Early Wave Call 3+ times in a single mission.',
  'contracts.endless_survivor.name': 'Endless Survivor',
  'contracts.endless_survivor.desc': 'Reach Wave 20 in Endless Breach.',
  'contracts.daily_commander.name': 'Daily Commander',
  'contracts.daily_commander.desc': 'Clear the Daily Sector.',
  'contracts.star_collector.name': 'Star Collector',
  'contracts.star_collector.desc': 'Earn 15+ total campaign stars.',
  'contracts.campaign_veteran.name': 'Campaign Veteran',
  'contracts.campaign_veteran.desc': 'Clear all 15 campaign sectors.',

  // ---- command lab
  'lab.title': 'COMMAND LAB',
  'lab.sub': 'Permanent upgrades funded by earned sector stars',
  'lab.close': 'Close Command Lab',
  'lab.free': 'FREE: {n}★',
  'lab.spent': 'SPENT: {n}★',
  'lab.respec': 'RESPEC',
  'lab.max': 'MAX',
  'lab.lv': 'LV {n}/3',
  'lab.freeCost': 'Free',
  'lab.bonusCurr': 'Now: {v}',
  'lab.bonusNext': 'Next: {v}',
  'lab.perk.starting_gold.name': 'Requisition Grant',
  'lab.perk.starting_gold.desc': 'Extra starting gold at sector deploy',
  'lab.perk.pod_veteran.name': 'Veteran Pods',
  'lab.perk.pod_veteran.desc': 'Chance drafted pods arrive at Mk.2',
  'lab.perk.emp_overclock.name': 'EMP Overclock',
  'lab.perk.emp_overclock.desc': 'Reduces EMP Pulse cooldown',
  'lab.perk.salvage_ops.name': 'Salvage Crew',
  'lab.perk.salvage_ops.desc': 'Cheaper wall removal & better tower sell',
  'lab.perk.outpost_armor.name': 'Reinforced Bulkhead',
  'lab.perk.outpost_armor.desc': 'Increases max outpost integrity',
  'lab.perk.fusion_yield.name': 'Fusion Yield',
  'lab.perk.fusion_yield.desc': 'Bonus gold returned on each Tech Fusion',

  // ---- roguelite directives
  'dir.title': 'FIELD DIRECTIVE',
  'dir.sub': 'Choose 1 tactical upgrade for this run',
  'dir.activeTitle': 'ACTIVE DIRECTIVES',
  'dir.activeSub': 'Bonuses active for the current mission',
  'dir.close': 'Close Directives',
  'dir.hud.aria': 'View Active Directives',
  'dir.empty': 'No directives selected yet.',
  'dir.cryo_shatter.name': 'Cryo Shatter',
  'dir.cryo_shatter.desc': 'Slowed or frozen Xenos take +20% DMG from all sources.',
  'dir.fortified_fire.name': 'Fortified Fire',
  'dir.fortified_fire.desc': 'Each adjacent Barricade grants +6% DMG (up to +24%).',
  'dir.kinetic_overdrive.name': 'Kinetic Overdrive',
  'dir.kinetic_overdrive.desc': '+15% fire rate for all turrets and fusions.',
  'dir.sky_watch.name': 'Sky Watch',
  'dir.sky_watch.desc': '+20% range and +15% DMG vs. aerial Xenos.',
  'dir.fusion_rebate.name': 'Fusion Rebate',
  'dir.fusion_rebate.desc': 'Each future Tech Fusion grants +15g bonus.',
  'dir.bounty_hunter.name': 'Bounty Hunter',
  'dir.bounty_hunter.desc': '+1g bonus for every 3rd Xenos slain.',
  'dir.thermal_burn.name': 'Thermal Burn',
  'dir.thermal_burn.desc': 'Burn lasts +50% longer and deals +25% DPS.',
  'dir.emp_surge.name': 'EMP Surge',
  'dir.emp_surge.desc': 'Resets EMP cooldown now and adds +0.8s freeze.',
  'dir.field_repair.name': 'Field Repair',
  'dir.field_repair.desc': 'Restore +3 lives now and +1 after each Boss.',
  'dir.range_optics.name': 'Range Optics',
  'dir.range_optics.desc': '+12% range for all turrets.',

  // ---- early wave call & sprint 2 tags
  'btn.earlyWave': 'CALL (+{n}{g})',
  'btn.earlyWave.aria': 'Call next wave early for bonus gold',
  'btn.salvageFree': 'Salvage Free',
  'float.earlyWave': 'EARLY +{n}{g}',
  'summary.early': 'EARLY',
  'tag.veteranPod': 'Mk.2 Pod',

  // ---- codex modal
  'codex.title': 'TACTICAL CODEX',
  'codex.sub': 'Turret targeting, Tier 2 tech fusions, and Xenos intel',
  'codex.close': 'Close Codex',
  'codex.tab.towers': 'TURRETS',
  'codex.tab.fusions': 'FUSIONS',
  'codex.tab.enemies': 'XENOS',
  'codex.unlock': 'Wave {n}+',
  'codex.flying': 'AIR',
  'codex.ground': 'GND',

  // ---- settings modal
  'settings.title': 'SYSTEM SETTINGS',
  'settings.sub': 'Audio channels, language, and local save data',
  'settings.close': 'Close Settings',
  'settings.music': 'BACKGROUND MUSIC',
  'settings.musicSub': 'Ambient synth bed & sector soundtrack',
  'settings.sfx': 'SOUND EFFECTS',
  'settings.sfxSub': 'Turret fire, fusions, alarms & impacts',
  'settings.autowave': 'AUTO-WAVE',
  'settings.autowaveSub': 'Auto-launch next wave 1.2s after deployment',
  'settings.lang': 'INTERFACE LANGUAGE',
  'settings.cloud': 'CLOUD PROGRESS',
  'settings.cloudLocalSub': 'Saved locally on this device',
  'settings.cloudSyncedSub': 'Telegram Cloud active · Synced across devices',
  'settings.cloudSyncingSub': 'Syncing with Telegram Cloud…',
  'settings.cloudOfflineSub': 'Cloud unavailable · Tap to retry sync',
  'settings.cloudLocalBtn': 'LOCAL',
  'settings.cloudSyncedBtn': 'SYNCED',
  'settings.cloudSyncingBtn': 'SYNC…',
  'settings.cloudRetryBtn': 'RETRY',
  'settings.on': 'ON',
  'settings.off': 'OFF',
  'settings.reset': 'RESET CAMPAIGN PROGRESS',
  'settings.resetConfirm': 'CONFIRM RESET?',
  'settings.resetDone': 'Progress cleared',

  // ---- target mode badges
  'target.ground': 'GND',
  'target.air': 'AIR',
  'target.both': 'ALL',

  // ---- sector screen
  'sector.waves_one': '{n} Wave',
  'sector.waves_other': '{n} Waves',
  'sector.boss': 'Boss',
  'sector.dualBoss': 'Dual Boss',
  'sector.stars.aria': '{n} of 3 stars',
  'endless.best': 'BEST WAVE {n}',
  'resume.label': 'RESUME {name} · WAVE {n}',

  // ---- primary CTA
  'cta.tapPreview': 'TAP TILE',
  'cta.pick': 'PICK 1 OF {n} PODS',
  'cta.send': 'SEND WAVE {n}',
  'cta.sendAuto': 'WAVE {n} ({s}s)',
  'cta.active': 'WAVE {n} ACTIVE',
  'cta.drop': 'DROP {name}',
  'cta.deploy': 'DEPLOY {name}',
  'cta.routeBlocked': 'ROUTE BLOCKED',
  'cta.selectTile': 'SELECT TILE',
  'fuse.btn': 'FUSE',

  // ---- modals
  'victory.cleared': '{name} cleared. Outpost perimeter secured.',
  'victory.nextSector': 'NEXT: SECTOR {code}',

  // ---- phase banner
  'phase.drop': 'DROP · Pod {i}/{n}',
  'phase.next': 'Next:',
  'phase.select': 'SELECT 1 TURRET TO DEPLOY',
  'phase.selectSub': 'Other {n} lock as Barricades',
  'phase.ready': 'SECTOR {code} · WAVE {n}',
  'phase.route_one': 'Route: {n} tile',
  'phase.route_other': 'Route: {n} tiles',
  'phase.wave': 'WAVE {n}',
  'phase.matriarch': 'MATRIARCH',
  'phase.airWave': 'AIR WAVE',
  'phase.airWarn': 'AIR INCOMING',
  'phase.mixedAirWarn': 'AIR MIX',
  'phase.left': '{n} Xenos left',
  'hud.shield.tip': 'Aegis Base Shield',

  // ---- inspector
  'insp.dropPreview': 'Drop Preview: {name}',
  'insp.previewStats': '{dmg} DMG · {rng} RNG · {route}',
  'insp.blocked': 'Deployment Blocked',
  'insp.towerStats': '{dmg} DMG · {rate}/s · {role}',
  'insp.telemetry': 'Damage: {dmg} · Kills: {kills}',
  'insp.stunned': 'DISABLED ({s}s)',
  'tag.pod': 'Drop Pod',
  'tag.mk': 'Mk.{n}',
  'btn.upgrade': 'Upgrade {n}{g}',
  'btn.maxMk': 'MAX MK',
  'btn.salvage': 'Salvage {n}{g}',
  'btn.sell': 'Sell +{n}{g}',
  'prio.first': 'First',
  'prio.strong': 'Strong',
  'prio.close': 'Close',
  'prio.last': 'Last',
  'emp.ready': 'EMP PULSE',
  'emp.cd': 'EMP {n}s',
  'emp.pulse': 'EMP PULSE!',
  'mut.armored_convoy': 'Mutator: Armored Convoy (+20% HP, +25% gold)',
  'mut.ion_storm': 'Mutator: Ion Storm (+15% fire rate)',
  'mut.overclock_rush': 'Mutator: Overclock Rush (+15% speed, +35% gold)',
  'mut.armored_convoy.short': 'Armored (+20% HP)',
  'mut.ion_storm.short': 'Ion Storm (+15% SPD)',
  'mut.overclock_rush.short': 'Overclock (+15% SPD)',
  'wall.title': 'Armored Barricade',
  'wall.sub': 'Hazard-plated obstacle · Funnels ground Xenos',
  'terrain.title': 'Natural Sector Terrain',
  'terrain.sub': 'Permanent impassable obstacle',
  'idle.next': 'Next Drop Pod: {name}',
  'idle.nextSub': 'Tap open ground to preview · {role}',
  'idle.select': 'Select 1 Drop Pod to Activate',
  'idle.selectSub': 'Tap a pulsing pod to inspect, tap again to deploy',
  'idle.ready': 'Kill-Zone Ready',
  'idle.readySub': 'Upgrade turrets, fuse tech modules, or start wave',
  'idle.engaged': 'Wave {n} Engaged',
  'idle.engagedSub': 'Tap any turret to inspect or upgrade',

  // ---- in-world text
  'float.stun': 'STUN',
  'float.split': 'SPLIT',
  'float.life': '-{n} LIFE',
  'float.clear': 'WAVE CLEAR +{n}{g}',
  'float.mk': 'MK.{n}',
  'float.bossPhase2': 'OVERLOAD!',
  'float.offline': 'OFFLINE',
  'float.resist': 'RESIST',
  'float.overclock': 'OVERCLOCK +50%!',
  'float.supplyDrop': 'SUPPLY +{n}{g}',
  'float.aegis': 'AEGIS SHIELD',
  'float.shieldAbsorb': 'SHIELD -{n}',
  'map.spawn': 'HIVE',
  'map.exit': 'GATE',
  'unit.gold': 'g',
  'unit.dmg': 'DMG',
  'unit.rng': 'RNG',
  'unit.spd': 'SPD',
  'unit.sec': 's',

  // ---- placement errors (matched by their English source text)
  'reason.bounds': 'Out of sector bounds',
  'reason.critical': 'Cannot block Breach or Blast Door',
  'reason.terrain': 'Impassable terrain obstacle',
  'reason.occupied': 'Sector tile occupied',
  'reason.sealed': 'Blocks route from Breach to Blast Door',
  'reason.trap': 'Would trap active Xenos',
  'reason.nopath': 'No valid path',

  // ---- towers
  'tower.plasma.name': 'Plasma Bolter',
  'tower.plasma.short': 'Plasma',
  'tower.plasma.role': 'Twin-barrel high DMG',
  'tower.cryo.name': 'Cryo Emitter',
  'tower.cryo.short': 'Cryo',
  'tower.cryo.role': 'Long range · 30% Cryo Slow',
  'tower.mortar.name': 'Siege Mortar',
  'tower.mortar.short': 'Mortar',
  'tower.mortar.role': 'Ground only · Explosive AoE',
  'tower.gatling.name': 'Rotary Gatling',
  'tower.gatling.short': 'Gatling',
  'tower.gatling.role': 'Rapid AA · Anti-Swarm',
  'tower.acid_mist.name': 'Acid Mist',
  'tower.acid_mist.short': 'Acid Mist',
  'tower.acid_mist.role': 'Chemical fog + Slow',
  'tower.napalm_siege.name': 'Napalm Siege',
  'tower.napalm_siege.short': 'Napalm',
  'tower.napalm_siege.role': 'Ground only · AoE + Burn DoT',
  'tower.tesla_coil.name': 'Tesla Coil',
  'tower.tesla_coil.short': 'Tesla',
  'tower.tesla_coil.role': 'High-voltage arc (3 Xenos)',
  'tower.railgun.name': 'Railgun',
  'tower.railgun.short': 'Railgun',
  'tower.railgun.role': 'Hyper-velocity slug · Slow + Stun',
  'tower.gravity_well.name': 'Gravity Well',
  'tower.gravity_well.short': 'Gravity',
  'tower.gravity_well.role': 'Ground only · Wide AoE Slow',
  'tower.flak_storm.name': 'Flak Storm',
  'tower.flak_storm.short': 'Flak',
  'tower.flak_storm.role': 'Air only · Shrapnel (4 flyers)',
  'tower.laser.name': 'Laser Lance',
  'tower.laser.short': 'Laser',
  'tower.laser.role': 'Instant thermal beam · High DMG',
  'tower.sam.name': 'SAM Battery',
  'tower.sam.short': 'SAM',
  'tower.sam.role': 'Air only · Homing AA missile',
  'tower.ion_beam.name': 'Ion Cannon',
  'tower.ion_beam.short': 'Ion',
  'tower.ion_beam.role': 'Heavy ion beam · Anti-Boss + Burn',
  'tower.frost_shard.name': 'Cryo-Prism',
  'tower.frost_shard.short': 'Prism',
  'tower.frost_shard.role': 'Chilling beam · Slow + Stun',
  'tower.orbital_strike.name': 'Orbital Beacon',
  'tower.orbital_strike.short': 'Orbital',
  'tower.orbital_strike.role': 'Ground only · Orbital blast + Burn',
  'tower.sky_shield.name': 'Aegis Sky-Shield',
  'tower.sky_shield.short': 'Aegis',
  'tower.sky_shield.role': 'Air only · 5-target AA barrage',

  // ---- enemies
  'enemy.normal.name': 'Stalker',
  'enemy.normal.desc': 'Standard hive infantry following barricades.',
  'enemy.swarm.name': 'Skitter',
  'enemy.swarm.desc': 'Fast weak pack runners in large numbers.',
  'enemy.fast.name': 'Runner',
  'enemy.fast.desc': 'High-speed flanker testing slow fields.',
  'enemy.tank.name': 'Brute',
  'enemy.tank.desc': 'Heavy carapace absorbing sustained fire.',
  'enemy.armored.name': 'Plated',
  'enemy.armored.desc': '25% direct DMG reduction; burn bypasses armor.',
  'enemy.regen.name': 'Mutant',
  'enemy.regen.desc': 'Regenerates HP continuously. Focus burst DPS.',
  'enemy.splitter.name': 'Broodpod',
  'enemy.splitter.desc': 'Splits into 3 Skitters upon death.',
  'enemy.medic.name': 'Symbiote',
  'enemy.medic.desc': 'Heals nearby Xenos. Priority sniping target.',
  'enemy.burrower.name': 'Burrower',
  'enemy.burrower.desc': 'Armored sprinter that tears through corridors.',
  'enemy.juggernaut.name': 'Juggernaut',
  'enemy.juggernaut.desc': '35% direct DMG reduction. Costs 2 lives.',
  'enemy.wasp.name': 'Hive Wasp',
  'enemy.wasp.desc': 'Flying scout. Ignores walls, flies straight to Gate.',
  'enemy.drake.name': 'Spore Drake',
  'enemy.drake.desc': 'Heavy flyer with high HP. Needs Flak Storm.',
  'enemy.boss.name': 'Hive Matriarch',
  'enemy.boss.desc': 'CC-resistant; Phase 2 EMP + swarm surge at 50% HP; costs 5 lives.',

  // ---- sectors
  'sec.0.name': 'Endless Breach',
  'sec.0.sub': 'Unending Xenos Assault',
  'sec.1.name': 'Dust Outpost',
  'sec.1.sub': 'Martian perimeter · 2 rock pillars',
  'sec.2.name': 'Derelict Deck',
  'sec.2.sub': 'Cargo hull · Staggered bulkheads',
  'sec.3.name': 'Cryo Trench',
  'sec.3.sub': 'Glacial fissure · Twin ice ridges',
  'sec.4.name': 'Acid Marsh',
  'sec.4.sub': 'Toxic basin · 4 bio-craters',
  'sec.5.name': 'Hive Core',
  'sec.5.sub': 'Volcanic spire · Tight choke',
  'sec.6.name': 'Rust Refinery',
  'sec.6.sub': 'Foundry decks · Zigzag steel walls',
  'sec.7.name': 'Permafrost Lab',
  'sec.7.sub': 'Cryo vault · Central ice pillar',
  'sec.8.name': 'Spore Canopy',
  'sec.8.sub': 'Mutant swamp · Scattered vents',
  'sec.9.name': 'Obsidian Gate',
  'sec.9.sub': 'Basalt canyon · Dual kill-lanes',
  'sec.10.name': 'Citadel Apex',
  'sec.10.sub': 'High spire · Dual Hive Matriarchs',
  'sec.11.name': 'Plasma Foundry',
  'sec.11.sub': 'Reactor trenches · Offset blast gates',
  'sec.12.name': 'Shattered Glacis',
  'sec.12.sub': 'Frozen shelf · Diagonal ice ridges',
  'sec.13.name': 'Blight Sump',
  'sec.13.sub': 'Venom basin · Corner crater pockets',
  'sec.14.name': 'Void Bastion',
  'sec.14.sub': 'Dark citadel · Twin breach walls',
  'sec.15.name': 'Omega Hive',
  'sec.15.sub': 'Brood nexus · Ringed core & dual bosses',

  // ---- sprint 4B: inspector close, wave preview, ads
  'insp.close': 'Close inspector',
  'preview.aria': 'Next wave preview',
  'preview.air': 'AIR',
  'preview.elite': 'ELITE',
  'preview.boss': 'BOSS',
  'preview.doubleBoss': '2× BOSS',
  'preview.airTip': 'Pure aerial wave',
  'preview.mixedAirTip': 'Includes aerial Xenos',
  'preview.eliteTip': 'Elite: {name}',
  'preview.bossTip': 'Boss wave',
  'ads.revive': '▶ RESTORE BASE (+{n} ❤)',
  'ads.reviveLoading': 'LOADING AD...',
  'ads.reroll': '↻ REROLL DIRECTIVES',
  'ads.rerollLoading': 'LOADING AD...',
  'float.revive': 'BASE RESTORED +{n} ❤',

  // ---- sprint 5: classic TD mode
  'mode.aria': 'Game Mode',
  'mode.maze': 'MAZE DRAFT (15)',
  'mode.classic': 'CLASSIC TD (5)',
  'classic.1.name': 'S-Corridor',
  'classic.1.sub': 'Single breach · Winding kill-zone',
  'classic.2.name': 'Split Junction',
  'classic.2.sub': 'Twin branches · Re-converging exit',
  'classic.3.name': 'Twin Breach',
  'classic.3.sub': '2 portals · Central crossfire',
  'classic.4.name': 'Dual Fronts',
  'classic.4.sub': '2 portals · Split flanking lanes',
  'classic.5.name': 'Omega Trident',
  'classic.5.sub': '3 portals · Dual boss siege',
  'classic.portals_one': '{n} Portal',
  'classic.portals_other': '{n} Portals',
  'classic.phase.ready': 'CLASSIC {code} · WAVE {n}',
  'classic.pad.title': 'Build Pad',
  'classic.pad.powerTitle': 'Power Node Pad (+20% SPD)',
  'classic.pad.sub': 'Select a T1 turret to build directly',
  'classic.buy.heading': 'BUILD TURRET',
  'classic.evolve.heading': 'T2 EVOLUTION',
  'classic.evolve.rebate': 'Rebate -{n}{g}',
  'classic.idle.ready': 'Classic Defense Ready',
  'classic.idle.readySub': 'Tap a + pad to build, or send the wave',
  'classic.idle.engaged': 'Wave {n} Active',
  'classic.idle.engagedSub': 'Build on + pads or evolve turrets live',
  'classic.sidebar.hotkeys': 'Space Wave/Pause · 1-6 Build · Q/E Mods',
  'victory.nextClassic': 'NEXT: MAP {code}',
  'share.classicHeader': 'Sector Zero · Classic {code} {name}',
} as const;

export type TKey = keyof typeof en;

const uk: Record<TKey, string> & Record<string, string> = {
  'app.title': 'Sector Zero',
  'hud.wave': 'ХВИЛЯ',
  'hud.wave.tip': 'Поточна хвиля',
  'hud.lives.tip': 'Цілісність застави',
  'hud.gold.tip': 'Кредити постачання',
  'btn.speed.aria': 'Змінити швидкість гри',
  'btn.speed.tip': 'Швидкість 1x / 2x / 3x',
  'btn.sound': 'Звук',
  'btn.pause': 'Пауза',
  'btn.pause.aria': 'Призупинити місію',
  'btn.undo': 'НАЗАД',
  'btn.undo.aria': 'Скасувати останню капсулу',
  'btn.cancelAuto.aria': 'Скасувати авто-запуск хвилі',
  'hud.path': 'Шлях: {n}',
  'hud.autowave': 'АВТО',
  'hud.autowave.aria': 'Перемкнути авто-хвилю',
  'canvas.aria': 'Тактична сітка застави',
  'dock.fuse': 'ЗЛИТТЯ',
  'drawer.title': 'АРСЕНАЛ ЗЛИТТЯ ТЕХНОЛОГІЙ',
  'drawer.sub': 'Покращує турель 1-го рівня; партнер стає барикадою',
  'drawer.close': 'Закрити арсенал',
  'drawer.ready': '{n} ГОТ.',
  'sector.aria': 'Вибір сектора',
  'brand.sub': 'Оборона колонії від роїв ксеносів',
  'deploy.tag': 'У БІЙ ›',
  'endless.title': 'НЕСКІНЧЕННИЙ ПРОРИВ',
  'pause.title': 'МІСІЮ ПРИЗУПИНЕНО',
  'pause.sub': 'Прогрес автоматично зберігається після кожної висадки та зачищеної хвилі.',
  'pause.resume': 'ПРОДОВЖИТИ',
  'pause.restart': 'ПОЧАТИ СЕКТОР ЗНОВУ',
  'pause.menu': 'ГОЛОВНЕ МЕНЮ',
  'btn.sectors': 'СЕКТОРИ',
  'btn.back': '‹ НАЗАД',
  'victory.title': 'СЕКТОР ЗАХИЩЕНО',
  'victory.stars.aria': 'Зароблені зірки',
  'stat.lives': 'ЖИТТІВ ЗАЛИШИЛОСЬ',
  'stat.kills': 'ЗНИЩЕНО КСЕНОСІВ',
  'stat.waves': 'ХВИЛЬ',
  'stat.best': 'НАЙКРАЩА ХВИЛЯ',
  'summary.mvp': 'MVP-БАШТА',
  'summary.mvpNone': 'Немає бойових даних',
  'summary.mvpStats': '{dmg} шкоди · {kills} зн.',
  'summary.maze': 'ЛАБІРИНТ',
  'summary.fusions': 'ЗЛИТТЯ',
  'summary.totalDmg': 'ЗАГ. ШКОДА',
  'gameover.title': 'БАЗУ ПРОРВАНО',
  'gameover.sub':
    'Ксеноси прорвалися крізь гермошлюз реактора. Змініть вузькі місця з барикад і зливайте технології раніше.',
  'gameover.retry': 'ПОВТОРИТИ СЕКТОР',
  'lang.name': 'УК',
  'lang.tip': 'Мова',

  'menu.aria': 'Головне меню',
  'menu.badge': 'ТАКТИЧНА ОБОРОНА · v2.11',
  'menu.tagline': 'Укріплюй 15 колоніальних секторів від наземних і повітряних роїв ксеносів.',
  'menu.play': 'ГРАТИ КАМПАНІЮ',
  'menu.continue': 'ПРОДОВЖИТИ МІСІЮ',
  'menu.sectors': 'СЕКТОРИ (15)',
  'menu.lab': 'ЛАБОРАТОРІЯ',
  'menu.contracts': 'КОНТРАКТИ',
  'menu.codex': 'КОДЕКС / АРСЕНАЛ',
  'menu.settings': 'НАЛАШТУВАННЯ',
  'menu.endless': 'НЕСКІНЧЕННИЙ ПРОРИВ',
  'menu.footer': 'ОФЛАЙН PWA · АВТОЗБЕРЕЖЕННЯ',
  'cloud.footer.syncing': 'TELEGRAM CLOUD · СИНХРОНІЗАЦІЯ…',
  'cloud.footer.synced': 'TELEGRAM CLOUD · СИНХРОНІЗОВАНО',
  'cloud.footer.offline': 'ЛОКАЛЬНЕ ЗБЕРЕЖЕННЯ · ХМАРА ОФЛАЙН',

  'diff.label': 'СКЛАДНІСТЬ',
  'diff.normal': 'НОРМА',
  'diff.hard': 'ВАЖКО',
  'diff.insane': 'БЕЗУМСТВО',
  'diff.normal.desc': '1.0× HP · 20 життів',
  'diff.hard.desc': '1.4× HP · +12% ШВ · -15% кр за хвилю',
  'diff.insane.desc': '1.9× HP · +20% ШВ · -25% кр · 10 життів',

  'ability.loadout': 'ОРБІТАЛЬНІ МОДУЛІ (2/4)',
  'ability.slotHint': 'Слоти Q та E',
  'ability.hud.aria': 'Активувати {name}',
  'ability.cd': '{name} {n}с',
  'ability.active': '{name} {n}с!',
  'ability.emp.name': 'EMP Імпульс',
  'ability.emp.short': 'EMP',
  'ability.emp.desc': 'Заморожує й бʼє всіх ксеносів (масштабується Лаб. EMP).',
  'ability.overclock.name': 'Форсаж',
  'ability.overclock.short': 'ФОРСАЖ',
  'ability.overclock.desc': '+50% швидкострільності всім баштам на 6с.',
  'ability.supply_drop.name': 'Скидання вантажу',
  'ability.supply_drop.short': 'ВАНТАЖ',
  'ability.supply_drop.desc': '+25кр у будівництві / +20кр у бою.',
  'ability.aegis_pulse.name': 'Імпульс Егіди',
  'ability.aegis_pulse.short': 'ЕГІДА',
  'ability.aegis_pulse.desc': 'Щит бази поглинає до 3 втрат життів (12с).',

  'sidebar.aria': 'Тактична панель',
  'sidebar.inspector': 'ІНСПЕКТОР',
  'sidebar.fusions': 'ЗЛИТТЯ',
  'sidebar.directives': 'ДИРЕКТИВИ',
  'sidebar.hotkeys': 'Space Хвиля/Пауза · 1-3 Шв · Z Назад · Q/E Модулі',

  'daily.title': 'Сектор дня',
  'daily.badge': 'ЩОДНЯ',
  'daily.meta': '12 хвиль + Бос · {biome} · {date}',
  'daily.best': 'СЬОГОДНІ: {stars} · Хв.{w} · Шл.{p}',
  'daily.bestWave': 'СЬОГОДНІ: Хв.{w} · Шл.{p}',
  'daily.notPlayed': 'Сьогодні ще не пройдено',
  'daily.replay': 'ЩЕ РАЗ: СЕКТОР ДНЯ',
  'daily.biome.rock': 'Базальтовий хребет',
  'daily.biome.bulkhead': 'Вантажний трюм',
  'daily.biome.ice': 'Кріо-сховище',
  'daily.biome.crater': 'Біо-кратер',
  'daily.biome.hive': 'Шпиль вулика',

  'btn.share': 'ПОДІЛИТИСЯ',
  'share.copied': 'СКОПІЙОВАНО!',
  'share.failed': 'НЕ ВДАЛОСЯ СКОПІЮВАТИ',
  'share.dailyHeader': 'Sector Zero · Daily #{date}',
  'share.campaignHeader': 'Sector Zero · S{code} {name}',
  'share.endlessHeader': 'Sector Zero · Нескінченний',
  'share.waveFinite': 'Хвиля {n}/{total}',
  'share.waveEndless': 'Хвиля {n}',
  'share.path': 'Шлях: {n} кл.',
  'share.mvp': 'MVP: {name}',
  'share.defeat': 'Прорвано',

  'tut.step': 'КРОК {i}/3',
  'tut.skip': 'ПРОПУСТИТИ',
  'tut.1': 'Розмістіть 5 капсул на полі, щоб подовжити маршрут ворогів.',
  'tut.2': 'Оберіть 1 вежу, яку залишити — інші 4 стануть барикадами.',
  'tut.3': 'Тисніть Старт. Поєднайте вежі з рецепта у потужний Фʼюжн.',

  'contracts.title': 'БОЙОВІ КОНТРАКТИ',
  'contracts.sub': 'Тактичні досягнення, синхронізовані з профілем кампанії',
  'contracts.close': 'Закрити контракти',
  'contracts.progress': '{n}/{total} ВИКОНАНО',
  'contracts.unlocked': 'ГОТОВО',
  'contracts.locked': 'ЗАКРИТО',
  'contracts.toast': 'КОНТРАКТ: {name}',
  'contracts.first_clear.name': 'Перший рубіж',
  'contracts.first_clear.desc': 'Пройди будь-який сектор кампанії.',
  'contracts.perfect_defense.name': 'Ідеальна оборона',
  'contracts.perfect_defense.desc': 'Пройди сектор на 3★ без втрати життів.',
  'contracts.maze_architect.name': 'Архітектор лабіринту',
  'contracts.maze_architect.desc': 'Побудуй маршрут довжиною 50+ клітинок.',
  'contracts.fusion_master.name': 'Майстер злиття',
  'contracts.fusion_master.desc': 'Виконай 4+ Tech Fusion за одну місію.',
  'contracts.no_sell_clear.name': 'Без розпродажу',
  'contracts.no_sell_clear.desc': 'Пройди сектор кампанії без продажу башт.',
  'contracts.early_bird.name': 'Рання пташка',
  'contracts.early_bird.desc': 'Виклич хвилю раніше 3+ рази за місію.',
  'contracts.endless_survivor.name': 'Ветеран прориву',
  'contracts.endless_survivor.desc': 'Дійди до 20-ї хвилі в Нескінченному режимі.',
  'contracts.daily_commander.name': 'Командир дня',
  'contracts.daily_commander.desc': 'Пройди Сектор дня.',
  'contracts.star_collector.name': 'Збирач зірок',
  'contracts.star_collector.desc': 'Збери 15+ зірок у кампанії.',
  'contracts.campaign_veteran.name': 'Ветеран кампанії',
  'contracts.campaign_veteran.desc': 'Пройди всі 15 секторів кампанії.',

  'lab.title': 'КОМАНДНА ЛАБОРАТОРІЯ',
  'lab.sub': 'Постійні покращення за зірки секторів',
  'lab.close': 'Закрити лабораторію',
  'lab.free': 'ВІЛЬНО: {n}★',
  'lab.spent': 'ВКЛАДЕНО: {n}★',
  'lab.respec': 'СКИНУТИ',
  'lab.max': 'МАКС',
  'lab.lv': 'РІВ {n}/3',
  'lab.freeCost': 'Безк.',
  'lab.bonusCurr': 'Зараз: {v}',
  'lab.bonusNext': 'Далі: {v}',
  'lab.perk.starting_gold.name': 'Стартові кредити',
  'lab.perk.starting_gold.desc': 'Додаткове золото на старті сектора',
  'lab.perk.pod_veteran.name': 'Капсули ветеранів',
  'lab.perk.pod_veteran.desc': 'Шанс отримати капсулу одразу Мк.2',
  'lab.perk.emp_overclock.name': 'Розгін EMP',
  'lab.perk.emp_overclock.desc': 'Скорочує перезарядку EMP-імпульсу',
  'lab.perk.salvage_ops.name': 'Демонтажна бригада',
  'lab.perk.salvage_ops.desc': 'Дешевше знесення стін і більший продаж',
  'lab.perk.outpost_armor.name': 'Посилений шлюз',
  'lab.perk.outpost_armor.desc': 'Збільшує макс. цілісність застави',
  'lab.perk.fusion_yield.name': 'Віддача злиття',
  'lab.perk.fusion_yield.desc': 'Бонус золота за кожне злиття',

  'dir.title': 'ПОЛЬОВА ДИРЕКТИВА',
  'dir.sub': 'Обери 1 тактичне підсилення на цей забіг',
  'dir.activeTitle': 'АКТИВНІ ДИРЕКТИВИ',
  'dir.activeSub': 'Бонуси, що діють у поточній місії',
  'dir.close': 'Закрити директиви',
  'dir.hud.aria': 'Переглянути активні директиви',
  'dir.empty': 'Директиви ще не обрано.',
  'dir.cryo_shatter.name': 'Крижаний розкол',
  'dir.cryo_shatter.desc': 'Сповільнені й заморожені ксеноси отримують +20% шкоди.',
  'dir.fortified_fire.name': 'Укріплений вогонь',
  'dir.fortified_fire.desc': 'Кожна суміжна барикада дає башті +6% шкоди (до +24%).',
  'dir.kinetic_overdrive.name': 'Кінетичний форсаж',
  'dir.kinetic_overdrive.desc': '+15% швидкострільності всім баштам і фʼюжнам.',
  'dir.sky_watch.name': 'Небесна варта',
  'dir.sky_watch.desc': '+20% дальності та +15% шкоди по повітряних цілях.',
  'dir.fusion_rebate.name': 'Кешбек злиття',
  'dir.fusion_rebate.desc': 'Кожне наступне злиття дає +15кр бонусу.',
  'dir.bounty_hunter.name': 'Мисливець за головами',
  'dir.bounty_hunter.desc': '+1кр бонусу за кожного 3-го знищеного ксеноса.',
  'dir.thermal_burn.name': 'Термічний опік',
  'dir.thermal_burn.desc': 'Горіння триває +50% довше і завдає +25% DPS.',
  'dir.emp_surge.name': 'Сплеск EMP',
  'dir.emp_surge.desc': 'Миттєво скидає КД EMP і додає +0.8с заморозки.',
  'dir.field_repair.name': 'Польовий ремонт',
  'dir.field_repair.desc': 'Відновлює +3 життя зараз і +1 після кожного боса.',
  'dir.range_optics.name': 'Оптика дальності',
  'dir.range_optics.desc': '+12% дальності всім баштам.',

  'btn.earlyWave': 'ХВИЛЯ (+{n}{g})',
  'btn.earlyWave.aria': 'Викликати наступну хвилю раніше за бонус',
  'btn.salvageFree': 'Знести безк.',
  'float.earlyWave': 'РАНІШЕ +{n}{g}',
  'summary.early': 'ДОСТРОК.',
  'tag.veteranPod': 'Мк.2',

  'codex.title': 'ТАКТИЧНИЙ КОДЕКС',
  'codex.sub': 'Цілі турелей, злиття технологій та дані про ксеносів',
  'codex.close': 'Закрити кодекс',
  'codex.tab.towers': 'ТУРЕЛІ',
  'codex.tab.fusions': 'ЗЛИТТЯ',
  'codex.tab.enemies': 'КСЕНОСИ',
  'codex.unlock': 'Хвиля {n}+',
  'codex.flying': 'ПОВ',
  'codex.ground': 'НАЗ',

  'settings.title': 'НАЛАШТУВАННЯ СИСТЕМИ',
  'settings.sub': 'Аудіоканали, мова та локальне збереження',
  'settings.close': 'Закрити налаштування',
  'settings.music': 'ФОНОВА МУЗИКА',
  'settings.musicSub': 'Атмосферний саундтрек та ембієнт',
  'settings.sfx': 'ЗВУКОВІ ЕФЕКТИ',
  'settings.sfxSub': 'Постріли, злиття, сирени та вибухи',
  'settings.autowave': 'АВТО-ХВИЛЯ',
  'settings.autowaveSub': 'Автозапуск наступної хвилі через 1.2с після вибору',
  'settings.lang': 'МОВА ІНТЕРФЕЙСУ',
  'settings.cloud': 'ХМАРНЕ ЗБЕРЕЖЕННЯ',
  'settings.cloudLocalSub': 'Зберігається локально на пристрої',
  'settings.cloudSyncedSub': 'Telegram Cloud активний · Синхронізація між пристроями',
  'settings.cloudSyncingSub': 'Синхронізація з Telegram Cloud…',
  'settings.cloudOfflineSub': 'Хмара недоступна · Натисни для повтору',
  'settings.cloudLocalBtn': 'ЛОК.',
  'settings.cloudSyncedBtn': 'ХМАРА',
  'settings.cloudSyncingBtn': 'СИНХ…',
  'settings.cloudRetryBtn': 'ПОВТОР',
  'settings.on': 'УВІМК',
  'settings.off': 'ВИМК',
  'settings.reset': 'СКИНУТИ ПРОГРЕС КАМПАНІЇ',
  'settings.resetConfirm': 'ПІДТВЕРДИТИ СКИДАННЯ?',
  'settings.resetDone': 'Прогрес очищено',

  'target.ground': 'НАЗ',
  'target.air': 'ПОВ',
  'target.both': 'ВСІ',

  'sector.waves_one': '{n} хвиля',
  'sector.waves_few': '{n} хвилі',
  'sector.waves_many': '{n} хвиль',
  'sector.waves_other': '{n} хвиль',
  'sector.boss': 'Бос',
  'sector.dualBoss': 'Два боси',
  'sector.stars.aria': '{n} з 3 зірок',
  'endless.best': 'НАЙКРАЩА ХВИЛЯ {n}',
  'resume.label': 'ПРОДОВЖИТИ {name} · ХВИЛЯ {n}',

  'cta.tapPreview': 'ОБЕРИ КЛІТИНКУ',
  'cta.pick': 'ОБЕРИ 1 ІЗ {n} КАПСУЛ',
  'cta.send': 'ЗАПУСТИТИ ХВИЛЮ {n}',
  'cta.sendAuto': 'ХВИЛЯ {n} ({s}с)',
  'cta.active': 'ХВИЛЯ {n} ТРИВАЄ',
  'cta.drop': 'ВИСАДИТИ: {name}',
  'cta.deploy': 'РОЗГОРНУТИ: {name}',
  'cta.routeBlocked': 'МАРШРУТ ЗАБЛОКОВАНО',
  'cta.selectTile': 'ОБЕРИ КЛІТИНКУ',
  'fuse.btn': 'ЗЛИТИ',

  'victory.cleared': '{name} зачищено. Периметр застави надійно захищено.',
  'victory.nextSector': 'ДАЛІ: СЕКТОР {code}',

  'phase.drop': 'ВИСАДКА · Капсула {i}/{n}',
  'phase.next': 'Далі:',
  'phase.select': 'ОБЕРИ 1 ТУРЕЛЬ ДЛЯ РОЗГОРТАННЯ',
  'phase.selectSub': 'Решта ({n}) стануть барикадами',
  'phase.ready': 'СЕКТОР {code} · ХВИЛЯ {n}',
  'phase.route_one': 'Маршрут: {n} клітинка',
  'phase.route_few': 'Маршрут: {n} клітинки',
  'phase.route_many': 'Маршрут: {n} клітинок',
  'phase.route_other': 'Маршрут: {n} клітинки',
  'phase.wave': 'ХВИЛЯ {n}',
  'phase.matriarch': 'МАТКА',
  'phase.airWave': 'ПОВІТРЯНА ХВИЛЯ',
  'phase.airWarn': 'НАЛІТ З ПОВІТРЯ',
  'phase.mixedAirWarn': 'ЗМІШАНА ПОВ',
  'phase.left': 'Лишилось ксеносів: {n}',
  'hud.shield.tip': 'Щит бази Егіда',

  'insp.dropPreview': 'Попередній перегляд: {name}',
  'insp.previewStats': '{dmg} УРН · {rng} ДАЛЬН · {route}',
  'insp.blocked': 'Висадка неможлива',
  'insp.towerStats': '{dmg} УРН · {rate}/с · {role}',
  'insp.telemetry': 'Шкода: {dmg} · Знищено: {kills}',
  'insp.stunned': 'ВИМКНЕНО ({s}с)',
  'tag.pod': 'Капсула',
  'tag.mk': 'Мк.{n}',
  'btn.upgrade': 'Покращити {n}{g}',
  'btn.maxMk': 'МАКС. Мк',
  'btn.salvage': 'Розібрати {n}{g}',
  'btn.sell': 'Продати +{n}{g}',
  'prio.first': 'Перший',
  'prio.strong': 'Сильний',
  'prio.close': 'Ближчий',
  'prio.last': 'Останній',
  'emp.ready': 'EMP ІМПУЛЬС',
  'emp.cd': 'EMP {n}с',
  'emp.pulse': 'EMP ІМПУЛЬС!',
  'mut.armored_convoy': 'Мутатор: Броньований конвой (+20% HP, +25% кр)',
  'mut.ion_storm': 'Мутатор: Іонна буря (+15% швидкострільності)',
  'mut.overclock_rush': 'Мутатор: Форсаж (+15% швидкість, +35% кр)',
  'mut.armored_convoy.short': 'Бронеконвой (+20% HP)',
  'mut.ion_storm.short': 'Іонна буря (+15% ШВ)',
  'mut.overclock_rush.short': 'Форсаж (+15% ШВ)',
  'wall.title': 'Броньована барикада',
  'wall.sub': 'Укріплена перешкода · Спрямовує наземних ксеносів',
  'terrain.title': 'Природний рельєф',
  'terrain.sub': 'Непрохідна перешкода',
  'idle.next': 'Наступна капсула: {name}',
  'idle.nextSub': 'Тапни вільну клітинку для перегляду · {role}',
  'idle.select': 'Обери 1 капсулу для активації',
  'idle.selectSub': 'Тапни капсулу, що пульсує, щоб оглянути; ще раз — щоб розгорнути',
  'idle.ready': 'Зона ураження готова',
  'idle.readySub': 'Покращуй турелі, зливай технології або запускай хвилю',
  'idle.engaged': 'Хвиля {n} триває',
  'idle.engagedSub': 'Тапни турель, щоб оглянути або покращити',

  'float.stun': 'ОГЛУШЕННЯ',
  'float.split': 'РОЗПАД',
  'float.life': '-{n} ♥',
  'float.clear': 'ХВИЛЮ ЗАЧИЩЕНО +{n}{g}',
  'float.mk': 'МК.{n}',
  'float.bossPhase2': 'ПЕРЕВАНТАЖЕННЯ!',
  'float.offline': 'ВИМКНЕНО',
  'float.resist': 'ОПІР',
  'float.overclock': 'ФОРСАЖ +50%!',
  'float.supplyDrop': 'ПОСТАЧАННЯ +{n}{g}',
  'float.aegis': 'ЩИТ ЕГІДА',
  'float.shieldAbsorb': 'ЩИТ -{n}',
  'map.spawn': 'ВУЛИК',
  'map.exit': 'ШЛЮЗ',
  'unit.gold': 'кр',
  'unit.dmg': 'УРН',
  'unit.rng': 'ДАЛЬН',
  'unit.spd': 'ШВ',
  'unit.sec': 'с',

  'reason.bounds': 'За межами сектора',
  'reason.critical': 'Не можна блокувати вулик або гермошлюз',
  'reason.terrain': 'Непрохідна перешкода',
  'reason.occupied': 'Клітинка зайнята',
  'reason.sealed': 'Перекриває шлях від вулика до гермошлюзу',
  'reason.trap': 'Це замурує ксеносів на полі',
  'reason.nopath': 'Немає доступного шляху',

  'tower.plasma.name': 'Плазмовий болтер',
  'tower.plasma.short': 'Плазма',
  'tower.plasma.role': 'Здвоєний ствол · високий урон',
  'tower.cryo.name': 'Кріо-випромінювач',
  'tower.cryo.short': 'Кріо',
  'tower.cryo.role': 'Далекобійний · сповільнення 30%',
  'tower.mortar.name': 'Облоговий міномет',
  'tower.mortar.short': 'Міномет',
  'tower.mortar.role': 'Лише земля · вибухи по площі',
  'tower.gatling.name': 'Роторний гатлінг',
  'tower.gatling.short': 'Гатлінг',
  'tower.gatling.role': 'Швидка ППО · проти роїв',
  'tower.acid_mist.name': 'Кислотний туман',
  'tower.acid_mist.short': 'Кислота',
  'tower.acid_mist.role': 'Хімічна хмара + сповільнення',
  'tower.napalm_siege.name': 'Напалмова облога',
  'tower.napalm_siege.short': 'Напалм',
  'tower.napalm_siege.role': 'Лише земля · площа + підпал',
  'tower.tesla_coil.name': 'Котушка Тесли',
  'tower.tesla_coil.short': 'Тесла',
  'tower.tesla_coil.role': 'Високовольтна дуга (3 цілі)',
  'tower.railgun.name': 'Рейлган',
  'tower.railgun.short': 'Рейлган',
  'tower.railgun.role': 'Гіперзвуковий снаряд · сповільнення + оглушення',
  'tower.gravity_well.name': 'Гравітаційний колодязь',
  'tower.gravity_well.short': 'Гравітація',
  'tower.gravity_well.role': 'Лише земля · широке сповільнення',
  'tower.flak_storm.name': 'Зенітна буря',
  'tower.flak_storm.short': 'Зеніт',
  'tower.flak_storm.role': 'Лише повітря · шквал осколків (4 цілі)',
  'tower.laser.name': 'Лазерний спис',
  'tower.laser.short': 'Лазер',
  'tower.laser.role': 'Миттєвий промінь · високий урон',
  'tower.sam.name': 'ЗРК Батарея',
  'tower.sam.short': 'ЗРК',
  'tower.sam.role': 'Лише повітря · ракети ППО',
  'tower.ion_beam.name': 'Іонна гармата',
  'tower.ion_beam.short': 'Іон',
  'tower.ion_beam.role': 'Важкий промінь · проти босів + підпал',
  'tower.frost_shard.name': 'Кріо-призма',
  'tower.frost_shard.short': 'Призма',
  'tower.frost_shard.role': 'Морозний промінь · сповільнення + стан',
  'tower.orbital_strike.name': 'Орбітальний маяк',
  'tower.orbital_strike.short': 'Орбіта',
  'tower.orbital_strike.role': 'Лише земля · орбітальний удар + підпал',
  'tower.sky_shield.name': 'Небесний щит Егіда',
  'tower.sky_shield.short': 'Егіда',
  'tower.sky_shield.role': 'Лише повітря · залп по 5 цілях',

  'enemy.normal.name': 'Сталкер',
  'enemy.normal.desc': 'Базова піхота вулика, рухається лабіринтом.',
  'enemy.swarm.name': 'Швидколап',
  'enemy.swarm.desc': 'Слабкі, але численні та швидкі зграї.',
  'enemy.fast.name': 'Бігун',
  'enemy.fast.desc': 'Висока швидкість, перевіряє сповільнення.',
  'enemy.tank.name': 'Брут',
  'enemy.tank.desc': 'Важкий панцир, поглинає багато урону.',
  'enemy.armored.name': 'Панцирник',
  'enemy.armored.desc': '25% зниження прямої шкоди; підпал ігнорує броню.',
  'enemy.regen.name': 'Мутант',
  'enemy.regen.desc': 'Постійно лікує себе. Потрібен фокус-вогонь.',
  'enemy.splitter.name': 'Капсулоїд',
  'enemy.splitter.desc': 'Після смерті розпадається на 3 швидколапів.',
  'enemy.medic.name': 'Симбіонт',
  'enemy.medic.desc': 'Лікує сусідніх ксеносів. Пріоритетна ціль.',
  'enemy.burrower.name': 'Копач',
  'enemy.burrower.desc': 'Броньований спринтер, прориває коридори.',
  'enemy.juggernaut.name': 'Джагернаут',
  'enemy.juggernaut.desc': '35% зниження прямої шкоди. Коштує 2 життя.',
  'enemy.wasp.name': 'Оса вулика',
  'enemy.wasp.desc': 'Літаючий розвідник. Летить напряму через барикади.',
  'enemy.drake.name': 'Споровий дракон',
  'enemy.drake.desc': 'Важка повітряна ціль. Потребує Зенітної бурі.',
  'enemy.boss.name': 'Матка вулика',
  'enemy.boss.desc': 'Опір до контролю; на 50% HP EMP-імпульс + рій; коштує 5 життів.',

  'sec.0.name': 'Нескінченний прорив',
  'sec.0.sub': 'Безкінечний штурм ксеносів',
  'sec.1.name': 'Пилова застава',
  'sec.1.sub': 'Марсіанський периметр · 2 скелі',
  'sec.2.name': 'Покинута палуба',
  'sec.2.sub': 'Вантажний трюм · Зміщені переборки',
  'sec.3.name': 'Кріо-траншея',
  'sec.3.sub': 'Льодовикова ущелина · Два крижані хребти',
  'sec.4.name': 'Кислотне болото',
  'sec.4.sub': 'Токсичний басейн · 4 біо-кратери',
  'sec.5.name': 'Ядро вулика',
  'sec.5.sub': 'Вулканічний шпиль · Вузький прохід',
  'sec.6.name': 'Іржавий завод',
  'sec.6.sub': 'Ливарні палуби · Зигзаг сталевих стін',
  'sec.7.name': 'Вічна мерзлота',
  'sec.7.sub': 'Кріо-сховище · Центральна крижана брила',
  'sec.8.name': 'Спорові нетрі',
  'sec.8.sub': 'Мутантне болото · Розсіяні кратери',
  'sec.9.name': 'Обсидіанова брама',
  'sec.9.sub': 'Базальтовий каньйон · Подвійний коридор',
  'sec.10.name': 'Пік цитаделі',
  'sec.10.sub': 'Високий шпиль · Дві Матки вулика',
  'sec.11.name': 'Плазмова ливарня',
  'sec.11.sub': 'Реакторні траншеї · Зміщені шлюзи',
  'sec.12.name': 'Розколотий льодовик',
  'sec.12.sub': 'Крижаний виступ · Діагональні хребти',
  'sec.13.name': 'Отруйна трясовина',
  'sec.13.sub': 'Токсичний басейн · Кутові кратери',
  'sec.14.name': 'Бастіон Порожнечі',
  'sec.14.sub': 'Темна цитадель · Подвійні мури прориву',
  'sec.15.name': 'Омега-вулик',
  'sec.15.sub': 'Нексус рою · Кільцеве ядро й два боси',

  'insp.close': 'Закрити інспектор',
  'preview.aria': 'Превʼю наступної хвилі',
  'preview.air': 'ПОВ',
  'preview.elite': 'ЕЛІТА',
  'preview.boss': 'БОС',
  'preview.doubleBoss': '2× БОС',
  'preview.airTip': 'Чисто повітряна хвиля',
  'preview.mixedAirTip': 'Є повітряні ксеноси',
  'preview.eliteTip': 'Еліта: {name}',
  'preview.bossTip': 'Хвиля боса',
  'ads.revive': '▶ ВІДНОВИТИ БАЗУ (+{n} ❤)',
  'ads.reviveLoading': 'ЗАВАНТАЖЕННЯ...',
  'ads.reroll': '↻ ОНОВИТИ ДИРЕКТИВИ',
  'ads.rerollLoading': 'ЗАВАНТАЖЕННЯ...',
  'float.revive': 'БАЗУ ВІДНОВЛЕНО +{n} ❤',

  'mode.aria': 'Режим гри',
  'mode.maze': 'ЛАБІРИНТ (15)',
  'mode.classic': 'КЛАСИКА (5)',
  'classic.1.name': 'S-Коридор',
  'classic.1.sub': '1 портал · Звивиста зона вогню',
  'classic.2.name': 'Роздоріжжя',
  'classic.2.sub': 'Дві гілки · Злиття перед виходом',
  'classic.3.name': 'Подвійний прорив',
  'classic.3.sub': '2 портали · Перехресний центр',
  'classic.4.name': 'Паралельні фронти',
  'classic.4.sub': '2 портали · Два окремі фланги',
  'classic.5.name': 'Тризуб Омега',
  'classic.5.sub': '3 портали · Подвійний бос',
  'classic.portals_one': '{n} портал',
  'classic.portals_few': '{n} портали',
  'classic.portals_many': '{n} порталів',
  'classic.portals_other': '{n} портали',
  'classic.phase.ready': 'КЛАСИКА {code} · ХВИЛЯ {n}',
  'classic.pad.title': 'Майданчик будівництва',
  'classic.pad.powerTitle': 'Енерговузол (+20% ШВ)',
  'classic.pad.sub': 'Обери башту T1 для прямої побудови',
  'classic.buy.heading': 'ПОБУДУВАТИ БАШТУ',
  'classic.evolve.heading': 'T2-ЕВОЛЮЦІЯ',
  'classic.evolve.rebate': 'Знижка -{n}{g}',
  'classic.idle.ready': 'Оборона готова',
  'classic.idle.readySub': 'Тапни + майданчик або запускай хвилю',
  'classic.idle.engaged': 'Хвиля {n} триває',
  'classic.idle.engagedSub': 'Будуй на + майданчиках або еволюціонуй у бою',
  'classic.sidebar.hotkeys': 'Space Хвиля/Пауза · 1-6 Буд · Q/E Модулі',
  'victory.nextClassic': 'ДАЛІ: КАРТА {code}',
  'share.classicHeader': 'Sector Zero · Класика {code} {name}',
};

const DICTS: Record<Lang, Record<string, string>> = { en, uk };

export function getTranslationKeys(lang: Lang): string[] {
  return Object.keys(DICTS[lang]);
}

export function getRawTranslation(lang: Lang, key: string): string | undefined {
  return DICTS[lang][key];
}

// ------------------------------------------------------------------
// State
// ------------------------------------------------------------------
type TgWindow = {
  Telegram?: { WebApp?: { initDataUnsafe?: { user?: { language_code?: string } } } };
};

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'uk') return saved;
  } catch (_err) {
    // storage unavailable
  }
  const tgLang = (window as unknown as TgWindow).Telegram?.WebApp?.initDataUnsafe?.user
    ?.language_code;
  const raw = (tgLang || (typeof navigator !== 'undefined' ? navigator.language : '') || 'en')
    .toLowerCase();
  return raw.startsWith('uk') ? 'uk' : 'en';
}

let current: Lang = 'en';
const listeners: Array<() => void> = [];

export function getLang(): Lang {
  return current;
}

export function initLang(): Lang {
  current = detectLang();
  applyStaticTranslations();
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch (_err) {
    // ignore
  }
  applyStaticTranslations();
  for (const cb of listeners) cb();
}

export function toggleLang(): void {
  setLang(current === 'en' ? 'uk' : 'en');
}

export function onLangChange(cb: () => void): void {
  listeners.push(cb);
}

// ------------------------------------------------------------------
// Lookup helpers
// ------------------------------------------------------------------
type Params = Record<string, string | number>;

function fill(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) =>
    k in params ? String(params[k]) : m
  );
}

export function t(key: TKey, params?: Params): string {
  const raw = DICTS[current][key] ?? en[key] ?? key;
  return fill(raw, { g: DICTS[current]['unit.gold'] ?? 'g', ...(params || {}) });
}

/** Plural-aware lookup: uses key_one / key_few / key_many / key_other. */
export function tn(base: string, n: number, params?: Params): string {
  const cat = new Intl.PluralRules(current).select(n);
  const dict = DICTS[current];
  const raw =
    dict[`${base}_${cat}`] ??
    dict[`${base}_other`] ??
    dict[`${base}_many`] ??
    en[`${base}_other` as TKey] ??
    base;
  return fill(raw, { g: dict['unit.gold'] ?? 'g', n, ...(params || {}) });
}

export function towerName(id: string): string {
  return t(`tower.${id}.name` as TKey);
}
export function towerShort(id: string): string {
  return t(`tower.${id}.short` as TKey);
}
export function towerRole(id: string): string {
  return t(`tower.${id}.role` as TKey);
}
export function targetModeLabel(mode: 'ground' | 'air' | 'both'): string {
  return t(`target.${mode}` as TKey);
}
export function enemyName(id: string): string {
  return t(`enemy.${id}.name` as TKey);
}
export function enemyDesc(id: string): string {
  return t(`enemy.${id}.desc` as TKey);
}
export function sectorName(id: number): string {
  if (id === -1) return t('daily.title');
  return t(`sec.${id}.name` as TKey);
}
export function sectorSub(id: number): string {
  return t(`sec.${id}.sub` as TKey);
}
export function classicMapName(id: number): string {
  return t(`classic.${id}.name` as TKey);
}
export function classicMapSub(id: number): string {
  return t(`classic.${id}.sub` as TKey);
}

const REASON_KEYS: Record<string, TKey> = {
  'Out of sector bounds': 'reason.bounds',
  'Cannot block Breach or Blast Door': 'reason.critical',
  'Impassable terrain obstacle': 'reason.terrain',
  'Sector tile occupied': 'reason.occupied',
  'Blocks route from Breach to Blast Door': 'reason.sealed',
  'Would trap active Xenos': 'reason.trap',
  'No valid path': 'reason.nopath',
};

/** Placement checks return English text; map it to the active language. */
export function translateReason(reason: string): string {
  const key = REASON_KEYS[reason];
  return key ? t(key) : reason;
}

// ------------------------------------------------------------------
// Static markup
// ------------------------------------------------------------------
export function applyStaticTranslations(root?: ParentNode): void {
  if (typeof document === 'undefined') return;
  root = root ?? document;
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as TKey);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    el.title = t(el.dataset.i18nTitle as TKey);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria as TKey));
  });
  document.documentElement.lang = current;
  document.title = t('app.title');
}
