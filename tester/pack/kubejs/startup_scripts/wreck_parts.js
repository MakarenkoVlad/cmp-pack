// The parts of the old wrecks (server_scripts/wreck_parts.js makes things of them): three big ones that are shot off, eight small ones out of
// the crates that stand there. A new item needs a full restart, and a player without this script can't join. formattedDisplayName: the same
// name in every language. The third word stands under the name and gives it its colour; without one it says Common.
StartupEvents.registry('item', event => {
    let parts = [['rocket_nozzle', 'Rocket Nozzle', 'epic'], ['airship_rib', 'Airship Rib', 'epic'], ['floating_stone', 'Floating Stone', 'epic'],
        ['barometer', 'Barometer', 'uncommon'], ['lens', 'Lens', 'uncommon'], ['gun_body', 'Gun Body', 'rare'], ['heat_shield', 'Heat Shield', 'uncommon'],
        ['compressor', 'Compressor', 'uncommon'], ['detonator', 'Detonator', 'uncommon'], ['medicine', 'Medicine', 'uncommon'], ['shock_absorber', 'Shock Absorber', 'uncommon']]
    parts.forEach(part => {
        let item = event.create('cmp:' + part[0]).displayName(part[1]).formattedDisplayName().maxStackSize(16).rarity(part[2])
        // Drunk as it is, it heals four hearts. As long as a potion, and no bottle comes back.
        if (part[0] == 'medicine') item.food(food => food.alwaysEdible().effect('minecraft:instant_health', 1, 1, 1)).useAnimation('drink')
    })
    // The engine between two steps of the workshop. Create's own kind of item: one to a slot, with a bar that shows how far it is.
    event.create('cmp:unfinished_thruster', 'create:sequenced_assembly').displayName('Unfinished Thruster').formattedDisplayName()
})

// What is made of them carries its name itself as well: the server writes names too, /market's list, and there client_scripts/wreck_parts.js
// says nothing. scripts/test_wreck_words.py holds the two lists together.
ItemEvents.modification(event => {
    let names = {
        'cbcmoreshells:he_rocket': 'Rocket', 'cbcmoreshells:he_bomb': 'Bomb', 'create:refined_radiance_casing': 'Airship Plate', 'create:shadow_steel_casing': 'Black Plate',
        'minecraft:shulker_box': 'Airship Chest', 'aeronautics:pearlescent_levitite': 'Floating Block', 'minecraft:goat_horn': 'Ship\'s Horn',
        'createbigcannons:drop_mortar_shell': 'Mortar Shell', 'createbigcannons:wrought_iron_drop_mortar_end': 'Drop Mortar', 'create_radar:radar_warning_receiver': 'Radar Warner',
        'createcasing:vertical_refined_radiance_gearbox': 'Vertical Airship Gearbox', 'createcasing:vertical_shadow_steel_gearbox': 'Vertical Black Gearbox',
    }
    Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').ITEM.keySet().forEach(id => {
        let name = /^createcasing:(refined_radiance|shadow_steel)_(.+)$/.exec(String(id))
        if (name != null) names[name[0]] = (name[1] == 'shadow_steel' ? 'Black ' : 'Airship ') + name[2].split('_').map(word => word[0].toUpperCase() + word.substring(1)).join(' ')
    })
    Object.keys(names).forEach(id => event.modify(id, item => item.setItemName(names[id])))
})
