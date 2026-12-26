// Five hard dishes give 30 minutes of an effect (Season 3: work for a cook, and something worth taking along on a flight, into the middle
// or into a war). It was one minute at first, and a plate that costs a pig, honey and rice saved two seconds of digging.
// The served plates do it, not the feast blocks. Nothing here makes a hit stronger or weaker. The tooltips are in
// client_scripts/dish_tooltips.js: change the two together.
const CMP_DISHES = {
    'farmersdelight:honey_glazed_ham': ['minecraft:haste', 1],
    'farmersdelight:roast_chicken': ['minecraft:speed', 1],
    'farmersdelight:shepherds_pie': ['minecraft:regeneration', 0],
    'farmersdelight:stuffed_pumpkin': ['minecraft:jump_boost', 1],
    'farmersdelight:squid_ink_pasta': ['minecraft:water_breathing', 0],
}
const CMP_DISH_TICKS = 30 * 60 * 20

Object.keys(CMP_DISHES).forEach(id => {
    ItemEvents.foodEaten(id, event => {
        const player = event.entity
        if (player.isPlayer()) player.potionEffects.add(CMP_DISHES[id][0], CMP_DISH_TICKS, CMP_DISHES[id][1])
    })
})
