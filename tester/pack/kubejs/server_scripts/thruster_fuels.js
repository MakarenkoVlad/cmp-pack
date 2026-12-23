// What Create Propulsion's thrusters burn. Diesel and gasoline: 0.5 mB a tick per thruster at full throttle, so a bucket lasts 100 seconds.
// That is the 0.02 below times the 25 of server/config/createpropulsion-common.toml (Season 3's plan, 2026-12-22: a warship with 79 thrusters
// empties a whole oil load in 80 seconds). Until then the factor was 1 and a bucket lasted 41 minutes 40 seconds.
// Thrust stays as it is: the thrust numbers below are the ones in the mod's own data files (cdg_diesel.json and
// cdg_gasoline.json under data/createpropulsion/thruster_fuels/cdg/ in the jar), and the mod's config still
// multiplies them (gasoline 125%). Compare them with the jar after a Create Propulsion update.
//
// This goes through the mod's KubeJS binding because a data file cannot do it: the mod replaces a data file's
// consumption_multiplier with the burnRate of its config. A fuel set from a script wins over both, and the
// server sends the fuel table to every player who joins, so players need no file for it.
//
// What else follows from these numbers:
//   - A 2x2x2 thruster burns 2.4 mB a tick and a 3x3x3 5.4: the mod's multiblock fuel factors (0.6 and 0.4)
//     still apply.
//   - The mod's Liquid Burner reads the 0.02 and not the 25: 2 mB burn for 55 s on diesel and 60 s on gasoline, with the
//     same heat. A bucket keeps one burner lit for about 8 hours.
//   - Diesel Generators engines have their own fuel table. In Season 2 it burns the same 0.02 mB a tick on diesel and gasoline
//     (Vlad, 2026-11-07): server/season1/datapacks/cmp_s2_sites/data/createdieselgenerators/createdieselgenerators/fuel_type/.
//
// A fuel set here stays until the server restarts, also when this file is taken away and the scripts are
// reloaded.
const CMP_THRUSTER_BURN = 0.02 // times 25 (createpropulsion-common.toml): mB a tick per thruster at full throttle
// The fluid, its thrust number and its burn number.
const CMP_THRUSTER_FUELS = [
    ['createdieselgenerators:diesel', 1.1, CMP_THRUSTER_BURN],
    ['createdieselgenerators:gasoline', 1.2, CMP_THRUSTER_BURN],
    // The other five liquids a thruster takes push nothing, so nobody flies on a lava pool or a farm. The settings file has them at 0 %
    // too, which the tooltip of a bucket shows, but that alone has a hole: the mod takes the fuel out of its tank first and counts an empty
    // tank as 100 %, so on a slow pump lava pushed with 58 % (lab, 2026-12-22). A thrust number of 0 holds always. The burn numbers are the
    // mod's own, and the Liquid Burner takes a thrust of 0 for 1, so for it these five stay what they were.
    ['minecraft:lava', 0, 1.0],
    ['createdieselgenerators:biodiesel', 0, 1.1],
    ['createdieselgenerators:plant_oil', 0, 1.7],
    ['createdieselgenerators:ethanol', 0, 1.4],
    ['createpropulsion:turpentine', 0, 1.5],
]

// Create Propulsion gone, or its binding changed by an update, must not stop the other scripts and must not be a
// KubeJS error either: KubeJS shows "KubeJS errors found" to every player who joins. So it is one warning in
// the log, and a fuel that was not set burns at the mod's own rate until this file is fixed.
function cmpSetThrusterFuels() {
    let problem = ''
    try {
        if (typeof ThrusterFuelManager == 'undefined') {
            problem = 'Create Propulsion gave KubeJS no ThrusterFuelManager'
        } else {
            let fluids = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').FLUID
            let id = Java.loadClass('net.minecraft.resources.ResourceLocation')
            let refused = []
            let wrong = []
            CMP_THRUSTER_FUELS.forEach(fuel => {
                // let: Rhino keeps the first value of a const declared in a loop
                let set = ThrusterFuelManager.registerScriptedFuel(fuel[0], {
                    thrustMultiplier: fuel[1],
                    consumptionMultiplier: fuel[2],
                })
                if (!set) {
                    refused.push(fuel[0])
                    return
                }
                // Read it back: an update that keeps the method but reads other option names would set nothing
                // and still answer yes.
                let now = ThrusterFuelManager.getProperties(fluids.get(id.parse(fuel[0])))
                if (now == null || Math.abs(now.consumptionMultiplier() - fuel[2]) > 0.0001
                        || Math.abs(now.thrustMultiplier() - fuel[1]) > 0.0001) wrong.push(fuel[0])
            })
            if (refused.length > 0) problem = 'Create Propulsion refused ' + refused.join(' and ')
            else if (wrong.length > 0) problem = 'Create Propulsion took the call but its fuel table does not hold the numbers for ' + wrong.join(' and ')
        }
    } catch (err) {
        problem = String(err)
    }
    if (problem == '') console.info('thruster fuels: diesel and gasoline burn ' + CMP_THRUSTER_BURN + ' mB a tick times the config, the other five push nothing')
    else console.warn('thruster fuels: burn rate not set: ' + problem)
}

cmpSetThrusterFuels()
