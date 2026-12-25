// ignored: true
// Off while the new land is only looked at (look_around.js, 2026-12-24): it belongs to the island map or to a player's first start. KubeJS skips the file.
// Veins and what their materials make (the blocks and items are the CMP Veins mod, cmpveins/).
//
// Season 3's veins are ore in the ground (worldgen/s3/veins.py), dug by hand or with the bore. Create: Rock & Stone stays installed because
// its deposit blocks are the coloured rocks that mark the veins, but nothing mines them any more: every mining recipe and every recipe for
// its machines is out, and its items are hidden.
//
// The marker rocks are protected the way lootr_protection.js protects Lootr containers: no drill, saw, bore or Big Cannons shot breaks them,
// nothing moves them, no airship assembles them, and only a player in creative mode breaks one by hand. Rock & Stone itself already makes
// them blast-proof (resistance 1200) and drop nothing. Vein ore refuses cannon shots too; its other rules are in cmpveins (the tag
// cmpveins:vein_ores) and startup_scripts/s3_ores.js.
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

    // Oil sand melts into crude oil in a heated mixer (#5): a Create Propulsion solid burner on charcoal heats it, no
    // blaze needed. The Diesel Generators tower then splits 100 mB crude into 50 mB diesel and 50 mB gasoline on
    // ordinary heat (the mod's own crude_oil distillation), so one oil sand gives 125 mB of each and 4 oil sand a
    // bucket of fuel. Nothing gives oil sand in Season 3; its crude oil comes from the wells.
    event.custom({
        type: 'create:mixing',
        ingredients: [{ item: 'cmpveins:oil_sand' }],
        results: [{ id: 'createdieselgenerators:crude_oil', amount: 250 }],
        heat_requirement: 'heated'
    }).id('cmp:s2/mixing/crude_oil')

    // Sulfur and charcoal mix into gunpowder, the only source of it in Season 2 (#7, #31; s2_recipes.js takes out the
    // others). Playtest number: one of each makes two.
    event.custom({
        type: 'create:mixing',
        ingredients: [{ item: 'cmpveins:sulfur' }, { item: 'minecraft:charcoal' }],
        results: [{ id: 'minecraft:gunpowder', count: 2 }]
    }).id('cmp:s2/mixing/gunpowder')

    // The pressed mechanism replaces Create: Ages' andesite mechanism as the base of the cast iron and
    // bronze cannon mechanisms (artillery_mechanisms.js).
    event.custom({
        type: 'create:pressing',
        ingredients: [{ item: 'create:andesite_alloy' }],
        results: [{ id: 'cmpveins:pressed_mechanism' }]
    }).id('cmp:s2/pressing/pressed_mechanism')
})

const CmpDepositTagKey = Java.loadClass('net.minecraft.tags.TagKey')
const CmpDepositRegistries = Java.loadClass('net.minecraft.core.registries.Registries')
const CmpDepositId = Java.loadClass('net.minecraft.resources.ResourceLocation')
const CMP_SHOT_PROOF = ['create_rns:deposit_blocks', 'cmpveins:vein_ores']
    .map(tag => CmpDepositTagKey.create(CmpDepositRegistries.BLOCK, CmpDepositId.parse(tag)))

ServerEvents.tags('item', event => {
    event.add('c:hidden_from_recipe_viewers', /^create_rns:/)
    event.add('c:hidden_from_recipe_viewers', /^cmpveins:.*_deposit$/)
})

ServerEvents.tags('block', event => {
    event.add('create:non_breakable', '#create_rns:deposit_blocks')
    event.add('create:non_movable', '#create_rns:deposit_blocks')
    event.add('simulated:non_movable', '#create_rns:deposit_blocks')
})

NativeEvents.onEvent('rbasamoyai.createbigcannons.events.ProjectileDamageEvent', event => {
    // An error thrown from a NativeEvents handler is not caught by KubeJS: it would crash the server.
    try {
        let state = event.getLevel().getBlockState(event.getPos())
        if (CMP_SHOT_PROOF.some(tag => state['is(net.minecraft.tags.TagKey)'](tag))) event.setCanceled(true)
    } catch (err) {
        console.error('deposit protection (Big Cannons shot): ' + err)
    }
})

BlockEvents.broken(event => {
    if (event.block.hasTag('create_rns:deposit_blocks') && !(event.player && event.player.isCreative())) event.cancel()
})
