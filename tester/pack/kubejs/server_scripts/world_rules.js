// Season 3's world is the game's own, with these exceptions. Every start sets every rule again, so nothing a console command or
// the making of the world left behind stays. The border, the heights and which creatures there are is cmpwar's (cmpwar-common.toml).
const CMP_WORLD_RULES = {
    // Dying costs what fell off a wreck, what is made straight out of it, gunpowder and netherite (cmpwar's Cargo, item tag
    // cmpwar:drops_on_death). All else stays in the bag.
    keepInventory: true,
    // Fire doesn't spread. It doesn't burn out either: whoever lights one puts it out.
    doFireTick: false,
    // No creature breaks, eats or tramples a block. A base falls to what players bring.
    mobGriefing: false,
    // There are no monsters, villagers and traders (cmpwar keeps them out), so nothing tries to bring any.
    doPatrolSpawning: false,
    doTraderSpawning: false,
    doInsomnia: false,
    doWardenSpawning: false,
    disableRaids: true,
    // One in bed ends the night. The game's own 100 waits for everybody online, and nobody can ask them all.
    playersSleepingPercentage: 1,
    // The first step into the world is on the spot in the hall, not somewhere within ten blocks of it.
    spawnRadius: 0,
    // Nobody keeps a ship loaded with /ssrd forceload, as nobody keeps land loaded in their claims.
    ssrdForceloadLimit: 0,
    // A player is sent the ships within 64 chunks (1 km), not within the mod's 128.
    ssrdMaxRenderDistance: 64
}

function cmpWorldRules(server) {
    let rules = Java.loadClass('net.minecraft.world.level.GameRules')
    server.getGameRules().assignFrom(new rules(), server)
    Object.keys(CMP_WORLD_RULES).forEach(rule => server.runCommandSilent('gamerule ' + rule + ' ' + CMP_WORLD_RULES[rule]))
    server.runCommandSilent('difficulty normal') // server.properties starts every world on easy
}
ServerEvents.loaded(event => cmpWorldRules(event.server))
