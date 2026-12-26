// What the materials of the CMP Veins mod (cmpveins/) make, and that no Big Cannons shot breaks the rock inside the mountains (the tag
// cmpveins:mountain_rock; its other rules are in the mod).
//
// Create: Rock & Stone stays installed because the deposit blocks of Season 2 in that mod are its kind of block. None stands in this world,
// so every recipe of Rock & Stone is out and its things are hidden.
ServerEvents.recipes(event => {
    event.remove({ type: 'create_rns:mining' })
    event.remove({ mod: 'create_rns' })
    event.remove({ output: /^create_rns:/ })

    // Latex mixes into rubber (belts.js makes belts from rubber).
    event.custom({
        type: 'create:mixing',
        ingredients: [{ item: 'cmprubber:latex' }, { item: 'cmprubber:latex' }],
        results: [{ id: 'cmpveins:rubber' }]
    }).id('cmp:s2/mixing/rubber')

    // Sulfur and charcoal mix into gunpowder, the only way to it (#7, #31; s2_recipes.js takes out the others). Playtest number: one of
    // each makes two.
    event.custom({
        type: 'create:mixing',
        ingredients: [{ item: 'cmpveins:sulfur' }, { item: 'minecraft:charcoal' }],
        results: [{ id: 'minecraft:gunpowder', count: 2 }]
    }).id('cmp:s2/mixing/gunpowder')

    // The pressed mechanism is the base of the cast iron and bronze cannon mechanisms (artillery_mechanisms.js).
    event.custom({
        type: 'create:pressing',
        ingredients: [{ item: 'create:andesite_alloy' }],
        results: [{ id: 'cmpveins:pressed_mechanism' }]
    }).id('cmp:s2/pressing/pressed_mechanism')
})

ServerEvents.tags('item', event => {
    event.add('c:hidden_from_recipe_viewers', /^create_rns:/)
    event.add('c:hidden_from_recipe_viewers', /^cmpveins:(.*_deposit|oil_sand)$/)
})

const CMP_MOUNTAIN_ROCK = Java.loadClass('net.minecraft.tags.TagKey').create(Java.loadClass('net.minecraft.core.registries.Registries').BLOCK,
    Java.loadClass('net.minecraft.resources.ResourceLocation').parse('cmpveins:mountain_rock'))

NativeEvents.onEvent('rbasamoyai.createbigcannons.events.ProjectileDamageEvent', event => {
    // An error thrown from a NativeEvents handler is not caught by KubeJS: it would crash the server.
    try {
        if (event.getLevel().getBlockState(event.getPos())['is(net.minecraft.tags.TagKey)'](CMP_MOUNTAIN_ROCK)) event.setCanceled(true)
    } catch (err) {
        console.error('mountain rock (Big Cannons shot): ' + err)
    }
})
