// /ship: where your crew's ships are, or were last seen. Whoever falls off, or gets off without stopping, has nothing else that leads back to
// a ship that flew on.
//
// Every 10 seconds the Protection Blocks on ships are looked at, only the ones that are loaded, and where each is in the world is kept in the
// server's KubeJS persistent data. A ship with nobody near is stored away by Sable and waits where it was last seen. A ship without a
// Protection Block belongs to nobody and isn't known here.
const CMP_SHIP_SPOTS = 'cmp_ship_spots' // the block's place on its ship -> "x,y,z,minute", the minutes since 1970
const CMP_SHIP_LINES = 8
const CMP_SHIP_WINDS = ['south', 'south-west', 'west', 'north-west', 'north', 'north-east', 'east', 'south-east']
const $CmpShipVec = Java.loadClass('net.minecraft.world.phys.Vec3')
const $CmpShipCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')

function cmpShipKey(block) {
    return String(block.pos().asLong())
}

function cmpShipsLook(server) {
    const level = server.overworld(), root = server.persistentData
    const before = root.contains(CMP_SHIP_SPOTS) ? root.getCompound(CMP_SHIP_SPOTS) : new $CmpShipCompound()
    const now = new $CmpShipCompound() // a new one, so a block that is gone drops out
    $CmpNextData.get(server).shipCores().forEach(block => {
        if (String(block.dim()) != 'minecraft:overworld') return
        let key = cmpShipKey(block), spot = String(before.getString(key))
        if (level.isLoaded(block.pos())) {
            let at = $CmpNextWorld.worldPosition(level, $CmpShipVec.atCenterOf(block.pos()))
            // Millions of blocks out is where a ship's blocks lie: then the ship itself isn't there.
            if (Math.abs(at.x()) < 1000000) spot = [at.x(), at.y(), at.z(), Date.now() / 60000].map(n => String(Math.floor(n))).join(',')
        }
        if (spot != '') now.putString(key, spot)
    })
    root.put(CMP_SHIP_SPOTS, now)
}

// The ships of a crew, or of a player without one, the nearest to (x, z) first: { x, y, z, far, wind, minutes }.
function cmpShipsOf(server, team, x, z) {
    const spots = server.persistentData.getCompound(CMP_SHIP_SPOTS), found = []
    $CmpNextData.get(server).shipCores().forEach(block => {
        let spot = String(spots.getString(cmpShipKey(block)))
        if (spot == '' || String($CmpNextClaims.currentTeam(server, block.team(), block.holder())) != team) return
        let at = spot.split(',').map(n => Number(n)), dx = at[0] - x, dz = at[2] - z
        found.push({ x: at[0], y: at[1], z: at[2], far: Math.round(Math.sqrt(dx * dx + dz * dz)),
            wind: CMP_SHIP_WINDS[(Math.round(Math.atan2(-dx, dz) / (Math.PI / 4)) + 8) % 8], minutes: Math.max(0, Math.floor(Date.now() / 60000) - at[3]) })
    })
    return found.sort((a, b) => a.far - b.far)
}

function cmpShipAgo(minutes) {
    if (minutes < 2) return ''
    const days = Math.floor(minutes / 1440), hours = Math.floor(minutes / 60)
    return ', last seen ' + (days > 1 ? days + ' days' : hours > 1 ? hours + ' hours' : minutes + ' minutes') + ' ago'
}

function cmpShipTell(source) {
    const player = source.player
    if (!player) {
        source.sendFailure(Text.of('Only players can use /ship.'))
        return 0
    }
    const server = source.getServer()
    cmpShipsLook(server)
    const at = $CmpNextWorld.worldPosition(player.level, player.position())
    const ships = cmpShipsOf(server, String($CmpNextClaims.teamOf(server, player.getGameProfile().getId())), at.x(), at.z())
    if (ships.length == 0) {
        player.tell(Text.yellow('No ship of yours is known. It finds the ones with your Protection Block on them.'))
        return 1
    }
    ships.slice(0, CMP_SHIP_LINES).forEach(ship => player.tell(Text.gold(ship.far < 16 ? 'Your ship is right here' :
        'Your ship: ' + ship.far + ' blocks ' + ship.wind + ', at ' + ship.x + ' ' + ship.y + ' ' + ship.z + cmpShipAgo(ship.minutes))))
    if (ships.length > CMP_SHIP_LINES) player.tell(Text.gray('And ' + (ships.length - CMP_SHIP_LINES) + ' more, further away.'))
    return ships.length
}

ServerEvents.tick(event => {
    const server = event.getServer()
    if (server.getTickCount() % 200 != 100) return
    try {
        cmpShipsLook(server)
    } catch (err) {
        console.error('[ship] look: ' + err)
    }
})

ServerEvents.commandRegistry(event => {
    event.register(event.commands.literal('ship').executes(ctx => cmpShipTell(ctx.source)))
})
