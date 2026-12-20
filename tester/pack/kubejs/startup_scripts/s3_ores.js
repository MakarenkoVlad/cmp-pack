// Vein ore is ten times harder than normal and blast proof, so a bore is worth building: by hand with an iron pickaxe an ore takes 7.5
// seconds. Runs on the server and in every game; changing it needs a full restart of both. The six ores are the block tag
// cmpveins:vein_ores (cmpveins/), written out here because tags don't exist yet when this runs.
BlockEvents.modification(event => {
    ['minecraft:iron_ore', 'minecraft:copper_ore', 'minecraft:gold_ore', 'minecraft:redstone_ore', 'minecraft:nether_quartz_ore',
        'create:zinc_ore'].forEach(ore => event.modify(ore, block => {
        block.destroySpeed = 30
        block.explosionResistance = 1200
    }))
})
