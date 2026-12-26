// One line on each of the five dishes that help for 30 minutes (server_scripts/dishes.js has the same list).
const CMP_DISH_LINES = {
    'farmersdelight:honey_glazed_ham': '30 minutes of Haste II',
    'farmersdelight:roast_chicken': '30 minutes of Speed II',
    'farmersdelight:shepherds_pie': '30 minutes of Regeneration',
    'farmersdelight:stuffed_pumpkin': '30 minutes of Jump Boost II',
    'farmersdelight:squid_ink_pasta': '30 minutes of Water Breathing',
}
ItemEvents.modifyTooltips(event => {
    Object.keys(CMP_DISH_LINES).forEach(id => event.add(id, [Text.blue(CMP_DISH_LINES[id])]))
})
