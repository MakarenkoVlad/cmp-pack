// The first piece of what grows and lies nowhere in this world. Bone meal and the chisels make as much as anybody wants of these once there
// is one, and more than 800 building blocks hang on them. End stone and purpur come out of a fan behind a dragon head too, and that costs
// 60 Cog in the shop.
const CMP_FIRST_STONES = [ // [what comes out, dye, what goes in]
    ['minecraft:purpur_block', 'purple', 'minecraft:stone'], ['minecraft:end_stone', 'yellow', '#c:sandstone/blocks']]

ServerEvents.recipes(event => {
    CMP_FIRST_STONES.forEach(stone => {
        let from = ['#c:dyes/' + stone[1]]
        for (let i = 0; i < 8; i++) from.push(stone[2])
        event.shapeless(Item.of(stone[0], 8), from).id('cmp:s3/first/' + stone[0].split(':')[1]) // a Mixer does it too, as with concrete_dyes.js
    })
    // The two fungi come from mushrooms in a fan's stream through soul fire. On their own ground they grow into trees.
    ;['crimson', 'warped'].forEach(wood => event.shapeless('minecraft:' + wood + '_nylium', ['minecraft:netherrack', 'minecraft:' + wood + '_fungus']).id('cmp:s3/first/' + wood + '_nylium'))
    event.shapeless('minecraft:mangrove_propagule', ['minecraft:oak_sapling', 'minecraft:mud']).id('cmp:s3/first/mangrove_propagule')
    // Colour film took three potions to develop and an album a phantom's membrane: no brewing stand runs here and no phantom flies.
    event.custom({
        type: 'exposure:film_developing', category: 'misc', film: { tag: 'exposure:color_film_rolls' },
        ingredients: [{ type: 'neoforge:components', items: 'minecraft:potion', components: { 'minecraft:potion_contents': { potion: 'minecraft:water' } } },
            { item: 'minecraft:cyan_dye' }, { item: 'minecraft:magenta_dye' }, { item: 'minecraft:yellow_dye' }],
        result: { id: 'exposure:developed_color_film', count: 1 }
    }).id('cmp:s3/first/developed_color_film')
    event.shapeless('exposure:album', ['minecraft:writable_book', 'minecraft:leather']).id('cmp:s3/first/album')
})
