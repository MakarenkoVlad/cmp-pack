// A line or two on things whose best use stands nowhere else in the game: no Ponder scene, no text of the mod's own, no room for it in the
// quest book. scripts/test_season_tooltips.py holds the drinks and the recipes behind these lines, so none of them goes stale unseen.
// " / " breaks the line. It is us who break it, or the game does it anywhere: 36 to 40 letters fit (scripts/test_text_width.py).
const CMP_TIP_PICK = 'Ctrl + right-click it with a Wrench / to pick what it makes'
const CMP_TIP_COMPUTER = 'Type "help cmp" on it. With [public] / in its label visitors may use it'
const CMP_TIP_MODEM = 'Numpad 9, click the modems, numpad 9: / that copies their names'
const CMP_TIP_BRAKE = 'Takes the kick away, / so a small ship stays steady'
const CMP_TIP_SAILS = 'Leave one free block between its sails / and anything glued'
const CMP_TIP_RADIO = 'Hear nothing? Type /analoglib prompt'
const CMP_TIP_BREECH = 'Click it with a Wrench for a seat. / Aim with the mouse, left-click fires. / Its mount needs its front lever on.'
const CMP_SEASON_LINES = {
    'aeronautics:adjustable_burner': 'On your first ship: hold right-click / on its number and set 130',
    'createbigcannons:cast_iron_autocannon_breech': CMP_TIP_BREECH,
    'createbigcannons:bronze_autocannon_breech': CMP_TIP_BREECH,
    'createbigcannons:steel_autocannon_breech': CMP_TIP_BREECH,
    'createcobblestone:mechanical_generator': 'Click it with stone, deepslate, basalt / or limestone and turn it. / Endless stone comes out by a chute.',
    'rechiseled:chisel': 'Turns a whole stack of blocks / into another look',
    'create:schematic': 'A plan. Hold it and right-click: / it shows where every block goes.',
    'create:schematicannon': 'Prints a plan block by block, / also one you bought',
    'minecraft:fishing_rod': 'Where bubbles rise on the water / a fish bites within seconds, / and treasure comes up',
    'crabbersdelight:note': 'Sign it and craft it with a bottle / and a gift. Throw it into water: / a crab trap finds it.',
    'offroad:tire': 'Four go under the Bore cart: / type /plan and pick it',
    'create:mechanical_press': CMP_TIP_PICK,
    'create:millstone': CMP_TIP_PICK,
    'create:crushing_wheel': CMP_TIP_PICK,
    'minecraft:quartz': 'No ore here: mix sulfur and sand, / then wash the soul sand with a fan / and water. One in eight gives four.',
    'create:experience_nugget': 'Never runs out: blow stone through / soul fire, then press four together',
    'create_enchantment_industry:printer': 'Copies an enchanted book: 39 Nuggets / of Experience for Unbreaking III',
    'createdieselgenerators:diesel_bucket': 'Lasts 40 minutes in a Hot Air Burner / or a Diesel Engine, by pipe / 8 hours in a Liquid Burner',
    'createdieselgenerators:gasoline_bucket': 'Lasts 40 minutes in a Diesel Engine, / by pipe 8 hours in a Liquid Burner. / A Chunk Loader runs on it.',
    'computercraft:computer_normal': CMP_TIP_COMPUTER,
    'computercraft:computer_advanced': CMP_TIP_COMPUTER,
    'computercraft:wired_modem': CMP_TIP_MODEM,
    'computercraft:wired_modem_full': CMP_TIP_MODEM,
    'hddisplay:display': 'A computer draws on it. / Up to 8 x 6 blocks make one screen.',
    'cbc_at:cast_iron_muzzle_brake': CMP_TIP_BRAKE,
    'cbc_at:bronze_muzzle_brake': CMP_TIP_BRAKE,
    'cbc_at:steel_muzzle_brake': CMP_TIP_BRAKE,
    'cbc_at:nethersteel_muzzle_brake': CMP_TIP_BRAKE,
    'createbigcannons:he_shell': 'Put it down, click its tip with / an Impact Fuze, pick it up',
    'createbigcannons:impact_fuze': 'Click it on the tip of an HE Shell / that stands on the ground',
    'aeronautics:propeller_bearing': CMP_TIP_SAILS,
    'aeronautics:gyroscopic_propeller_bearing': CMP_TIP_SAILS,
    'simulated_addition:directional_propeller_bearing': CMP_TIP_SAILS,
    'simulated_addition:directional_gyroscopic_propeller_bearing': CMP_TIP_SAILS,
    'analogaudio:radio': CMP_TIP_RADIO,
    'analogaudio:cassette_deck': CMP_TIP_RADIO,
    'create_integrated_farming:fishing_net': 'Fishes while a ship or a machine / pulls it through water',
    'kaleidoscope_tavern:shaker': 'Three aged bottles that make no / known drink make your own cocktail',
}
// Drinks say what they do only once they have aged. The words are the effect at level 3.
const CMP_DRINK_LINES = {
    'kaleidoscope_world_liquor:pina_colada': 'Boats go faster',
    'kaleidoscope_world_liquor:spiryt_vodka': 'Walk on water',
    'kaleidoscope_world_liquor:bombay_sapphire_gin': 'Jump again in the air',
    'kaleidoscope_world_liquor:bamboo_leaf_green_liquor': 'Invisibility',
    'kaleidoscope_world_liquor:dassai': 'Luck',
    'kaleidoscope_tavern:miners_star': 'Haste II',
    'kaleidoscope_tavern:honey_wine': 'Resistance II',
    'kaleidoscope_tavern:madame_shexiang': 'Resistance II',
    'kaleidoscope_tavern:sunset_glow': 'Resistance II',
    'kaleidoscope_tavern:wine': 'Regeneration II',
    'kaleidoscope_tavern:sakura_wine': 'Regeneration II',
    'kaleidoscope_tavern:plum_wine': 'Water Breathing',
    'kaleidoscope_tavern:luminous_bride': 'Night Vision',
    'kaleidoscope_tavern:ice_wine': 'Fire Resistance',
    'kaleidoscope_tavern:sherry': 'Fire Resistance',
    'kaleidoscope_tavern:mother_snow': 'Fire Resistance',
    'kaleidoscope_tavern:polaris_sweet_white': 'Fire Resistance',
}
const cmpGreyLines = text => text.split(' / ').map(line => Text.gray(line))
ItemEvents.modifyTooltips(event => {
    Object.keys(CMP_SEASON_LINES).forEach(id => event.add(id, cmpGreyLines(CMP_SEASON_LINES[id])))
    Object.keys(CMP_DRINK_LINES).forEach(id => event.add(id, [Text.gray('Aged to level 3: ' + CMP_DRINK_LINES[id])]))
    event.add(/^chipped:(\w+_table|\w+bench|glassblower)$/, cmpGreyLines('Any of these tables gives any block / another look, free and back again'))
    event.add(/^immersive_melodies:/, cmpGreyLines('Plays 55 songs for everybody / within 32 blocks'))
    event.add(/^create:\w+_table_cloth$/, cmpGreyLines('Coins as the goods, ore as the price: / then your shop buys'))
})
