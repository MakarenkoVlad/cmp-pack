// What is made of the parts of the old wrecks (startup_scripts/wreck_parts.js), and all that belongs to it. This is the one place where a
// number is changed. A few things are made by hand; what is stronger comes out of Create's machines (Vlad, 2026-12-25: "crafts can be more
// complex and be create recipes"), and scripts/tests/s3_machines_test.js makes that on real blocks.
// The grey lines, the names and the pages of the recipe viewer are in client_scripts/wreck_parts.js, what lies in the crates in
// data/cmp and data/cmp_once (loot_table/crates), the numbers of rocket, bomb and end stone in data/cbcmoreshells and data/sable, how much
// the two plates stand in cmpwar-common.toml (multipliers).
const CMP_WRECK_PIECES = ['cmp:rocket_nozzle', 'cmp:airship_rib', 'cmp:floating_stone', // shot off
    'cmp:barometer', 'cmp:lens', 'cmp:gun_body', 'cmp:heat_shield', 'cmp:compressor', 'cmp:detonator', 'cmp:medicine', 'cmp:shock_absorber'] // in crates
const cmpWreckFuze = kind => ({ 'createbigcannons:fuze': [{ slot: 0, item: { id: 'createbigcannons:' + kind + '_fuze', count: 1 } }] })
const CMP_WRECK_TANK = { 'minecraft:block_entity_data': { id: 'createpropulsion:thruster', FuelTankSync: { id: 'createdieselgenerators:diesel', amount: 1000 } } }
// A Basin wants everything one by one.
const cmpWreckIn = takes => Object.keys(takes).reduce((all, id) => all.concat(Array(takes[id]).fill({ item: id })), [])
const cmpWreckStep = (type, part) => ({ type: type, ingredients: [{ item: 'cmp:unfinished_thruster' }].concat(part), results: [{ id: 'cmp:unfinished_thruster' }] })
// One recipe for each thing, cmp:s3/wreck/ and its name here. A name stays for good, players' machines and bookmarks know it.
const CMP_WRECK_RECIPES = {
    // By hand. Shaped: a Mixer runs every shapeless one.
    he_rocket: { type: 'minecraft:crafting_shaped', pattern: ['GGG', 'GNG', 'GGG'], key: { N: { item: 'cmp:rocket_nozzle' }, G: { item: 'minecraft:gunpowder' } },
        result: { id: 'cbcmoreshells:he_rocket', count: 8, components: cmpWreckFuze('impact') } },
    shulker_box: { type: 'minecraft:crafting_shaped', pattern: ['PPP', 'PRP', 'PPP'], key: { R: { item: 'cmp:airship_rib' }, P: { tag: 'minecraft:planks' } },
        result: { id: 'minecraft:shulker_box', count: 1 } },
    long_fall_boots: { type: 'minecraft:crafting_shaped', pattern: ['III', 'ISI', 'III'], key: { S: { item: 'cmp:floating_stone' }, I: { item: 'minecraft:iron_ingot' } },
        result: { id: 'grapplemod:long_fall_boots', count: 1 } },
    recovery_compass: { type: 'minecraft:crafting_shaped', pattern: [' I ', 'IBI', ' I '], key: { B: { item: 'cmp:barometer' }, I: { item: 'minecraft:iron_ingot' } },
        result: { id: 'minecraft:recovery_compass', count: 1 } },
    goat_horn: { type: 'minecraft:crafting_shaped', pattern: ['I ', 'IC', ' I'], key: { C: { item: 'cmp:compressor' }, I: { item: 'minecraft:iron_ingot' } },
        result: { id: 'minecraft:goat_horn', count: 1 } },
    // Rounds for two of the old guns, without a part. The shotgun takes the 12 gauge that people make already.
    pistol_rounds: { type: 'minecraft:crafting_shaped', pattern: ['GGG', 'GCG', 'GGG'], key: { C: { item: 'create:copper_sheet' }, G: { item: 'minecraft:gunpowder' } },
        result: { id: 'tacz:ammo', count: 14, components: { 'minecraft:custom_data': { AmmoId: 'tacz:45acp' } } } },
    rifle_rounds: { type: 'minecraft:crafting_shaped', pattern: ['GGG', 'GBG', 'GGG'], key: { B: { item: 'create:brass_sheet' }, G: { item: 'minecraft:gunpowder' } },
        result: { id: 'tacz:ammo', count: 8, components: { 'minecraft:custom_data': { AmmoId: 'tacz:792x57' } } } },
    // In a Basin under the Press. The kit has both, and the burner for the hot ones. A Press packs any three loose gunpowder and a Mixer
    // melts every single one, so the shells take it packed and nothing in a Mixer takes any.
    refined_radiance_casing: { type: 'create:compacting', heat_requirement: 'heated', ingredients: cmpWreckIn({ 'cmp:airship_rib': 1, 'create:iron_sheet': 8 }),
        results: [{ id: 'create:refined_radiance_casing', count: 8 }] },
    shadow_steel_casing: { type: 'create:compacting', heat_requirement: 'heated', ingredients: cmpWreckIn({ 'cmp:heat_shield': 1, 'create:iron_sheet': 8 }),
        results: [{ id: 'create:shadow_steel_casing', count: 8 }] },
    shrapnel_shell: { type: 'create:compacting', ingredients: cmpWreckIn({ 'cmp:detonator': 1, 'createbigcannons:packed_gunpowder': 2, 'createbigcannons:shot_balls': 4 }),
        results: [{ id: 'createbigcannons:shrapnel_shell', count: 4, components: cmpWreckFuze('proximity') }] },
    smoke_shell: { type: 'create:compacting', ingredients: cmpWreckIn({ 'cmp:detonator': 1, 'createbigcannons:packed_gunpowder': 2, 'minecraft:charcoal': 4 }),
        results: [{ id: 'createbigcannons:smoke_shell', count: 4, components: cmpWreckFuze('impact') }] },
    drop_mortar_shell: { type: 'create:compacting', ingredients: cmpWreckIn({ 'cmp:detonator': 1, 'createbigcannons:packed_gunpowder': 2, 'minecraft:feather': 4 }),
        results: [{ id: 'createbigcannons:drop_mortar_shell', count: 8, components: cmpWreckFuze('impact') }] },
    // Loaded, one more in the barrel. As text: a number in a recipe becomes a byte, and TaCZ would read an empty gun.
    old_pistol: { type: 'create:compacting', ingredients: cmpWreckIn({ 'cmp:gun_body': 1, 'create:iron_sheet': 4 }),
        results: [{ id: 'tacz:modern_kinetic_gun', count: 1,
            components: { 'minecraft:custom_data': '{GunId:"tacz:m1911",GunFireMode:"SEMI",GunCurrentAmmoCount:7,HasBulletInBarrel:1b}' } }] },
    // In a Basin under the Mixer.
    pearlescent_levitite: { type: 'create:mixing', heat_requirement: 'heated', ingredients: cmpWreckIn({ 'cmp:floating_stone': 1, 'minecraft:cobblestone': 8 }),
        results: [{ id: 'aeronautics:pearlescent_levitite', count: 8 }] },
    beacon: { type: 'create:mixing', heat_requirement: 'heated', ingredients: cmpWreckIn({ 'cmp:floating_stone': 1, 'cmp:lens': 4, 'minecraft:glass': 8 }),
        results: [{ id: 'minecraft:beacon', count: 1 }] },
    enchanted_golden_apple: { type: 'create:mixing', heat_requirement: 'heated', ingredients: cmpWreckIn({ 'cmp:medicine': 4, 'minecraft:golden_apple': 1 }),
        results: [{ id: 'minecraft:enchanted_golden_apple', count: 1 }] },
    splash_potion: { type: 'create:mixing', ingredients: cmpWreckIn({ 'cmp:medicine': 1, 'minecraft:melon_slice': 3, 'minecraft:glass_bottle': 1 }),
        results: [{ id: 'minecraft:splash_potion', count: 1, components: { 'minecraft:potion_contents': { potion: 'minecraft:long_regeneration' } } }] },
    // Its own effect and name: a real potion of Healing turns into Harming in a Mixer, and that into arrows that go through armour.
    lingering_potion: { type: 'create:mixing', ingredients: cmpWreckIn({ 'cmp:medicine': 1, 'cmp:compressor': 1, 'minecraft:glass_bottle': 1 }),
        results: [{ id: 'minecraft:lingering_potion', count: 1, components: { 'minecraft:item_name': '"Healing Cloud"',
            'minecraft:potion_contents': { custom_effects: [{ id: 'minecraft:instant_health', amplifier: 1, duration: 1 }] } } }] },
    // Under the Saw.
    end_rod: { type: 'create:cutting', processing_time: 50, ingredients: [{ item: 'cmp:lens' }], results: [{ id: 'minecraft:end_rod', count: 8 }] },
    // In Mechanical Crafters: a wheel, a bomb with its nose up, and the rest as it looks. All of them lie inside the 21 of a Crushing Wheel,
    // so one wall makes them all.
    gyroscope: { type: 'create:mechanical_crafting', pattern: [' BBB ', 'BBABB', 'BARAB', 'BBABB', ' BBB '],
        key: { B: { item: 'create:brass_sheet' }, A: { item: 'cmp:barometer' }, R: { item: 'cmp:airship_rib' } }, result: { id: 'aeroworks:gyroscope', count: 1 } },
    he_bomb: { type: 'create:mechanical_crafting', pattern: [' I ', 'GDG', 'GRG', 'GDG', 'I I'],
        key: { I: { item: 'create:iron_sheet' }, G: { item: 'minecraft:gunpowder' }, D: { item: 'cmp:detonator' }, R: { item: 'cmp:airship_rib' } },
        result: { id: 'cbcmoreshells:he_bomb', count: 8, components: cmpWreckFuze('impact') } },
    old_shotgun: { type: 'create:mechanical_crafting', pattern: ['BBGS', ' PPP'],
        key: { B: { item: 'createimmersivetacz:gun_barrel' }, G: { item: 'cmp:gun_body' }, S: { item: 'cmp:shock_absorber' }, P: { tag: 'minecraft:planks' } },
        result: { id: 'tacz:modern_kinetic_gun', count: 1, components: { 'minecraft:custom_data': { GunId: 'tacz:db_short', GunFireMode: 'SEMI' } } } },
    old_rifle: { type: 'create:mechanical_crafting', pattern: ['  L  ', 'BBGSS', '  PPP'],
        key: { L: { item: 'cmp:lens' }, B: { item: 'createimmersivetacz:gun_barrel' }, G: { item: 'cmp:gun_body' }, S: { item: 'cmp:shock_absorber' }, P: { tag: 'minecraft:planks' } },
        result: { id: 'tacz:modern_kinetic_gun', count: 1, components: { 'minecraft:custom_data': { GunId: 'tacz:kar98', GunFireMode: 'SEMI' } } } },
    wrought_iron_drop_mortar_end: { type: 'create:mechanical_crafting', pattern: ['SES'],
        key: { S: { item: 'cmp:shock_absorber' }, E: { item: 'createbigcannons:wrought_iron_cannon_end' } }, result: { id: 'createbigcannons:wrought_iron_drop_mortar_end', count: 1 } },
    radar_warning_receiver: { type: 'create:mechanical_crafting', pattern: [' T ', 'BAB', 'BAB'],
        key: { T: { item: 'minecraft:redstone_torch' }, B: { item: 'create:brass_sheet' }, A: { item: 'cmp:barometer' } }, result: { id: 'create_radar:radar_warning_receiver', count: 1 } },
    blaze_burner: { type: 'create:mechanical_crafting', pattern: [' N ', 'SES', ' C '],
        key: { N: { item: 'cmp:rocket_nozzle' }, S: { item: 'cmp:heat_shield' }, E: { item: 'create:empty_blaze_burner' }, C: { item: 'cmp:compressor' } },
        result: { id: 'create:blaze_burner', count: 1 } },
    // Two rounds past three Deployers and a Press.
    thruster: { type: 'create:sequenced_assembly', ingredient: { item: 'cmp:rocket_nozzle' }, transitional_item: { id: 'cmp:unfinished_thruster' }, loops: 2,
        sequence: ['cmp:compressor', 'cmp:heat_shield', 'create:brass_sheet'].map(id => cmpWreckStep('create:deploying', { item: id })).concat(cmpWreckStep('create:pressing', [])),
        results: [{ id: 'createpropulsion:thruster', count: 1, components: CMP_WRECK_TANK }] },
}
// People make three of these ids without a part too, as other guns, other rounds and other potions. So their other recipes stay, and they go
// where every gun and potion goes when somebody dies.
const CMP_WRECK_SHARED = ['tacz:modern_kinetic_gun', 'tacz:ammo', 'minecraft:splash_potion']
const CMP_WRECK_THINGS = Object.keys(CMP_WRECK_RECIPES).map(name => (CMP_WRECK_RECIPES[name].result || CMP_WRECK_RECIPES[name].results[0]).id)
    .filter(id => CMP_WRECK_SHARED.indexOf(id) < 0)

ServerEvents.recipes(event => {
    // No other way to any of them, or a part is worth less. The blue-green Levitite too: one colour, the hanging rocks'. A dyed chest
    // would wash out in a cauldron under its old name.
    CMP_WRECK_THINGS.concat(['aeronautics:levitite']).forEach(id => event.remove({ output: id }))
    event.remove({ id: 'aeronautics:mixing/levitite_blend' })
    event.remove({ id: 'minecraft:shulker_box_coloring' })
    event.remove({ id: 'minecraft:tipped_arrow' }) // eight arrows out of one Healing Cloud, four hearts each, shot at a friend
    Object.keys(CMP_WRECK_RECIPES).forEach(name => event.custom(CMP_WRECK_RECIPES[name]).id('cmp:s3/wreck/' + name))
    // A Press over a Basin also runs every square of one thing from the crafting table: 4 iron sheets went into sheet metal and 9 into
    // radar plating, rib or no rib, and 4 iron ingots, thrown in for sheets, into a trapdoor. Create's machines leave out a recipe whose
    // id ends like this. By hand all three stay.
    ;['createdeco:iron_sheet_metal', 'create_radar:cutting/radar_plate', 'minecraft:iron_trapdoor'].forEach(id => event.forEachRecipe({ id: id }, recipe => recipe.id(id + '_manual_only')))
})

ServerEvents.tags('item', event => {
    // What falls where its carrier dies, or logs out in a fight (cmpwar's Cargo): the parts and what is made straight out of them. The
    // mod's own list has gunpowder and netherite.
    event.add('cmpwar:drops_on_death', CMP_WRECK_PIECES.concat(CMP_WRECK_THINGS, ['cmp:unfinished_thruster', 'aeronautics:levitite']))
    event.removeAll('minecraft:beacon_payment_items') // a beacon is a lamp here, its powers stay off
})

ServerEvents.tags('block', event => {
    event.add('minecraft:beacon_base_blocks', ['#minecraft:mineable/axe', '#minecraft:mineable/pickaxe'])
    event.add('sable:light', 'create:refined_radiance_casing') // an Airship Plate weighs 0.5, as much as a plank
    event.add('sable:super_heavy', 'create:shadow_steel_casing') // a Black Plate weighs 4, as much as a block of iron
})

// The quest book's tick for the first of them. What the shop sells or a crate may hold whole doesn't count, and of the shared ids only
// what takes a part. Nor does the compass out of the first crate: the bar would pass over the piece from the old gun, in the ice alone.
CMP_WRECK_THINGS.filter(id => !/golden_apple|blaze_burner|goat_horn|recovery_compass/.test(id)).forEach(id => PlayerEvents.inventoryChanged(id, event => cmpQuestDone(event.player, 'made_one')))
;['tacz:modern_kinetic_gun', 'minecraft:splash_potion'].forEach(id => PlayerEvents.inventoryChanged(id, event => {
    if (/tacz:(m1911|db_short|kar98)|long_regeneration/.test(String(event.item.getComponentsPatch()))) cmpQuestDone(event.player, 'made_one')
}))
