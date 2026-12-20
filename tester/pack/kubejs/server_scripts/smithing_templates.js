// The first netherite upgrade template is bought with coins in /shop (shop.js). Since Season 3 it can be copied again with the
// vanilla recipe (template + 7 diamonds + netherrack = 2; netherrack from sulfur, s2_recipes.js). The blaze upgrade template still
// comes from the shop alone: Create: Dragons Plus's copy recipe (template + 7 blaze rods + netherrack = 2) is removed. Using a
// template in a smithing table works for both: netherite gear, and a blaze burner into a Blaze Forger (with an anvil) or a
// Blaze Enchanter (with an enchanting table) from Create: Enchantment Industry.
ServerEvents.recipes(event => {
    event.remove({ id: 'create_dragons_plus:crafting/blaze_upgrade_smithing_template' })
})
