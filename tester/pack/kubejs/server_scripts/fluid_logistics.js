// Create: FluidLogistics: four of its parts are turned off. They have no recipe, so nobody can make one, and the
// c:hidden_from_recipe_viewers tag keeps them out of EMI and JEI. The rest of the mod stays as it ships.
// - Copper Schematicannon and Fluid Schematic: the cannon runs a print loop of its own, so the raid lock (cmpwar's
//   SchematicannonMixin, which hooks Create's schematicannon) never stops it, and it prints water and lava source
//   blocks into any claim within 256 blocks.
// - Hand Pointer: its packets ask no claim. One re-aims any loaded Mechanical Arm with no distance check at all;
//   others toggle packagers and open filters up to 8 blocks away, through walls.
// - Mechanical Fluid Gun: it fills any tank, basin or engine in its reach, in a stranger's home too, and asks no claim.
// The mod's own switches (featureToggles in its server config) don't do this: NeoForge reads server configs after
// the recipes of a fresh start, so its recipe conditions see the defaults.
const CMP_FLUID_LOGISTICS_OFF = [
    'fluidlogistics:copper_schematicannon',
    'fluidlogistics:empty_fluid_schematic',
    'fluidlogistics:fluid_schematic',
    'fluidlogistics:hand_pointer',
    'fluidlogistics:mechanical_fluid_gun'
]

ServerEvents.recipes(event => {
    CMP_FLUID_LOGISTICS_OFF.forEach(id => event.remove({ output: id }))
})

ServerEvents.tags('item', event => {
    CMP_FLUID_LOGISTICS_OFF.forEach(id => event.add('c:hidden_from_recipe_viewers', id))
})
