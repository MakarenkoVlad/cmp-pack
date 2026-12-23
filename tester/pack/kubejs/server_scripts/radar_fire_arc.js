// Create Radar: Fire Arc adds /radarfirearc controller_angle <min> <max>, which sets the travel limits of
// whatever yaw or pitch controller the player looks at within 6 blocks. It has no permission check and no
// claim check, so anyone standing next to an enemy turret could lock its controller into a useless arc.
// Ops keep the command. Its fire arc filters and the controllers have no recipe since 2026-12-22 (CMP_S3_GONE in s2_recipes.js).
ServerEvents.command('radarfirearc', event => {
    const source = event.parseResults.context.source
    if (source.hasPermission(2)) return
    source.sendFailure(Text.of('Only ops can use /radarfirearc.'))
    event.cancel()
})
