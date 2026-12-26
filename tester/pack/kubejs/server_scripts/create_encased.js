// Create Encased has andesite, zinc and brass versions of Create's steam engine and fluid parts. Only the look differs, so they are cut
// from the Create part in a stonecutter, one for one, and back the same way, and its own recipes out of ingots, sheets and casings are
// gone. Its steam whistles and valve handles are crafted as the mod has them.
const CMP_ENCASED_MATERIALS = ['andesite', 'zinc', 'brass']
const CMP_ENCASED_PARTS = [
    'steam_engine',
    'fluid_pipe',
    'mechanical_pump',
    'fluid_valve',
    'fluid_tank',
    'item_drain',
    'spout',
    'hose_pulley',
    'portable_fluid_interface',
    'smart_fluid_pipe',
]
// Its chain conveyors and adjustable chain gearshifts in other casings have no recipe: a right-click with the casing on a placed Create
// one gives it the look.
const CMP_ENCASED_CASINGS = [
    'brass',
    'copper',
    'creative',
    'industrial_iron',
    'railway',
    'refined_radiance',
    'shadow_steel',
    'weathered_iron',
]

ServerEvents.recipes(event => {
    CMP_ENCASED_PARTS.forEach(part => {
        CMP_ENCASED_MATERIALS.forEach(material => {
            let look = `createcasing:${material}_${part}`
            event.remove({ output: look })
            event.stonecutting(look, `create:${part}`).id(`kubejs:encased/${material}_${part}`)
            event.stonecutting(`create:${part}`, look).id(`kubejs:encased/${part}_from_${material}`)
        })
    })
    CMP_ENCASED_CASINGS.forEach(casing => {
        event.remove({ output: `createcasing:${casing}_chain_conveyor` })
        event.remove({ output: `createcasing:${casing}_adjustable_chain_gearshift` })
    })
})
