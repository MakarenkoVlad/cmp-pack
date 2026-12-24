// Season 2 bans (#27, #34) and the recipe audit (#33, below): no Ender Chests, Ender Pearls, Eyes of Ender or chest
// boats, crafted or found; gunpowder only from sulfur, levitite only from the shop, no metal from rock or sand.
// Season 3 kept these and gave back plain boats, the bore, kelp and the template copy recipe (docs/design/s3-build.md).
//
// Use is banned server-wide in pack/config/openpartiesandclaims-server.toml (completelyDisabledItemInteractions:
// ender chests, pearls, eyes, #minecraft:chest_boats; completelyDisabledBlockInteractions: ender chests),
// in a claim or not: nobody throws a pearl (so no pearl stasis either), uses an eye, places a chest boat, or places or opens an
// Ender Chest. The block ban also stops one being mined, so a placed one would be an unbreakable block (linuxchr, 2026-11-05).
// Here every recipe that makes one goes, and EMI hides them (the c:hidden_from_recipe_viewers tag, as numismatics.js
// does). S2 has no loot chests (no structures), no endermen (cmpwar noHostileMobs) and no villagers, and Create Sifting
// left the pack in stage 1, so nothing else makes them.
// The bore (the borehead bearing and its rockcutting wheel) was out in Season 2, because it cut any block with no claim check.
// cmpwar keeps it off homes, the harbour and the four places now.
const CMP_S2_BANNED = [
    // No villagers this season (cmpwar [mobs] keptOut), so none of Easy Villagers' machines: the iron farm and the breeder are metal
    // from nothing, the rest have nothing to hold.
    'easy_villagers:iron_farm', 'easy_villagers:breeder', 'easy_villagers:converter', 'easy_villagers:auto_trader', 'easy_villagers:trader',
    'easy_villagers:farmer', 'easy_villagers:incubator',
    'minecraft:ender_chest', 'minecraft:ender_eye', 'minecraft:ender_pearl', '#minecraft:chest_boats',
    // The molotov stays out until it works on airships. The barrel, pressing tub, tap and freezer were out in Season 2, whose only
    // brew setup stood in the townhall; now anybody can have a bar at home (s2_drinks.js).
    'kaleidoscope_tavern:molotov',
    // Minecart contraptions are out: moving machines stay in the city, each with its own check against plot lines, but this one
    // was taken out instead (Vlad, 2026-11-05). The same config line stops a creative copy being placed. No recipe takes one.
    'create:cart_assembler',
    // FTB Quests is here for its Quest Book alone. Its task screens can be set Indestructible by the crew that places one
    // and a 3x3 to 7x7 screen puts its other blocks down across plot and claim lines: a wall nobody can mine. The
    // configurator and the loot crate opener have no use without them (no loot crates, no rewards). The book keeps its recipe.
    'ftbquests:screen_1', 'ftbquests:screen_3', 'ftbquests:screen_5', 'ftbquests:screen_7', 'ftbquests:task_screen_configurator',
    'ftbquests:loot_crate_opener',
    // The Grappling Hook Mod (2026-11-13) stays for its hook, double hook, motor, magnet and long fall boots. Two of its gadgets
    // are out: the Ender Staff costs 2 quartz and a stick after the pearl swap and throws its holder about 25 blocks, and the
    // Porta-Rocket is flight for 3 iron and a firework. Both run on the player's own game, so no server setting limits them.
    'grapplemod:ender_staff', 'grapplemod:rocket',
    // Simulated Addition's Floatite and Ballasite: their recipes take things the season has no source of, and Floatite is hull
    // material for boats. Shown with no recipe rather than with one nobody can finish.
    'simulated_addition:floatite', 'simulated_addition:ballasite',
    // No water wheels this season (Vlad, 2026-11-13: "waterwheels remove them"). Only their two recipes go, so a wheel that
    // already stands keeps turning and one in a chest can still be placed. Nothing else takes a wheel but the large wheel
    // and a crushing recipe that turns one into wood chips. Hand cranks, windmills and engines are what is left.
    'create:water_wheel', 'create:large_water_wheel'
    // The Re-Packager (create:repackager) was in this list for a day, 2026-11-11: an order short of its items still left
    // as a full package, so metal came from nothing (Create #8082, #8600, #8155). It is back since cmpfixes 0.38.7, which
    // lets a Re-Packager send out only what came in (cmpfixes/README.md, "A Re-Packager makes items out of nothing").
    // If a server ever says at its start that the Re-Packager guard does not fit, it goes back in here and in the OPAC
    // config's completelyDisabledItemInteractions.
]
// Only the bore digs ore fast (Season 3), so Create's Mechanical Drill and Create Encased's eight go. Big Cannons' cannon drill and
// Power Grid's portable drill stay.
const CMP_S3_DRILLS = ['create:mechanical_drill'].concat(
    ['brass', 'copper', 'creative', 'industrial_iron', 'railway', 'refined_radiance', 'shadow_steel', 'weathered_iron']
        .map(casing => 'createcasing:' + casing + '_mechanical_drill'))
// Thrusters come from the oil wells and guns are worked by people (Vlad, 2026-12-22: "Put it on test"; docs/design/s3-build.md, "Step
// one of the plan"). Nobody crafts these any more and the recipe viewer hides them. What somebody owns already keeps working.
// The plain thruster is not in here: it loses its recipe below and keeps showing, so people see what the wells are for.
const CMP_S3_GONE = [
    'createpropulsion:solid_fuel_thruster', 'createpropulsion:liquid_vector_thruster', 'createpropulsion:ion_thruster', 'createpropulsion:vector_thruster',
    // The radar mod's robot gun finds, leads, turns and fires with nobody near, and the plane radar needs nobody to turn it. The radar
    // bearing and its screen stay, and with them the Network Controller (create_radar:network_filterer) and the three filters in its
    // recipe: a monitor gets its radar only through it.
    'create_radar:plane_radar', 'create_radar:auto_yaw_controller', 'create_radar:auto_pitch_controller', 'create_radar:fire_controller',
    'create_radar:binoculars', 'create_radar:radar_safe_zone_designator', 'create_radar_firearc:yaw_fire_arc_filter',
    'create_radar_firearc:pitch_fire_arc_filter', 'createdieselgenerators:chemical_turret',
    // Big rockets are the one thing that hits from 3.6 km. The medium rail has no rocket of its own, it was only a part of the big one.
    'cbcatfix:big_ap_rocket', 'cbcatfix:big_he_rocket', 'cbcatfix:big_heat_rocket', 'cbcatfix:big_rocket_rail', 'cbcatfix:big_rocket_rail_breech',
    'cbc_at:wrought_iron_medium_rocket_rail', 'cbc_at:wrought_iron_medium_rocket_rail_breech',
    // 12 of the 15 big shells: solid shot, AP shot and the HE shell stay. The drop mortar fires nothing but its own shell.
    'createbigcannons:ap_shell', 'createbigcannons:shrapnel_shell', 'createbigcannons:smoke_shell', 'createbigcannons:fluid_shell',
    'createbigcannons:bag_of_grapeshot', 'createbigcannons:mortar_stone', 'createbigcannons:drop_mortar_shell',
    'createbigcannons:wrought_iron_drop_mortar_end', 'cbcatfix:flak_shell', 'cbcatfix:heat_shell', 'cbcatfix:heavy_he_shell', 'cbcatfix:hesh_shell',
    // 5 of the 7 autocannon rounds: AP and flak stay (autocannon_ammo.js).
    'cbc_at:he_item', 'cbc_at:hei_item', 'cbc_at:apds_item', 'cbc_at:apdsfs_item', 'createbigcannons:machine_gun_round', 'createbigcannons:empty_machine_gun_round',
    // 6 of the heavy autocannon's 7: AP stays, as for the small one. Its HE rounds burst hard enough to beat a Protection Block in seconds.
    'cbc_at:ha_apds_item', 'cbc_at:ha_apdsfs_item', 'cbc_at:ha_he_item', 'cbc_at:ha_heat_item', 'cbc_at:ha_hef_item', 'cbc_at:ha_smoke_item',
    // 6 of the 8 fuzes: impact and proximity stay.
    'createbigcannons:delayed_impact_fuze', 'createbigcannons:inertia_fuze', 'createbigcannons:delayed_inertia_fuze', 'createbigcannons:timed_fuze',
    'createbigcannons:wired_fuze', 'create_radar:guided_fuze',
    // Shells with the charge built in, and the cluster shell, which is the twelfth. Two special recipes make most of them
    // (CMP_S3_GONE_RECIPES), so there is no output to remove by.
    'cbc_at:cluster', 'cbc_at:grapeshot_cartridge', 'cbc_at:grapeshot_caseless',
].concat(['solid', 'armor_piercing', 'armor_piercing_shell', 'high_explosive', 'shrapnel', 'smoke', 'fluid_shell', 'cluster']
    .reduce((all, shell) => all.concat(['cbc_at:' + shell + '_cartridge', 'cbc_at:' + shell + '_caseless']), []))
const CMP_S3_GONE_RECIPES = ['cbc_at:munition/cluster_munition_assembly', 'cbc_at:munition/caseless_munition_assembly']

ServerEvents.recipes(event => {
    CMP_S2_BANNED.forEach(output => event.remove({ output: output }))
    CMP_S3_DRILLS.forEach(output => event.remove({ output: output }))
    CMP_S3_GONE.forEach(output => event.remove({ output: output }))
    CMP_S3_GONE_RECIPES.forEach(id => event.remove({ id: id }))
    event.remove({ output: 'createpropulsion:thruster' })
    // Three recipes cost beginners whole evenings (Fort_SouZa, laptoppunk and bLoHa, December 2026), so each is short now. The Precision
    // Mechanism is in 68 other recipes: the same parts, but once round instead of five times, and it never fails (1 in 5 did).
    event.remove({ id: 'create:sequenced_assembly/precision_mechanism' })
    const halfMechanism = 'create:incomplete_precision_mechanism'
    event.custom({
        type: 'create:sequenced_assembly',
        ingredient: { tag: 'c:plates/gold' },
        transitional_item: { id: halfMechanism },
        loops: 1,
        sequence: [{ item: 'create:cogwheel' }, { item: 'create:large_cogwheel' }, { tag: 'c:nuggets/iron' }].map(part => ({
            type: 'create:deploying', ingredients: [{ item: halfMechanism }, part], results: [{ id: halfMechanism }]
        })),
        results: [{ id: 'create:precision_mechanism' }]
    }).id('cmp:s3/sequenced_assembly/precision_mechanism')
    // Every hand gun's Firing Mechanism took a Deployer and a Rotation Speed Controller in Mechanical Crafters: iron, on a crafting table.
    event.remove({ id: 'createimmersivetacz:firing_mechanism' })
    event.shaped('createimmersivetacz:firing_mechanism', ['FIL', ' CI'], { F: 'minecraft:flint_and_steel', I: '#c:ingots/iron', L: 'create:large_cogwheel', C: 'create:cogwheel' })
        .id('cmp:s3/crafting/firing_mechanism')
    // The HE shell took Packed Guncotton and Mechanical Crafters. The same 5 iron and 2 gunpowder, on a crafting table. Shaped, or a
    // Mixer over iron and gunpowder would make shells.
    event.remove({ id: 'createbigcannons:he_shell' })
    event.shaped('createbigcannons:he_shell', [' I ', 'IGI', 'IGI'], { I: '#c:ingots/iron', G: '#createbigcannons:gunpowder' }).id('cmp:s3/crafting/he_shell')
    // The cobblestone generator is the one recipe that took a drill.
    event.replaceInput({ id: 'createcobblestone:mechanical_generator' }, 'create:mechanical_drill', 'create:mechanical_saw')
    // A faster start (Season 3). The bore's cutting wheel took a crushing wheel, which needs 21 mechanical crafters first. The
    // protection block took obsidian, which needs a diamond pickaxe.
    event.replaceInput({ id: 'offroad:rockcutting_wheel' }, 'create:crushing_wheel', 'create:millstone')
    // The first ship steers with a throttle lever, and brass comes later: andesite casing, as in the steering wheel. A stick over the
    // casing is Create's Analog Lever already, so a lever goes between the two.
    event.remove({ id: 'simulated:throttle_lever' })
    event.shaped('simulated:throttle_lever', ['S', 'L', 'C'], { S: 'minecraft:stick', L: 'minecraft:lever', C: 'create:andesite_casing' })
        .id('cmp:s3/crafting/throttle_lever')
    // The world holds none of Create's coloured stones, and asurine is in four recipes that are no decoration: andesite.
    const andesite = { 'create:cut_asurine': 'create:cut_andesite', 'create:polished_cut_asurine': 'create:polished_cut_andesite', 'create:polished_cut_asurine_slab': 'create:polished_cut_andesite_slab', 'create:asurine': 'minecraft:andesite' }
    Object.keys(andesite).forEach(stone => ['cccbridge', 'create_aeronautics_throwable_rope_connector'].forEach(mod => event.replaceInput({ mod: mod, input: stone }, stone, andesite[stone])))
    event.replaceInput({ id: 'cmpwar:protection_block' }, 'minecraft:obsidian', 'minecraft:iron_ingot')
    // The smithing upgrades that put the two banned gadgets onto a hook.
    event.remove({ id: 'grapplemod:smithing/hook_ender' })
    event.remove({ id: 'grapplemod:smithing/hook_rocket' })
    // Lava: pools in the world, and Create's own Mixer recipe, cobblestone into 50 mB of lava over a superheated burner (back on
    // 2026-11-13, Vlad: "bring back lava superheated smelting in mixer recipe"). Superheat here needs a fuelled burner
    // (Diesel Generators' Burner, Power Grid's Basin Heater, Propulsion's Liquid Burner on diesel or gasoline) or, since
    // netherrack came back on 2026-11-17 (below), a blaze cake in a blaze burner. Diesel Generators' bulk fermenting stays out: it made lava from cobblestone over plain heat.
    event.remove({ id: 'createdieselgenerators:bulk_fermenting/lava' })
    // Quartz takes the pearl's and the eye's place in every recipe that used one: the chunk loader (pearl), the
    // wireless modem (pearl) and the advanced modem (eye) (#34), and anything else, which would otherwise have no
    // source at all. It was amethyst in Season 2, from deposits and generators that are gone; quartz is in the gold veins.
    event.replaceInput({ input: 'minecraft:ender_pearl' }, 'minecraft:ender_pearl', 'minecraft:quartz')
    event.replaceInput({ input: 'minecraft:ender_eye' }, 'minecraft:ender_eye', 'minecraft:quartz')
    // Recipe audit (#33, stage 2): the Nether is locked, so nothing gave netherrack (until 2026-11-17: the
    // mixer recipe below), and the empty blaze burner needs one. Charcoal stands in. That makes the Diesel Generators liquid burner (the refinery's heat, #5) craftable; a
    // blaze burner still needs a blaze to work, and filled ones come from the shop only.
    event.replaceInput({ output: 'create:empty_blaze_burner' }, '#c:netherracks', 'minecraft:charcoal')
    // Survival cannon parts don't join until welded, and casting is out, so the welder is the only way to a cast iron, steel or bronze
    // cannon. It took a filled burner, 16 Cog in the shop: an empty one instead (progression audit, 2026-11-05). Both of its recipes.
    event.replaceInput({ output: 'createbigcannons:cannon_welder' }, 'create:blaze_burner', 'create:empty_blaze_burner')
    // Bronze alloys took cinder flour, which needs netherrack: 43 items out of reach (same audit).
    event.replaceInput({ output: 'createbigcannons:bronze_ingot' }, 'create:cinder_flour', 'minecraft:charcoal')
    // No coal ore on the islands: 9 charcoal press into a coal block ("charcoal for coal", #33). The Aeronautics hot-air
    // burner takes a coal block (tag aeronautics:burner_fire), and the block crafts back into coal for anything else.
    event.shapeless('minecraft:coal_block', ['9x minecraft:charcoal']).id('cmp:s2/coal_block_from_charcoal')

    // Mineral stand-ins (#33): the Nether is locked and the veins hold iron, copper, zinc, gold, redstone and quartz only, so these
    // minerals have no source. Each is swapped in every recipe for an item a crew gets: quartz (the gold veins) for lapis, sulfur for
    // glowstone dust and blaze powder. Lapis unblocks Power Grid's integrated circuit, which computercraft.js puts in
    // every CC advanced recipe (advanced computers, turtles, pocket computers, the advanced modem); glowstone the
    // tracer tip and Power Grid's lamps and tubes; blaze powder the tracer tip, HEI autocannon rounds and congealed
    // nitro. Diamond and netherite come from one of the four places; emerald and the other Nether and End minerals stay without
    // a source (beacons).
    // Real lapis is back for the enchanting table alone (Vlad, 2026-11-16): washing crushed copper gives it (below). The
    // lapis block keeps its own recipe, 9 lapis: swapped, 9 quartz would make a block and the block 9 lapis.
    // Armour trims take any of 11 minerals by a tag that holds lapis: swapped, they would take quartz alone.
    event.replaceInput({ input: 'minecraft:lapis_lazuli', not: [{ id: 'minecraft:lapis_block' }, { type: 'minecraft:smithing_trim' }] }, 'minecraft:lapis_lazuli', 'minecraft:quartz')
    event.replaceInput({ input: 'minecraft:glowstone_dust' }, 'minecraft:glowstone_dust', 'cmpveins:sulfur')
    event.replaceInput({ input: 'minecraft:blaze_powder' }, 'minecraft:blaze_powder', 'cmpveins:sulfur')
    // After those two swaps Big Cannons' tracer tip is two sulfur and nothing else. A Mixer also runs shapeless crafting, so every
    // basin with sulfur in it made tracer tips beside its own recipe (seen with soul sand and netherrack). Shaped, the same two
    // sulfur work on a crafting table and in a Mechanical Crafter, and no Mixer takes them.
    event.remove({ id: 'createbigcannons:tracer_tip' })
    event.shaped('4x createbigcannons:tracer_tip', ['S', 'S'], { S: 'cmpveins:sulfur' }).id('cmp:s3/crafting/tracer_tip')
    // The fire charge is gunpowder, sulfur and coal now, and the basin that mixes gunpowder from sulfur and charcoal holds all three:
    // the Mixer made its own gunpowder into fire charges. Shaped as well.
    event.remove({ id: 'minecraft:fire_charge' })
    event.shaped('3x minecraft:fire_charge', ['G', 'S', 'C'], { G: 'minecraft:gunpowder', S: 'cmpveins:sulfur', C: ['minecraft:coal', 'minecraft:charcoal'] })
        .id('cmp:s3/crafting/fire_charge')
    // The two swaps above only reach a recipe this script can read. Create: Addictives writes the results of 20 of its
    // recipes in an older form, which the game takes and this script does not, so its LSD, Unstable Mix (meth,
    // Adderall), DMT and Benadryl kept asking for glowstone dust and blaze powder (eclypsie, 2026-11-16). Those 20 are in
    // pack/kubejs/data/addictives/recipe/ again, in the form of today, the four with sulfur written in.
    // Nether wart has no stand-in: one red mushroom and two sulfur mix into one (Vlad, 2026-11-16: "just lets do recipe
    // for nether wart"). DMT takes it, and it grows on soul sand (below) like any wart. Real blaze powder and glowstone dust
    // still have no source, so no brewing stand runs; Create's own mixer brewing is a server setting (allowBrewingInMixer,
    // server/config/create-server.toml).
    event.custom({
        type: 'create:mixing',
        ingredients: [{ item: 'minecraft:red_mushroom' }, { item: 'cmpveins:sulfur' }, { item: 'cmpveins:sulfur' }],
        results: [{ id: 'minecraft:nether_wart' }]
    }).id('cmp:s2/mixing/nether_wart')

    // Netherrack and soul sand come from sulfur (Season 3), since the one kit holds neither: sulfur, a cobblestone and 100 mB of
    // lava make a netherrack, sulfur and a sand a soul sand. No heat for either. What netherrack opens: the template copy recipe
    // (smithing_templates.js) and, crushed, cinder flour: the blaze cake (superheat on a blaze burner), Addictives' Narcan powder
    // and Benadryl, and Create's glowstone dust from a spout of Night Vision potion (mixer brewing is on). Its redstone needs
    // Strength, so blaze powder, which still has no source, and its gunpowder stays out (below). Soul sand grows nether wart,
    // washes into quartz and lights the soul fire that haunts.
    event.custom({
        type: 'create:mixing',
        ingredients: [{ item: 'cmpveins:sulfur' }, { tag: 'c:cobblestones' }, { type: 'neoforge:single', amount: 100, fluid: 'minecraft:lava' }],
        results: [{ id: 'minecraft:netherrack' }]
    }).id('cmp:s2/mixing/netherrack')
    event.custom({
        type: 'create:mixing',
        ingredients: [{ item: 'cmpveins:sulfur' }, { item: 'minecraft:sand' }],
        results: [{ id: 'minecraft:soul_sand' }]
    }).id('cmp:s3/mixing/soul_sand')

    // Ink sacs come from a Mixer (Vlad, 2026-11-20): one charcoal or coal and 250 mB of water make one, with no heat. No squid
    // spawns (cmpwar's [mobs] naturalSpawnsOff), and the shop no longer sells them (it sold 8 for a Sprocket). Glow ink sacs
    // for signs come from these (IntrepidHam asked): Create's haunting turns an ink sac into a glow ink sac in a fan's stream
    // through soul fire or a soul campfire (soul sand, above). No loop: an ink sac mills or cuts into 2 black dye, and
    // no dye goes back into coal or charcoal. A basin full of charcoal makes ink, not coal blocks: a Mixer leaves the 9-alike
    // shapeless recipes (9 charcoal into a coal block, above) to the Press (allowShapedSquareInPress).
    event.custom({
        type: 'create:mixing',
        ingredients: [{ tag: 'minecraft:coals' }, { type: 'neoforge:single', amount: 250, fluid: 'minecraft:water' }],
        results: [{ id: 'minecraft:ink_sac' }]
    }).id('cmp:s2/mixing/ink_sac')

    // Gunpowder comes only from sulfur and charcoal in a mixer (#7, #31; the recipe is in s2_deposits.js). Out go
    // Create's cinder flour + harming potion filling and the 25% gunpowder from washing crushed zinc (the wash keeps its
    // 9 zinc nuggets). Kept: the two round trips that only give gunpowder back (Big Cannons' 9 pinches, Immersive
    // TaCZ's gunpowder fluid pressed back into gunpowder). No mob drops any: cmpwar's noHostileMobs keeps creepers,
    // witches and ghasts out, there are no loot chests, and wandering traders are off (season1.js).
    // Create: Connected's smoking catalyst took netherrack on an empty fan catalyst, and the Nether is locked: coal or charcoal
    // makes it instead (Vlad, 2026-11-07).
    event.remove({ id: 'create_connected:item_application/smoking_catalyst_from_empty' })
    event.custom({
        type: 'create:item_application',
        ingredients: [{ item: 'create_connected:empty_fan_catalyst' }, { tag: 'minecraft:coals' }],
        results: [{ id: 'create_connected:fan_smoking_catalyst' }],
    }).id('cmp:s2/item_application/smoking_catalyst_from_coal')
    // Its sanding catalyst took plain sand only: red sand works too (Vlad, 2026-11-07).
    event.remove({ id: 'create_connected:item_application/sanding_catalyst_from_empty' })
    event.custom({
        type: 'create:item_application',
        ingredients: [{ item: 'create_connected:empty_fan_catalyst' }, [{ item: 'minecraft:sand' }, { item: 'minecraft:red_sand' }]],
        results: [{ id: 'create_connected:fan_sanding_catalyst' }],
    }).id('cmp:s2/item_application/sanding_catalyst_from_sand')
    event.remove({ id: 'create:filling/gunpowder' })
    cmpS2Rewash(event, 'crushed_raw_zinc', 'create:crushed_raw_zinc', [{ id: 'create:zinc_nugget', count: 9 }])
    // Lapis comes only from washing crushed copper, 1 wash in 10, in place of the wash's 50% clay ball (bLoHa's idea; Vlad,
    // 2026-11-16: "Yes, build it").
    // Its one use is the enchanting table: every recipe that took lapis takes quartz (above). Clay keeps Create's other
    // recipes (washing sand 25%, crushing gravel 5%) and the clay in the ground.
    cmpS2Rewash(event, 'crushed_raw_copper', 'create:crushed_raw_copper',
        [{ id: 'create:copper_nugget', count: 9 }, { id: 'minecraft:lapis_lazuli', chance: 0.1 }])

    // Levitite only from the shop (#19): no recipe makes levitite blend (the fluid that sets into levitite).
    event.remove({ id: 'aeronautics:mixing/levitite_blend' })
    event.remove({ output: 'aeronautics:levitite' })
    event.remove({ output: 'aeronautics:pearlescent_levitite' })
    // The Gyroscope only from the shop, at a high price (Vlad, 2026-11-05: "disable gyroscopes and make them buyable in shop"). No recipe
    // needs one. The Gyroscopic Propeller Bearing, the gyroscopic mechanism and the gearbox are other items and stay craftable.
    event.remove({ output: 'aeroworks:gyroscope' })

    // No metal from rock or sand (#34): metal comes from the veins. Washing gravel, red sand and
    // soul sand and grinding tuff keep their other outputs and lose their nuggets.
    cmpS2Rewash(event, 'gravel', 'minecraft:gravel', [{ id: 'minecraft:flint', chance: 0.25 }])
    cmpS2Rewash(event, 'red_sand', 'minecraft:red_sand', [{ id: 'minecraft:dead_bush', chance: 0.05 }])
    cmpS2Rewash(event, 'soul_sand', 'minecraft:soul_sand', [{ id: 'minecraft:quartz', count: 4, chance: 0.125 }])
    event.remove({ id: 'create:milling/tuff' })
    event.remove({ id: 'create:crushing/tuff' })
    event.remove({ id: 'create:crushing/tuff_recycling' })
    event.custom({
        type: 'create:milling', ingredients: [{ item: 'minecraft:tuff' }], processing_time: 150,
        results: [{ id: 'minecraft:flint', chance: 0.25 }]
    }).id('cmp:s2/milling/tuff')
    event.custom({
        type: 'create:crushing', ingredients: [{ tag: 'create:stone_types/tuff' }], processing_time: 350,
        results: [{ id: 'minecraft:flint', chance: 0.25 }]
    }).id('cmp:s2/crushing/tuff')
})

// Create's washing recipe create:splashing/<name> again as cmp:s2/splashing/<name>, with only these results.
function cmpS2Rewash(event, name, input, results) {
    event.remove({ id: 'create:splashing/' + name })
    event.custom({ type: 'create:splashing', ingredients: [{ item: input }], results: results }).id('cmp:s2/splashing/' + name)
}

// A crab trap runs on its own, so what it catches must not become a metal or bone meal.
const CMP_S2_TRAP_SCRAP = ['crabbersdelight:iron_nugget_from_smelting_can', 'crabbersdelight:bone_meal_from_fish_bones']

ServerEvents.recipes(event => {
    CMP_S2_TRAP_SCRAP.forEach(id => event.remove({ id: id }))
})

ServerEvents.tags('item', event => {
    event.add('c:hidden_from_recipe_viewers', CMP_S2_BANNED.concat(CMP_S3_DRILLS, CMP_S3_GONE))
    // Nothing makes these shells in Season 2 (same audit): 294 items that only fill the recipe viewers.
    event.add('c:hidden_from_recipe_viewers', /^cbcmoreshells:/)
    // Thrusters only come from the wells, so they are cargo like the oil: when their carrier dies, or logs out in a fight, they fall on
    // the ground (cmpwar's Cargo) and don't lie in a corpse that he alone can open for an hour.
    event.add('cmpwar:drops_on_death', /^createpropulsion:(\w+_)?thruster$/)
})
