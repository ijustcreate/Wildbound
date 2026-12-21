// Shared by the recipe, inventory names and Daka's teaching.
export const SABER_NAME_LIMIT=18;
export const cleanSaberName=value=>Array.from(String(value??'').normalize('NFC')
 .replace(/[\p{Cc}\p{Cf}]/gu,'').replace(/\s+/g,' ').trim()).slice(0,SABER_NAME_LIMIT).join('');
export const saberPaths={
 Red:{name:'Crimson Oath',title:'Sith · Resolve',lore:'Passion is a furnace. Command its heat, or become its fuel.',bonus:'Fury: +6 blade damage',stats:{damage:42}},
 Orange:{name:'Ember Pilgrim',title:'Wanderer · Courage',lore:'No council lights your road. Carry a flame for those who follow.',bonus:'Long flame: +12 melee reach',stats:{reach:102}},
 Yellow:{name:'Sentinel Dawn',title:'Sentinel · Vigilance',lore:'The watch ends only when the last traveller is safely home.',bonus:'Watchkeeper: +3 armor',stats:{armor:3}},
 Green:{name:'Grove Whisper',title:'Consular · Harmony',lore:'Listen before you strike. Even the oldest roots can find new water.',bonus:'Living current: +0.6 health/sec',stats:{hpRegen:.6}},
 Blue:{name:'Guardian Vow',title:'Jedi · Protection',lore:'Stand between the storm and someone who cannot stand alone.',bonus:'Steadfast: +18 maximum health',stats:{maxHp:18}},
 Purple:{name:'Twilight Accord',title:'Balance · Discipline',lore:'Know your darkness by name. Let neither fear nor pride hold the hilt.',bonus:'Inner well: +20 maximum mana',stats:{maxMana:20}},
 Teal:{name:'Tidewalker',title:'Seeker · Freedom',lore:'A river yields to stone and still reaches the sea. Keep moving.',bonus:'Flowing step: +6% movement speed',stats:{speedBonus:.06}},
 Lime:{name:'Wildlight',title:'Pathfinder · Renewal',lore:'Where others see a poisoned marsh, you see a seed waiting.',bonus:'Marshborn: +35% poison resistance',stats:{poisonResist:.35}},
 Pink:{name:'Heartfire',title:'Envoy · Compassion',lore:'Mercy is a choice made with open eyes and an unshaking hand.',bonus:'Open heart: +25% spell healing received',stats:{incomingSpellHealing:.25}},
 White:{name:'Quiet Star',title:'Unbound · Clarity',lore:'No master owns your light. Make room for silence, and begin again.',bonus:'Still mind: +0.8 mana/sec',stats:{manaRegen:.8}},
 Black:{name:'Eclipse Oath',title:'Nightwarden · Mystery',lore:'Carry the night without becoming it. Guard the door no one else will.',bonus:'Night wisdom: +4 spell damage',stats:{spellDamage:4}},
};
export const SABER_MATERIALS=['legendary_essence','shadow_kyber_core'];
export const DISENCHANT_GUIDE='No Legendary Essence? Leave the temple and open your backpack. Select spare Legendary gear and hold Salvage until the ring fills. Release, then hold again within six seconds to confirm. Disenchanting destroys that item and drops 1 Legendary Essence plus relic dust at your feet. Pick up the essence! Unique gear gives Magic Essence instead. Keep anything you still need. Return here with the essence; your cleared chambers will wait.';
