// Autocannon rounds take less gunpowder (Peterhun_ asked, Vlad picked the numbers, 2026-11-16).
// A round took one whole gunpowder to fill, so a rich sulfur vein (125 gunpowder an hour) fed about 25 seconds of
// fire. Filling now takes 3 Pinches of Gunpowder, a third of one (Big Cannons: 1 gunpowder = 9 pinches, both ways),
// in 3 Deployer passes. The flak round, which takes gunpowder itself, gives 4 a craft, not 2: a quarter gunpowder each.
// Left alone: the AP round (no gunpowder), the heavy autocannon's cartridge (Advanced Technologies counts its gunpowder
// in code) and every big cannon charge.
// HE and HE-I had their recipes here too until 2026-12-22. Only AP and flak are left for the small autocannon (CMP_S3_GONE in s2_recipes.js).
ServerEvents.recipes(event => {
    const partlyFilled = 'createbigcannons:partially_filled_autocannon_cartridge'

    event.remove({ id: 'createbigcannons:sequenced_assembly/filling_autocannon_cartridge' })
    event.custom({
        type: 'create:sequenced_assembly',
        ingredient: { item: 'createbigcannons:empty_autocannon_cartridge' },
        transitional_item: { id: partlyFilled },
        loops: 3,
        sequence: [{
            type: 'create:deploying',
            ingredients: [{ item: partlyFilled }, { tag: 'createbigcannons:gunpowder_pinch' }],
            results: [{ id: partlyFilled }]
        }],
        results: [{ id: 'createbigcannons:filled_autocannon_cartridge' }]
    }).id('cmp:autocannon/filling_cartridge')

    // The same shape as the mod's own recipe, 4 out.
    event.remove({ id: 'createbigcannons:flak_autocannon_round' })
    event.custom({
        type: 'minecraft:crafting_shaped',
        category: 'misc',
        pattern: ['S', 'G', 'C'],
        key: { S: { item: 'createbigcannons:shot_balls' }, G: { tag: 'createbigcannons:gunpowder' }, C: { tag: 'c:plates/iron' } },
        result: { id: 'createbigcannons:flak_autocannon_round', count: 4 }
    }).id('cmp:autocannon/flak_autocannon_round')
})
