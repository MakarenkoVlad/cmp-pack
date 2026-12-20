// Kaleidoscope Tavern and World Liquor, the drinks. In Season 2 only the townhall could brew. Now everybody can: the barrel, pressing tub,
// tap and freezer have their recipes back (s2_recipes.js), and the wild grapevines the Tavern adds to the bee trees stay on them, so a
// grapevine to plant comes from a tree near flowers. Aging takes 3 days to the top level and the effects are stronger: Frigulus's
// numbers, in pack/kubejs/data/ over the original mods, whose jars stay as they are.
//
// Water, tonic and cola are for cocktails to be made from them plus a drink. As mere ingredients they make gin tonic and long island
// iced tea out of nothing.
ServerEvents.tags('item', event => {
    event.remove('kaleidoscope_tavern:cocktail_ingredient_white', ['minecraft:potion', 'kaleidoscope_world_liquor:tonic_water'])
    event.remove('kaleidoscope_tavern:cocktail_ingredient_brown', 'kaleidoscope_world_liquor:cola')
})
