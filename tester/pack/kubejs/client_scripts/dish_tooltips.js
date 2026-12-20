// One line on each of the five dishes that give a minute of an effect (server_scripts/dishes.js has the same list).
const CMP_DISH_LINES = {
    'farmersdelight:honey_glazed_ham': '1 minute of Haste II',
    'farmersdelight:roast_chicken': '1 minute of Speed II',
    'farmersdelight:shepherds_pie': '1 minute of Regeneration',
    'farmersdelight:stuffed_pumpkin': '1 minute of Jump Boost II',
    'farmersdelight:squid_ink_pasta': '1 minute of Water Breathing',
}
ItemEvents.modifyTooltips(event => {
    Object.keys(CMP_DISH_LINES).forEach(id => event.add(id, [Text.blue(CMP_DISH_LINES[id])]))
})
