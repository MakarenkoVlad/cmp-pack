// Create Radar: Fire Arc adds /radarfirearc controller_angle <min> <max>, which sets the travel limits of
// whatever yaw or pitch controller the player looks at within 6 blocks. It has no permission check and no
// claim check, so anyone standing next to an enemy turret could lock its controller into a useless arc.
// Ops keep the command. Its fire arc filters and the controllers have no recipe since 2026-12-22 (CMP_S3_GONE in s2_recipes.js).
// Create Radar's own /radar controller_angle does the same, and /radar has nothing else for players.
// Two more mods leave a command open to everybody. /ldlib2_utils prints where any player is and all they carry, and what is in any chest that
// is loaded, from anywhere. /atmosphere makes it rain, or stops the rain, in a box of any size.
// /oclaims of Open Parties and Claims: whoever put a home down could delete its land or hand it to a stranger (clear, transfer). The home's
// Protection Block claims its land, nobody needs that command.
;['radarfirearc', 'radar', 'ldlib2_utils', 'atmosphere', 'oclaims'].forEach(name => ServerEvents.command(name, event => {
    const source = event.parseResults.context.source
    if (source.hasPermission(2)) return
    source.sendFailure(Text.of('Only ops can use /' + name + '.'))
    event.cancel()
}))
