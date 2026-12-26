// What to do next, on the screen. Vlad, 2026-12-24: "how can we upscale players starting gameplay / bc i just start and what....".
// On their first evening every player has a bar at the top with one short sentence: the first of the steps below they have not done.
// Where a step has a place, an arrow and the distance to it follow, seen from where the player looks. The bar fills up from step to
// step. After the last one it is gone, and chat says what else there is, as buttons (CMP_NEXT_IDEAS). /next switches the bar off and on
// during the evening and says the same buttons afterwards. /next wreck brings it back as an arrow to the next small wreck.
// All that is kept of a step is the player's own advancement, cmp:quest/<name>, given by cmpQuestDone (s2_welcome.js) or by cmpwar.
// The Quest Book (scripts/questbook.py) watches the same ones: a step and the quest it ticks have the same name. An advancement belongs to
// the player, so each has their own next step, also inside a crew.
// Every place comes from the season's map (server/config/cmpwar-map.json) as cmpwar has read it, and where a home may stand from cmpwar's
// own rule for it. Nothing here knows a coordinate.
//
// To change the first evening, change this list, and GIVEN in questbook.py when a name comes or goes. Nothing below the list knows which
// steps there are, and scripts/test_next_step.py fails when a step has no advancement. Every function gets the player and what
// cmpNextLookAt() found out.
//   key     the advancement this step ticks
//   text    what the bar says: [sentence, where to go as [x, z], how much of the step is done from 0 to 1]. The last two may be missing.
//   done    looked at once a second while it is this step's turn. A step without it is ticked by an event, here or in another file.
//   early   done is looked at before its turn too
//   also    what must be behind a player who has done this one, whichever way they went
//   skip    passes over the step while there is nothing to do for it
//   needs   'land': one of the three lands. Whoever has no home and is somewhere else reads how to get there first.
//           'home': a home. Whoever has none (any more) reads about that first.
//           'ship': their ship. Away from it the bar shows the way back first.
const CMP_NEXT_STEPS = [
    {
        key: 'land',
        text: (player, look) => cmpNextDoor(player, look),
        // cmpwar ticks it at the door. This is for whoever walked all the way: no kit comes without it (starter_kit.js).
        done: (player, look) => cmpNextInLand(look) && player.onGround(),
    },
    {
        // Ticked by the first small part in the bag (CHECKED in questbook.py). The crate stands on the way to the old gun, so whoever has been there
        // already isn't sent back.
        key: 'crate', skip: (player, look) => cmpNextHas(player, 'lever') || cmpNextHas(player, 'first_part') || cmpNextCrate(look) == null,
        text: (player, look) => cmpNextFar(look, cmpNextCrate(look)) < 8 ? [CMP_NEXT_CRATES[look.land]] : ['Open the crate by the old gun', cmpNextCrate(look)],
    },
    {
        key: 'first_part', needs: 'land', // ticked by cmpwar: everybody near enough gets one, whoever pulled
        text: (player, look) => {
            // The part takes a moment to fall.
            look.state.pulled = cmpNextHas(player, 'lever') ? (look.state.pulled || 0) + 1 : 0
            return [look.state.pulled > 4 ? 'Nothing fell? Pull it again in ten seconds' : 'Pull the lever on the old gun', cmpNextGun(look)]
        },
    },
    {
        // Ticked by wreck_parts.js. A crafting table stands beside the old gun. Whoever lost the piece, used up what goes round it or walks off
        // goes on without.
        key: 'made_one', skip: (player, look) => cmpNextMake(player) == null || cmpNextGun(look) == null || cmpNextFar(look, cmpNextGun(look)) > 100,
        text: (player, look) => cmpNextFar(look, cmpNextGun(look)) < 16 ? [cmpNextMake(player).how] : [cmpNextMake(player).way, cmpNextGun(look)],
    },
    {
        key: 'home', early: true, needs: 'land',
        text: (player, look) => cmpNextToHome(player, look),
        done: (player, look) => look.atHome,
    },
    {
        key: 'build', needs: 'home',
        text: (player, look) => {
            const plan = cmpNextPlan(player)
            if (plan.at == null) {
                if (!look.atHome && cmpNextOwnLand(look) != null) return ['Go home, you build your ship there', cmpNextOwnLand(look)]
                return [plan.held ? cmpNextWoods(look) ? 'Clear trees: 11 by 11 blocks, up to the sky' : 'Hold the plan and right-click flat ground' : cmpNextCarries(player, 'minecraft:barrel')
                    ? 'Put the First Ship barrel down and take the plan' : 'Take the plan out of the barrel, or type /plan ship']
            }
            if (plan.turned) return ["Turn the plan back, or the ship won't fly"]
            const n = cmpNextBuilt(look, plan.at)
            if (n < 0) return ['Back to your ship', [plan.at[0], plan.at[2]]]
            return ['Build the ship after the picture  ' + n + ' of ' + cmpNextShipPlan().length, null, n / cmpNextShipPlan().length]
        },
        done: (player, look) => cmpNextBuilt(look, cmpNextPlan(player).at) == cmpNextShipPlan().length,
    },
    {
        key: 'glue', needs: 'home',
        text: (player, look) => {
            const at = cmpNextPlan(player).at
            const n = cmpNextGlued(look, at)
            if (n < 0 && at != null) return ['Back to your ship', [at[0], at[2]]]
            if (n > 0) return ['The glue misses ' + (cmpNextShipPlan().length - n) + ' blocks of your ship', null, n / cmpNextShipPlan().length]
            return ["Glue: click front left deck corner, then right tail fin's tip"]
        },
        // Without a plan nobody knows where the ship stands. Then any use of the glue counts.
        done: (player, look) => cmpNextPlan(player).at == null ? player.isAdvancementDone('create:super_glue')
            : cmpNextGlued(look, cmpNextPlan(player).at) == cmpNextShipPlan().length,
    },
    {
        key: 'ship', early: true, also: ['build', 'glue'],
        text: (player, look) => {
            const at = cmpNextPlan(player).at
            if (at != null && cmpNextFar(look, [at[0], at[2]]) > 32) return ['Back to your ship', [at[0], at[2]]]
            return [cmpNextLeftGround(player, look) ? 'Now get on your ship' : 'Physics Assembler: hold right-click, mouse all the way up']
        },
        done: (player, look) => look.mine != null,
    },
    {
        key: 'fire', needs: 'ship',
        text: (player, look) => {
            // Its lock first: a ship without one is anybody's.
            if (look.mine.core == null && cmpNextCarries(player, 'cmpwar:protection_block')) return ['Put your second Protection Block on the deck']
            if (look.mine.off > 0) return ['Sit down, both small levers above you on']
            if (cmpNextRoofed(look, look.mine)) return ['Clear what is above your ship, up to the sky']
            return cmpNextLight(player, look.mine)
        },
        done: (player, look) => look.mine != null && cmpNextCoal(look.mine) >= 10 && cmpNextFed(look.mine) == look.mine.solids.length,
    },
    {
        key: 'flight', early: true, needs: 'ship', also: ['fire'],
        text: (player, look) => {
            if (look.mine.up && look.mine.air >= 6) {
                let say = cmpNextAtWreck(player, look)
                return [say[0], say[1], 0.7]
            }
            // They lie in the barrel, and the fire burns out before the evening is over. Said for some seconds only: whoever has shot them all flies too.
            if (['minecraft:coal', 'createbigcannons:powder_charge', 'createbigcannons:solid_shot', 'createbigcannons:ram_rod'].some(id => !cmpNextCarries(player, id))) {
                look.state.packing = (look.state.packing || 0) + 1
                if (look.state.packing < 20) return ['Take coal, powder, shots and Ram Rod out of the barrel']
            }
            if (cmpNextRoofed(look, look.mine)) return ['Clear what is above your ship, up to the sky']
            if (!look.mine.first) return ['Now lift off and fly', null, 0.4]
            // Ten coal last 13 minutes: whoever took a break has a cold ship, and that is why it stays down.
            const coal = cmpNextCoal(look.mine)
            look.state.cold = coal < 3 || (look.state.cold && coal < 10)
            if (look.state.cold || cmpNextFed(look.mine) < look.mine.solids.length) return [cmpNextLight(player, look.mine)[0], null, 0.4]
            // High enough for the hills and the trees on the way, too.
            const wreck = cmpNextWreck(player, look)
            return [cmpNextLift(look, look.mine, wreck == null ? 0 : cmpNextAhead(look, [wreck.part().at().getX(), wreck.part().at().getZ()], 180, true)[1]), null, 0.4]
        },
        done: (player, look) => look.mine != null && look.mine.up && look.mine.air >= 6 && look.mine.speed >= 2,
    },
    {
        key: 'next_part', early: true, needs: 'ship', also: ['shot'], // the first shot ticks as it leaves the barrel, further down
        text: (player, look) => cmpNextAtWreck(player, look),
        done: player => cmpNextShotOne(player),
    },
    {
        key: 'back',
        text: (player, look) => look.atHome || cmpNextOwnLand(look) == null
            ? [look.ship == null || look.ship.first ? 'Both small levers on, big lever to 5: you sink and land' : 'Now bring your ship down and land']
            : cmpNextFly(look, cmpNextOwnLand(look), look.ship != null ? 'Fly home' : 'Go home', false),
        done: (player, look) => (look.atHome || cmpNextOwnLand(look) == null) && (look.ship != null ? cmpNextDown(look.ship) : player.onGround()),
    },
]

// What the crate at each camp is good for at once: one of its parts (data/cmp_once/loot_table/crates) and what comes of it by hand, or in a gulp.
const CMP_NEXT_CRATES = {
    ICE: 'Empty the crate: the Barometer makes a compass',
    CANYONS: 'Empty the crate: the Compressor makes a horn',
    JUNGLE: 'Empty the crate: the Medicine heals you',
}

// What to make of the first part with what the kit brings (materials: starter_kit.js, recipes: wreck_parts.js). how: beside the crafting table, way:
// further off, where an arrow stands behind it. round: what goes round the part.
const CMP_NEXT_PIECES = {
    'cmp:rocket_nozzle': { how: 'Rockets: nozzle in a crafting table, 8 gunpowder round it', way: 'Make rockets at the crafting table', round: /^minecraft:gunpowder$/ },
    'cmp:airship_rib': { how: 'A chest to carry: rib in a crafting table, 8 planks round it', way: 'Make a chest at the crafting table', round: /_planks$/ },
    'cmp:floating_stone': { how: 'Boots: Floating Stone in a crafting table, 8 iron round it', way: 'Make boots at the crafting table', round: /^minecraft:iron_ingot$/ },
}

// The one of them for a piece the player carries, eight of what goes round it too, or null.
function cmpNextMake(player) {
    const bag = {}
    cmpNextBag(player, (stack, id) => { bag[id] = (bag[id] || 0) + stack.getCount() })
    const has = piece => bag[piece] != null && Object.keys(bag).reduce((n, id) => n + (CMP_NEXT_PIECES[piece].round.test(id) ? bag[id] : 0), 0) >= 8
    return CMP_NEXT_PIECES[Object.keys(CMP_NEXT_PIECES).find(has)] || null
}

// ---- the ways

// Out of the Station: the door to the crew's land, or the nearest one.
function cmpNextDoor(player, look) {
    const station = $CmpNextSeason.get().station()
    const home = cmpNextHomeLand(look)
    let to = null
    if (station != null) {
        station.doors().forEach((land, box) => {
            let at = cmpNextMiddle(box)
            if ((home == null || String(land) == home) && (to == null || cmpNextFar(look, at) < cmpNextFar(look, to))) to = at
        })
    }
    if (!look.station) return ['Back to the Station and through a door', to]
    if (home != null) return ['To your crew: the door to ' + cmpNextLandName(home), to]
    return [cmpCrewsOf(player) != null ? 'Take the same door as your crew' : 'Pick a door. Friends take the same one', to]
}

// The gate back to the Station in the land the player is in, or null.
function cmpNextGate(look) {
    let at = null
    $CmpNextSeason.get().lands().forEach((land, arrival) => {
        if (String(land) == look.land && arrival.back() != null) at = cmpNextMiddle(arrival.back())
    })
    return at
}
function cmpNextMiddle(box) {
    return [(box.minX() + box.maxX()) / 2, (box.minZ() + box.maxZ()) / 2]
}

// The old gun people arrive at: in the land the player is in, or in the one they live in.
function cmpNextGun(look) {
    const land = cmpNextInLand(look) ? look.land : cmpNextHomeLand(look)
    let gun = null
    $CmpNextSeason.get().wrecks().forEach(wreck => {
        if (gun == null && wreck.lever() != null && String(wreck.land()) == land) gun = [wreck.lever().getX(), wreck.lever().getZ()]
    })
    return gun
}

// The crate beside the old gun of the land the player is in, or null. No other Lootr barrel stands within hundreds of blocks. Until it is found it is
// looked for again: its land may not be there yet.
let cmpNextCrates = {}
function cmpNextCrate(look) {
    const gun = cmpNextInLand(look) ? cmpNextGun(look) : null
    for (let i = 0; i < 9 && gun != null && cmpNextCrates[look.land] == null; i++) {
        let chunk = look.level.getChunkSource().getChunkNow((gun[0] >> 4) + i % 3 - 1, (gun[1] >> 4) + Math.floor(i / 3) - 1)
        if (chunk != null) chunk.getBlockEntities().forEach((pos, box) => {
            if (cmpNextBlockId(box.getBlockState()) == 'lootr:lootr_barrel') cmpNextCrates[look.land] = [pos.getX() + 0.5, pos.getZ() + 0.5]
        })
    }
    return gun == null ? null : cmpNextCrates[look.land] || null
}

function cmpNextToHome(player, look) {
    // Whoever is in a crew with a home lives there. A second one that doesn't touch it can't be made anyway.
    if (cmpNextOwnLand(look) != null) {
        let land = cmpNextHomeLand(look)
        if (land != null && land != look.land) {
            // Somebody new in a crew may take the gate and the door to its land until they were at its home.
            let open = $CmpNextSpawn.gateOpen(player), gate = open ? cmpNextGate(look) : null
            if (open && look.station) return cmpNextDoor(player, look)
            return gate != null ? ['To your crew: the gate marked Station', gate] : ['Go to your crew in ' + cmpNextLandName(land), cmpNextOwnLand(look)]
        }
        return [cmpCrewsOf(player) != null ? "Go to your crew's home" : 'Go home', cmpNextOwnLand(look)]
    }
    if (!cmpNextCarries(player, 'cmpwar:protection_block')) return ['Make a Protection Block, the recipe viewer shows how']
    if (cmpNextMayStand(look, Math.floor(look.x), Math.floor(look.z))) {
        // Two homes put down apart can never be one crew's, so friends start their crew before that.
        return [cmpCrewsOf(player) != null ? 'Put a Protection Block down, this is your home' : 'Home: put a Protection Block down. Friends? /crews first']
    }
    const to = cmpNextHomeSpot(look)
    // It looks round for some seconds, and only then there is none: else the first thing somebody reads about a home is wrong a second later.
    return [to == null && look.state.search.next >= CMP_NEXT_ROUND.length ? 'Walk on, homes start further away' : 'Walk to a good place for your home', to]
}

// Whether a home could stand at this column: cmpwar's own answer, the one the Protection Block gives. It looks at 49 chunks for it, so what
// it says is kept for five seconds.
function cmpNextMayStand(look, x, z) {
    const now = cmpNextTime(look), chunk = (x >> 4) + ' ' + (z >> 4)
    if (look.state.homes == null || now - look.state.homes.at > 100 || look.state.homes.team != look.team) look.state.homes = { at: now, team: look.team }
    if (look.state.homes[chunk] == null) look.state.homes[chunk] = cmpNextAskHome(look, x, z)
    return look.state.homes[chunk]
}

function cmpNextAskHome(look, x, z) {
    return $CmpNextClaims.checkArea(look.level, new $CmpNextPos(x, 64, z), look.teamId, $CmpNextTier.firstClaimingTier(), [], true) == null // [] and not null: Rhino makes a Java Set of it
}

// Whether the land at this column is there to be looked at. hasChunk says so as soon as somebody comes near, and getHeight and getBlockState then
// hold up the whole server until the chunk is read from the disk.
function cmpNextLandThere(level, x, z) {
    return level.getChunkSource().getChunkNow(Math.floor(x) >> 4, Math.floor(z) >> 4) != null
}

// The top of the land at this column, leaves and all. What isn't loaded counts as low.
function cmpNextTop(level, x, z) {
    return cmpNextLandThere(level, x, z) ? level.getHeight($CmpNextHeight.MOTION_BLOCKING, Math.floor(x), Math.floor(z)) : -99
}

// Flat and dry, as far as the land is loaded. Further out it is looked at when the player gets there.
function cmpNextGoodGround(level, x, z) {
    if (!cmpNextLandThere(level, x, z)) return true
    let low = 999, high = -999
    return [[0, 0], [7, 7], [-8, 7], [7, -8], [-8, -8]].every(step => {
        let y = level.getHeight($CmpNextHeight.MOTION_BLOCKING_NO_LEAVES, x + step[0], z + step[1])
        low = Math.min(low, y)
        high = Math.max(high, y)
        return high - low <= 6 && level.getFluidState(new $CmpNextPos(x + step[0], y - 1, z + step[1])).isEmpty()
    })
}

// Whether trees stand over every place for the first ship within 16 blocks: 9 by 11, however it is turned. In the jungle they do wherever a home may
// stand, and a ship built under them never gets out. Every second column is looked at, so whoever clears 11 by 11 has cleared five by five of
// those. What it says is kept for three seconds.
function cmpNextWoods(look) {
    const now = cmpNextTime(look)
    if (look.state.woods != null && now - look.state.woods.at < 60) return look.state.woods.is
    const west = Math.floor(look.x) - 16, north = Math.floor(look.z) - 16
    if (![0, 16, 32].every(i => [0, 16, 32].every(k => cmpNextLandThere(look.level, west + i, north + k)))) return false
    const open = [] // for each column how many before it, to the north and to the west, make a square with it
    let is = true
    for (let i = 0; i < 17 && is; i++) for (let k = 0; k < 17 && is; k++) {
        let ground = look.level.getHeight($CmpNextHeight.MOTION_BLOCKING_NO_LEAVES, west + 2 * i, north + 2 * k)
        let free = look.level.getHeight($CmpNextHeight.MOTION_BLOCKING, west + 2 * i, north + 2 * k) - ground < 4 // a bush is no roof
        open[i * 17 + k] = !free ? 0 : i == 0 || k == 0 ? 1 : 1 + Math.min(open[i * 17 + k - 1], open[(i - 1) * 17 + k], open[(i - 1) * 17 + k - 1])
        if (open[i * 17 + k] >= 5) is = false
    }
    look.state.woods = { at: now, is: is }
    return is
}

// Whether something stands over this ship: the top of the land is higher than the ship itself, at its middle or near one of its corners.
function cmpNextRoofed(look, ship) {
    const box = ship.sub.boundingBox()
    return [[0.5, 0.5], [0.1, 0.1], [0.1, 0.9], [0.9, 0.1], [0.9, 0.9]].some(part =>
        cmpNextTop(look.level, box.minX() + part[0] * (box.maxX() - box.minX()), box.minZ() + part[1] * (box.maxZ() - box.minZ())) > box.maxY())
}

// Whether trees hold it: somewhere within its outline the land reaches higher than where its balloon begins, three blocks over the deck. A ship
// drifts by two to five blocks as it lifts, and slips under what stands beside the place that was cleared for it (lab, 2026-12-26). At an old
// wreck nobody may break them, so there the big lever has to do.
const CMP_NEXT_TREES = 'Trees hold your ship: break all that touches it'
function cmpNextHeld(look, ship) {
    const box = ship.sub.boundingBox()
    for (let x = box.minX(); x < box.maxX(); x++) for (let z = box.minZ(); z < box.maxZ(); z++) {
        let top = cmpNextTop(look.level, x, z)
        if (top > box.minY() + 4 && !$CmpNextGuard.keeps(look.level, new $CmpNextPos(Math.floor(x), top - 1, Math.floor(z)))) return true
    }
    return false
}

// The chunks round one, every second one up to 40 away, the nearest first.
const CMP_NEXT_ROUND = (() => {
    const round = []
    for (let x = -40; x <= 40; x += 2) for (let z = -40; z <= 40; z += 2) round.push([x, z])
    return round.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1])
})()

// The nearest place for a home as [x, z], or null while it isn't found: 60 chunks are asked about in a second. It is kept as long as a home may
// stand there and the player doesn't walk away from it. Whoever wakes up somewhere else in the middle of it gets a new search.
function cmpNextHomeSpot(look) {
    const good = at => cmpNextGoodGround(look.level, at[0], at[1]) && cmpNextMayStand(look, at[0], at[1])
    let search = look.state.search
    if (search == null || (search.at != null && (!good(search.at) || cmpNextFar(look, search.at) > search.far + 64))
        || (search.at == null && cmpNextFar(look, search.from) > (search.next < CMP_NEXT_ROUND.length ? 320 : 64))) {
        search = look.state.search = { from: [Math.floor(look.x / 16) * 16 + 8, Math.floor(look.z / 16) * 16 + 8], next: 0, at: null, far: 0 }
    }
    for (let i = 0; i < 60 && search.at == null && search.next < CMP_NEXT_ROUND.length; i++) {
        let step = CMP_NEXT_ROUND[search.next++]
        let at = [search.from[0] + step[0] * 16, search.from[1] + step[1] * 16]
        if (!good(at)) continue
        search.at = at
        search.far = cmpNextFar(look, at)
    }
    return search.at
}

// Back to the ship: where it is now, where /ship knows it (ship_where.js) for whoever died or was away, or where the player was last aboard. When
// nothing is there either it is gone, and the next one is built after the same plan.
function cmpNextToShip(player, look) {
    const state = look.state, aboard = cmpNextKept(player, CMP_NEXT_SHIP)
    if (state.sub != null && state.sub.isRemoved()) state.sub = null
    const known = state.sub != null || aboard == null ? null : cmpShipsOf(look.level.getServer(), look.team, aboard[0], aboard[1])[0]
    if (state.sub == null && known == null && aboard != null && cmpNextFar(look, aboard) <= 16) state.sub = cmpNextUnlocked(player, look, aboard)
    const there = state.sub != null ? cmpNextSpot(state.sub) : known != null ? [known.x, known.z, known.y] : aboard
    const near = there != null && cmpNextFar(look, there) <= 16
    // After a login the ship comes a moment later than the land it stands on, so it is gone only when the fourth look in a row finds none.
    state.missed = state.sub == null && known == null && near && cmpNextLandThere(look.level, there[0], there[1]) ? (state.missed || 0) + 1 : 0
    const gone = state.sub == null && known == null && (state.missed > 3 || there == null || there.length > 3)
    const all = cmpNextShipPlan().length
    let plan = cmpNextPlan(player), built = cmpNextBuilt(look, plan.at)
    // A ship that was only taken apart again stands where its picture is. After any other the picture is over, unless that plan is still in the bag.
    if (gone && built <= all / 4 && cmpNextLost(player)) {
        player.persistentData.remove(CMP_NEXT_PLAN)
        plan = cmpNextPlan(player)
        built = cmpNextBuilt(look, plan.at)
    }
    if (gone || built > all / 4) {
        if (plan.at == null && !plan.held) return ['Your ship is gone? /plan ship gives you the plan again']
        if (plan.at != null && built < 0) return ['Ship gone? Build a new one at the picture', [plan.at[0], plan.at[2]]]
        let next = built < all ? 'build' : cmpNextGlued(look, plan.at) < all ? 'glue' : 'ship'
        return CMP_NEXT_STEPS.find(step => step.key == next).text(player, look)
    }
    if (!near) return ['Back to your ship', there]
    return [there[2] - look.y > 12 ? 'Wait, your ship sinks when its coal is gone' : 'Get on your ship', there]
}

// The ship without a lock the player was last aboard, wherever it is within 100 blocks of that place by now, or null. /ship doesn't know those.
function cmpNextUnlocked(player, look, at) {
    const id = String(player.persistentData.getString(CMP_NEXT_SUB))
    let found = null
    $CmpNextSable.INSTANCE.getAllIntersecting(look.level, new $CmpNextShipBox(at[0] - 100, -64, at[1] - 100, at[0] + 100, 500, at[1] + 100)).forEach(sub => {
        if (String(sub.getUniqueId()) == id && cmpNextShipParts(sub, {}).core == null) found = sub
    })
    return found
}

// The ship the player was last aboard is gone, or they have begun another one: a fourth number says so until they are aboard again, how often they
// had used an assembler by then. False when it was there already.
function cmpNextLost(player) {
    const aboard = cmpNextKept(player, CMP_NEXT_SHIP)
    return aboard != null && aboard.length == 3 && cmpNextKeep(player, CMP_NEXT_SHIP, aboard.concat([cmpNextAssembled(player)]))
}

// How high the deck of the first ship hangs on each step of its big lever (lab, 2026-12-25, its burner on 130). Below 8 it comes down.
const CMP_NEXT_HANGS = { 8: 91, 9: 121, 10: 147, 11: 171, 12: 193 }

// The step that brings it so high. On 8 it hangs too low to go anywhere: the hills of the ice and the jungle are higher.
function cmpNextLever(ship, high) {
    return Number(Object.keys(CMP_NEXT_HANGS).find(step => step > 8 && ship.hangs(step) >= high) || 12)
}

// Whether it has landed. One corner on a tree or a slope is a landing too, with air under its middle.
function cmpNextDown(ship) {
    return ship.air < 3 || (ship.first && ship.throttle < 8 && ship.since > 15 && Math.abs(ship.climb) < 0.2)
}

// Off the ground, high enough for what lies ahead.
function cmpNextLift(look, ship, ahead) {
    const lever = cmpNextLever(ship, Math.max(ship.ground + 10, ahead + 4))
    if (ship.throttle < lever) return 'Sit down, then the big lever up to ' + lever
    if (ship.since <= 60) return 'Now wait, it lifts after half a minute'
    if (cmpNextHeld(look, ship)) return CMP_NEXT_TREES
    return ship.throttle < 12 ? 'Still down? The big lever one higher' : 'Still down? Something holds it, or it is too heavy'
}

// What its fire still needs before it lifts off.
function cmpNextLight(player, ship) {
    const coal = cmpNextCoal(ship), fed = cmpNextFed(ship)
    if (!cmpNextCarries(player, 'minecraft:coal')) return ['Take coal, powder, shots and Ram Rod out of the barrel', null, 0.2 + coal * 0.05] // all of it: one way down and up again
    if (coal < 10) return ['Ten coal into the top of the Hot Air Burner  ' + coal + ' of 10', null, 0.2 + coal * 0.05]
    return ['One click with coal on each Solid Burner  ' + fed + ' of ' + ship.solids.length, null, 0.7 + fed * 0.1]
}

// What the first ship needs in the air, or null: its fire lasts 13 minutes and its engines 10, and that is shorter than a first evening.
function cmpNextDry(ship) {
    if (!ship.first) return null
    const coal = cmpNextCoal(ship)
    if (coal < 3) return ['More coal into the Hot Air Burner, or you sink  ' + coal + ' of 10']
    return ship.solids.some(burner => burner.getFuelStack().getCount() < 2) ? ['More coal on each Solid Burner, or the engines stop'] : null
}

// The way through the air. The first ship has a lever for each thing, so for it the bar says one after the other. Whoever has built something
// else knows how it flies.
//   where   what to say as long as it only has to fly on
//   stop    whether it has to stand still there
function cmpNextFly(look, to, where, stop) {
    const ship = look.ship
    if (ship == null || !ship.first) return [where, to]
    const side = cmpNextSide(ship, to), ahead = cmpNextAhead(look, to, side, stop), low = ship.ground + ship.air
    if (!ship.up) return [cmpNextLift(look, ship, ahead[1])]
    // It hangs still, far under where its lever holds it.
    if (ship.since > 10 && Math.abs(ship.climb) < 0.2 && look.y < CMP_NEXT_HANGS[Math.min(12, ship.throttle)] - 12 && cmpNextHeld(look, ship)) return [CMP_NEXT_TREES]
    const lever = cmpNextLever(ship, ahead[1] + 4), climbs = ship.climb > 0.2 || (ship.since < 20 && ship.climb > -0.2)
    look.state.caught = ship.off > 0 && ship.speed < 1 ? (look.state.caught || 0) + 1 : 0
    if (look.state.caught > 5 && ship.since > 10) return [ship.throttle < 12 ? 'Your ship is caught. Big lever one up' : 'Fly round it, your ship gets no higher', to]
    // Whoever has stopped and still rises waits until they are well over all of it, or the next bit of the slope stops them again a second later.
    const near = low < (climbs && ship.off == 0 ? ahead[1] + 10 : ahead[0] + 2), higher = climbs || ship.throttle < 12
    if (near && higher && ship.off > 0) return ['Both small levers on, higher land ahead', to]
    if (low < ahead[1] + 4 && ship.throttle < lever) return ['Big lever up to ' + lever + ', higher land ahead', to]
    if (near && climbs) return ['Wait till you rise over the land ahead', to]
    if (near && higher) return ['Big lever up to ' + (ship.throttle + 1) + ', higher land ahead', to]
    if (near && Math.abs(side) < 20) return ['Fly round it, your ship gets no higher', to]
    if (stop && ship.speed > 2 && cmpNextFar(look, to) < ship.speed * 3.2) return ['Stop: both small levers on', to] // at full speed it needs 15 blocks, and the pilot a second
    const turn = cmpNextTurns(ship, side, 40)
    if (turn != 0) return [turn == ship.turns ? where : cmpNextTurn(turn), to]
    return [ship.off < 2 ? 'Straight on: both small levers off' : where, to]
}

// Which way it has to turn for something that many degrees to its right: 1 right, -1 left, 0 it is well as it is, give or take so many. With its
// engine off it turns on for two seconds (lab). Until the pilot has read that it is enough the engine adds 25 degrees, and each look later 28.
function cmpNextTurns(ship, side, loose) {
    if (ship.turns * side > 0) return Math.abs(side) > 39 + 2 * Math.abs(ship.spin) ? ship.turns : 0
    const rest = (side - ship.spin * 2 + 540) % 360 - 180 // the short way round: with the place right behind it left and right would change by turns
    return Math.abs(rest) <= loose ? 0 : rest > 0 ? 1 : -1
}

// Its left engine pushes it to the right, and a small lever that is on stops the engine beside it.
function cmpNextTurn(side) {
    return side > 0 ? 'Turn right: left small lever off, right on' : 'Turn left: right small lever off, left on'
}

// How many degrees to the right of the ship's bow a place [x, z] lies, less than none to the left. The first ship is built with its bow to the
// north.
function cmpNextSide(ship, to) {
    const at = cmpNextInShip(ship, new $CmpNextPos(Math.floor(to[0]), Math.floor(cmpNextSpot(ship.sub)[2]), Math.floor(to[1])).getCenter())
    const from = ship.burner.getBlockPos()
    return cmpNextDegrees(at.x() - from.getX() - 0.5, at.z() - from.getZ() - 0.5, 180)
}

// A place of the world as the ship's own blocks have it.
function cmpNextInShip(ship, at) {
    return ship.sub.logicalPose()['transformPositionInverse(net.minecraft.world.phys.Vec3)'](at)
}

// From -180 to 180: how far one has to turn to the right from looking along yaw to see something dx blocks east and dz blocks south.
function cmpNextDegrees(dx, dz, yaw) {
    return (Math.atan2(-dx, dz) * 180 / Math.PI - yaw + 720 + 180) % 360 - 180
}

// The top of the land before the ship, leaves and all: [within 40 blocks, within 120]. It climbs two blocks a second and flies seven. Looked at
// is the way to the place and a bit past it, as wide as the ship, and what lies before the bow: 40 blocks if it flies there by and large, or
// the 20 it needs to turn round.
function cmpNextAhead(look, to, side, stop) {
    const way = Math.atan2(to[1] - look.z, to[0] - look.x), top = [-99, -99]
    const long = [Math.min(120, cmpNextFar(look, to) + 16), Math.abs(side) <= 40 ? 40 : stop ? -1 : 20]
    ;[way, way - side * Math.PI / 180].forEach((turn, bow) => {
        for (let i = 0; i <= long[bow]; i += i < 40 ? 4 : 10) for (let lane = -5; lane <= 5; lane += 5) {
            let high = cmpNextTop(look.level, look.x + i * Math.cos(turn) - lane * Math.sin(turn), look.z + i * Math.sin(turn) + lane * Math.cos(turn))
            if (i <= 40) top[0] = Math.max(top[0], high)
            top[1] = Math.max(top[1], high)
        }
    })
    return top
}

// To the next small wreck, and in front of it one thing after the other until its part falls. A ship is hard to lift and turn by a hair, so
// for the first ship and its gun of three blocks the bar works out the two numbers of the Fixed Cannon Mount. Whoever has built something else
// knows how it aims.
function cmpNextAtWreck(player, look) {
    const wreck = cmpNextWreck(player, look)
    if (wreck == null) return ['Fly out of your home, load the gun and fire'] // shots vanish at home
    const part = wreck.part().at(), to = [part.getX() + 0.5, part.getZ() + 0.5], ship = look.ship, state = look.state
    if (cmpNextFar(look, to) > 90) {
        state.fired = null
        state.shots = 0
        state.left = null
        return cmpNextFly(look, to, 'On to the next ' + String(wreck.name()).toLowerCase(), false)
    }
    if (wreck.lever() != null) return ['Pull the lever on the old gun', [wreck.lever().getX(), wreck.lever().getZ()]]
    if (ship == null) return ['Shoot the part off with a cannon', to]
    // The shot kicks the ship back, turns it and lets it swing: nothing to do about that before it is over.
    if (state.fired != null && cmpNextTime(look) - state.fired < 80) return ['Watch the ball']
    const gun = ship.gun == null ? null : ship.gun.getContraption(), barrel = gun == null ? null : gun.getContraption()
    const stand = !ship.first || ship.gun == null || (barrel != null && barrel.presentBlockEntities.size() != 3) ? null : cmpNextStand(look, part)
    // Whoever isn't at a good place yet may drift into the wreck. One that turns there, or for whom there is none, hears only one thing.
    const over = stand != null && stand.at != null && ship.up ? cmpNextOver(look, part) : null
    if (over != null) return [over, stand.at]
    if (stand == null) return ['Turn the ship to the part, load and fire', to]

    // Up it goes at once, but down only over the place where it stops: here there may be trees or a hill under it.
    const aim = cmpNextAim(ship, part), lever = Math.min(12, ship.throttle)
    if (stand.step > lever) return ['Big lever up to ' + stand.step + ': the part is higher', to]
    if (stand.at != null) return cmpNextFly(look, stand.at, 'Slowly, stop where the arrow points', true)
    if (ship.off == 2) return ['Stop here: both small levers on']
    if (stand.step < lever) return ['Big lever down to ' + stand.step + ': the part is lower', to]
    // Whether it hangs still: what the gun has to do has hardly changed since the last look.
    const calm = state.aim != null && Math.abs(aim.high - state.aim.high) < 0.7 && Math.abs(aim.side - state.aim.side) < 0.7
    state.aim = aim
    const turn = cmpNextTurns(ship, aim.side, 30)
    if (turn != 0) return [cmpNextTurn(turn), to]
    if (ship.off == 1) return ['Both small levers on, the ship has to stand still']

    // What lies in the two pieces that hold something: 0 nothing, 1 powder, 2 a ball.
    const middle = cmpNextLoaded(look, ship, 0), front = cmpNextLoaded(look, ship, 1)
    const wrong = (middle == 0 && front == 2) || middle == 2 || (middle == 1 && front == 1)
    if (gun == null) {
        if (middle == null || front == null) return ['The gun misses a piece. Put it back as in the picture']
        return [wrong ? 'Break the two front pieces of the gun and put them back' : 'The lever under the barrel puts the gun together']
    }
    if (wrong) return ['Loaded wrong: switch the lever under the barrel off'] // two charges burst the gun and kill who stands there
    if (middle == 0 && front == 0) {
        // Something stands in the way that the bar doesn't see: the next look finds another side.
        if (state.shots > 3) cmpNextLeave(look, cmpNextFrom(look, part))
        return [(state.fired != null ? 'Missed? ' : '') + 'One Powder Charge into the front of the gun']
    }
    if (front < 2) return [front == 1 ? 'Push it in with the Ram Rod, from the front' : 'Now a Solid Shot into the front of the gun']
    if (!calm || Math.abs(ship.climb) > 0.3) return ['Wait till your ship hangs still']
    if (aim.up == null) {
        if (cmpNextUp(aim.far, aim.high, 0) != null) return [cmpNextTurn(aim.side), to]
        // It should hang where the lever says by now, so it sits on a tree or a rock.
        if (ship.since > 40) cmpNextLeave(look, cmpNextFrom(look, part))
        return ['Wait till your ship hangs still']
    }
    const set = new $CmpNextTag()
    ship.gun.writeToClipboard(look.level.registryAccess(), set, null)
    const number = cmpNextNumber(aim, set.getInt('Pitch'), set.getInt('Yaw'))
    if (number != null) return ['Gun mount: hold right-click on the ' + number]
    return ['Fire: the lever behind the gun' + (String(ship.gun.getBlockState()).indexOf('fire_powered=true') < 0 ? '' : ', off and on again')]
}

// Which of the mount's two numbers has to change, and to what, or null. How many blocks the ball goes wrong by it counts: up to one is good, it
// strays that much by itself. What is set already isn't asked for again: steeply down the best the barrel can do is nearly a block off.
function cmpNextNumber(aim, left, right) {
    const off = [['left', aim.up, left, cmpNextBall(aim.far, left) - aim.high], ['right', Math.round(aim.side), right, (right - aim.side) * aim.far / 57]]
        .find(number => number[1] != number[2] && Math.abs(number[3]) > 0.8)
    return off == null ? null : off[0] + ' number, set ' + (off[1] > 0 ? '+' : '') + off[1]
}

// What lies in a piece of the first ship's gun, 0 the one over the mount, 1 the one before it: 0 nothing, 1 powder, 2 a ball. Null without the
// piece. Put together the gun is a thing of its own and no block of the ship.
function cmpNextLoaded(look, ship, ahead) {
    const mount = ship.gun.getContraption(), barrel = mount == null ? null : mount.getContraption()
    const piece = barrel == null ? look.level.getBlockEntity(ship.gun.getBlockPos().offset(0, 1, -ahead))
        : barrel.presentBlockEntities.get(barrel.getStartPos()['relative(net.minecraft.core.Direction,int)'](barrel.initialOrientation(), ahead))
    if (piece == null || !('cannonBehavior' in piece)) return null
    const inside = cmpNextBlockId(piece.cannonBehavior().block().state())
    return inside == 'minecraft:air' ? 0 : /(powder_charge|cartridge)$/.test(inside) ? 1 : 2
}

// Where the gun has to point, as seen from its mount.
//   high   blocks the part hangs above the gun, in the two seconds until the ball is on its way. far: blocks the ball flies to it.
//   up     the mount's left number, or null when no number does it
//   side   the mount's right number
function cmpNextAim(ship, part) {
    const from = ship.gun.getBlockPos(), at = cmpNextInShip(ship, part.getCenter())
    const dx = at.x() - from.getX() - 0.5, dz = at.z() - from.getZ() - 0.5
    const aim = { high: at.y() - from.getY() - 1.5 - ship.climb * 2, far: Math.sqrt(dx * dx + dz * dz) - 1, side: cmpNextDegrees(dx, dz, ship.gun.getContraptionDirection().getYaw()) }
    aim.up = cmpNextUp(aim.far, aim.high, aim.side)
    return aim
}

// The steps of its big lever from which the first ship's gun reaches the part, how high its pilot is then and how far from the part they stop.
// Those with room to drift come before the others, and then the nearest to the step it is on. After all of them the same once more, 14 blocks
// nearer: where trees stand round the wreck there may be room.
function cmpNextReach(ship, part) {
    const now = Math.max(8, Math.min(12, ship.throttle))
    const all = Object.keys(CMP_NEXT_HANGS).map(step => cmpNextStop({ step: Number(step), y: ship.hangs(step) + 0.9 }, part)).filter(one => one.room >= 4)
        .sort((a, b) => (b.room >= 12) - (a.room >= 12) || Math.abs(a.step - now) - Math.abs(b.step - now) || b.step - a.step)
    return all.concat(all.filter(one => one.stop - 14 >= one.least + 4).map(one => ({ step: one.step, y: one.y, stop: one.stop - 14, most: one.most })))
}

// With a block to spare each way: a ship never stops to the block.
function cmpNextReaches(far, high) {
    return cmpNextUp(far, high - 1, 0) != null && cmpNextUp(far, high + 1, 0) != null
}

// The degrees up or down that bring a ball so much higher after so many blocks with the gun so far turned to a side, or null. It must not hit the
// ship itself: the balloon hangs half a block over the barrel up to one and a half before the mount, the deck lies one and a half under it up to
// three and a half.
function cmpNextUp(far, high, side) {
    const ahead = Math.cos(side * Math.PI / 180) * 0.99, degrees = 180 / Math.PI
    let best = null, least = 1
    for (let up = Math.ceil(-Math.atan(1.5 / 3.5 * ahead) * degrees); up <= Math.atan(0.5 / 1.5 * ahead) * degrees; up++) {
        let miss = Math.abs(cmpNextBall(far, up) - high)
        if (miss >= least) continue
        least = miss
        best = up
    }
    return best
}

// How many blocks above the gun its ball is after so many blocks, the gun this many degrees up. It leaves with this many blocks a tick, loses a
// hundredth of its speed in each and falls 0.05 faster.
const CMP_NEXT_BALL = 3.2 // with one Powder Charge (lab: 3.15 to 3.29)
function cmpNextBall(far, up) {
    const out = CMP_NEXT_BALL * Math.cos(up * Math.PI / 180), rise = CMP_NEXT_BALL * Math.sin(up * Math.PI / 180)
    return (rise + 5) * far / out + 500 * Math.log(1 - 0.01 * far / out)
}

// How far from the part, on the map, a pilot this high may be at most, or cmpwar says they are too far away to get it.
function cmpNextMost(y, part) {
    const near = $CmpNextConfig.WRECK_GIVE_REACH.get() - 2, high = y - part.getY() - 0.5
    return Math.sqrt(Math.max(1600, near * near - high * high))
}

// And how far they stop, and how many blocks deep the room is in which the gun reaches it: one that has to point steeply down needs more distance.
// It is seven blocks before the pilot. In a narrow room they stop at its far end, in a very narrow one beyond it:
// turning its bow to the part takes the ship some ten blocks nearer.
function cmpNextStop(one, part) {
    const most = Math.min(72, cmpNextMost(one.y, part)), high = part.getY() - 1 - one.y
    let least = 16
    while (least < most && !cmpNextReaches(least - 7, high)) least++
    one.least = least
    one.most = most
    one.room = most - least
    one.stop = Math.max(Math.min(50, most - 8), Math.min(least + 8, (least + most) / 2))
    if (one.room < 24) one.stop = most + (one.room < 14 ? 4 : -5)
    return one
}

// Where the ship can shoot from: the step of its big lever, and at, the place to stop, or null when it is well where it is. Null when it finds
// none, or after three that didn't work: then the pilot sees better than the bar what is in the way. The wreck hides its part from some sides,
// and a hill or trees can too. The nearest good side counts, one with room to all sides before others, and it is kept as long as the ship hasn't
// flown past it: it turns in a ring 17 blocks wide, so what lies closer beside it is out of its reach.
function cmpNextStand(look, part) {
    const x = part.getX() + 0.5, z = part.getZ() + 0.5, state = look.state, ship = look.ship
    const key = String(part), more = state.spot.more
    if (state.left == null || state.left.key != key) state.left = { key: key, sides: [], more: null }
    const left = state.left
    // It hangs higher or lower than thought: from there other steps may do. The place it is at stays.
    if (left.more != more) {
        left.more = more
        left.reach = cmpNextReach(ship, part)
        left.none = false
    }
    // What counts is where it comes to rest.
    const rest = cmpNextRest(look)
    const far = cmpNextFar(rest, [x, z]), here = cmpNextFrom(rest, part)
    const good = side => !left.sides.some(one => Math.cos(one - side) > 0.9)
    const past = at => cmpNextFar(look, at) < 20 && Math.abs(cmpNextSide(ship, at)) > 40
    // Each shot kicks the ship back some blocks, so where it stands already more will do than where it stops.
    const well = (one, there) => Math.abs(far - one.stop) < (there ? 22 : 11) && far < (there ? cmpNextMost(one.y, part) : one.most - Math.min(4, one.most - one.stop - 4)) && good(here)
        && cmpNextFree(look, part, here, far, one.y, 0, 3)
    const keep = (one, side, at, there) => state.stand = { key: key, step: one.step, y: one.y, stop: one.stop, most: one.most, side: side, at: at, there: there, looks: 0, turns: 0 }

    const kept = state.stand != null && state.stand.key == key ? state.stand : null
    if (kept != null) {
        // An engine is on for six looks, and it neither moves nor turns: something holds it there, and that is no good place.
        kept.caught = ship.off > 0 && ship.speed < 1 && Math.abs(ship.spin) < 5 ? (kept.caught || 0) + 1 : 0
        if (kept.there && kept.caught > 5) {
            cmpNextLeave(look, kept.side)
            return cmpNextStand(look, part)
        }
        if (well(kept, kept.there)) {
            kept.there = true
            return { step: kept.step, at: null }
        }
        if (kept.there) {
            // With one engine on it flies a ring and may leave the good place on the way round: that counts when it is round, or it never gets there.
            // One turn takes ten looks at most, and near the wreck nothing is let pass.
            if (ship.off == 1 && kept.turns++ < 14 && cmpNextFar(look, [x, z]) > 52) return { step: kept.step, at: null }
            // Too far out with its bow to the part, and free where it would stop: straight on, not round again, and so far in that a part shot off is given.
            let straight = Math.min(kept.stop, kept.most - 4)
            if (far > straight && Math.abs(cmpNextSide(ship, [x, z])) < 40 && good(here) && cmpNextFree(look, part, here, straight, kept.y, 0, 3)) {
                kept.side = here
                kept.turns = 0
                kept.at = [x + straight * Math.cos(here), z + straight * Math.sin(here)]
                return { step: kept.step, at: kept.at }
            }
        }
        // It has been there for a while and can't shoot: trees leave a gap too small to stop in.
        if (cmpNextFar(look, kept.at) < 22 && ++kept.looks > 25) cmpNextLeave(look, kept.side)
        else if (!past(kept.at)) return kept
    }
    for (let one of left.reach) {
        if (well(one, false)) {
            keep(one, here, [rest.x, rest.z], true)
            return { step: one.step, at: null }
        }
        if (left.none || left.sides.length > 2) continue
        let spot = side => [x + one.stop * Math.cos(side), z + one.stop * Math.sin(side)]
        let free = (side, stop, room, air) => cmpNextFree(look, part, side, stop, one.y, room, air)
        for (let i = 0; i < 48; i++) {
            let n = i % 24, side = here + (n % 2 == 0 ? n : -n - 1) / 2 * Math.PI / 12 // 0, 15 degrees to one side, 15 to the other, 30 ...
            if (!good(side) || past(spot(side)) || !free(side, one.stop, 0, 3)) continue
            if (i >= 24 || (free(side, one.stop, 1, 8) && free(side, one.stop + 6, 0, 8) && free(side, one.stop - 6, 0, 8) && free(side + 0.12, one.stop, 0, 8) && free(side - 0.12, one.stop, 0, 8))) return keep(one, side, spot(side), false)
        }
    }
    left.none = true
    return null
}

// Where the ship comes to rest: with an engine on a second later, that long its pilot needs to read that it is enough.
function cmpNextRest(look) {
    const ship = look.ship, on = ship.off > 0 ? 3 : 2
    return { x: look.x + ship.drift[0] * on, z: look.z + ship.drift[1] * on }
}

// What to say to whoever is about to drift into the wreck itself, or null: it is near, or will be, and hangs lower than what stands there. Then it
// stops and rises over it, and only then it goes on: once stopped it hears so a dozen blocks further out too, for the wrecks reach further than
// their parts, and a ship that is sent on before it is over one slides under it.
function cmpNextOver(look, part) {
    const ship = look.ship, state = look.state, to = [part.getX() + 0.5, part.getZ() + 0.5], key = String(part)
    if (state.over == null || state.over.key != key) state.over = { key: key, top: null, held: false }
    const over = state.over, near = over.held ? 46 : 34
    over.held = false
    if (Math.min(cmpNextFar(look, to), cmpNextFar(cmpNextRest(look), to)) > near) return null
    if (over.top == null) {
        over.top = -99
        for (let x = -24; x <= 24; x += 4) for (let z = -24; z <= 24; z += 4) over.top = Math.max(over.top, cmpNextTop(look.level, to[0] + x, to[1] + z))
    }
    const lever = cmpNextLever(ship, over.top + 4)
    // The lever is high enough for a while and it doesn't rise: something holds it, and waiting frees nobody.
    if (look.y > over.top + 3 || (ship.throttle >= lever && ship.since > 20 && ship.climb < 0.3)) return null
    over.held = true
    if (ship.off > 0) return 'Both small levers on, higher land ahead'
    return ship.throttle < lever ? 'Big lever up to ' + lever + ', higher land ahead' : 'Wait till you rise over the land ahead'
}

// On which side of the part the pilot is.
function cmpNextFrom(look, part) {
    return Math.atan2(look.z - part.getZ() - 0.5, look.x - part.getX() - 0.5)
}

// From this side of the part it doesn't work.
function cmpNextLeave(look, side) {
    look.state.left.sides.push(side)
    look.state.stand = null
    look.state.shots = 0
}

// Whether the ship has room with its pilot so far from the part on this side of it, its bow to the part, and nothing stands in the ball's way
// before the last two blocks. room: how many blocks beside its way have to be free too. air: how many under the ship, and behind it, where each
// shot kicks it. What isn't loaded counts as free. Leaves don't stop a ball.
function cmpNextFree(look, part, side, far, y, room, air) {
    const level = look.level, gun = y + 1.5, ahead = 7, high = part.getY() + 0.5 - gun, up = cmpNextUp(far - ahead, high, 0)
    if (up == null || !cmpNextReaches(far - ahead, high)) return false
    const dx = Math.cos(side), dz = Math.sin(side)
    for (let i = -1 - air; i < far - 2; i++) {
        let x = part.getX() + 0.5 + (far - i) * dx, z = part.getZ() + 0.5 + (far - i) * dz
        if (i <= ahead + 2) {
            if (i % 2 == 0 && [-6, -2, 2, 6].some(lane => cmpNextTop(level, x - lane * dz, z + lane * dx) > y - air)) return false
            if (i <= ahead) continue
        }
        let high = gun + cmpNextBall(i - ahead, up)
        for (let off of room > 0 && i < far - 6 ? [[0, 0], [0, room], [0, -room], [room, 0], [-room, 0]] : [[0, 0]]) {
            if (!cmpNextLandThere(level, x - off[0] * dz, z + off[0] * dx)) continue
            let state = level.getBlockState(new $CmpNextPos(Math.floor(x - off[0] * dz), Math.floor(high + off[1]), Math.floor(z + off[0] * dx)))
            if (state.blocksMotion() && cmpNextTag('LEAVES')[cmpNextBlockId(state)] == null) return false
        }
    }
    return true
}

// The nearest small wreck of this land whose part the player hasn't had, or null. Not the one with the old gun on the first evening: whoever has
// pulled a lever in another land still has it before them, and it takes no ship.
function cmpNextWreck(player, look) {
    const land = cmpNextInLand(look) ? look.land : cmpNextHomeLand(look), over = player.persistentData.getBoolean(CMP_NEXT_OVER)
    let next = null, near = 0
    $CmpNextSeason.get().wrecks().forEach(wreck => {
        if ((land != null && String(wreck.land()) != land) || (wreck.lever() != null && !over) || cmpNextPartHad(player, wreck)) return
        let far = cmpNextFar(look, [wreck.part().at().getX(), wreck.part().at().getZ()])
        if (next != null && far >= near) return
        next = wreck
        near = far
    })
    return next
}

function cmpNextPartHad(player, wreck) {
    return $CmpNextWrecks.had(player, wreck.id())
}

// Whether the player has had a part that no lever brings down. A second one could come from the old gun of another land.
function cmpNextShotOne(player) {
    let had = false
    $CmpNextSeason.get().wrecks().forEach(wreck => { if (wreck.lever() == null && cmpNextPartHad(player, wreck)) had = true })
    return had
}

// ---- after the first evening

// What else there is. All of it works alone, too. Chat shows the first five the player has not done, as buttons, so it never says the same
// thing for long. The Quest Book is no help there: it is the crew's, and whoever joins one opens a book with everybody's ticks in it.
//   name          the button, and gives: its tooltip, what one gets
//   quest and id  the page or quest it opens and the id the book gives that one (scripts/test_next_step.py compares them), or run: a command.
//                 For a quest the id is its first task's: that opens the same window, and the page behind it stays in the middle
//   done          an advancement, or a question
//   ship          needs one
const CMP_NEXT_IDEAS = [
    { name: 'More parts', run: '/next wreck', gives: 'The bar leads you to a small wreck you have not been to, with three crates', done: (player, look) => cmpNextWreck(player, look) == null, ship: true },
    { name: 'A crew', run: '/crews', gives: 'Start one, or ask to join one', done: 'cmp:quest/crew' },
    { name: 'A pass', quest: 'chapter/map', id: '2E69C80588460265', gives: "Forty balls, and its four new parts a day are your crew's",
        done: player => ['old_rockets', 'frozen_airships', 'hanging_rocks'].some(pass => cmpNextHas(player, 'pass_' + pass)), ship: true },
    { name: 'A tunnel', quest: 'machines/bore', id: '615663D55E2E8E28', gives: 'A bore cart digs you a way through the mountains, to the oil', done: 'cmp:quest/tunnel' },
    { name: 'Music', run: '/job dj', gives: 'Be the DJ: a jukebox, three discs and a lute to start with', done: 'cmp:quest/job' },
    { name: 'Food', run: '/job cook', gives: 'Be the cook: five dishes that help for half an hour', done: 'cmp:quest/job' },
    { name: 'Oil', quest: 'map/oil', id: '43E27B59A7229053', gives: 'Diesel from it burns in thrusters', done: 'cmp:quest/fuel' },
    { name: 'A train', quest: 'map/oil_train', id: '3638999DF50EC945', gives: 'One tank wagon is worth 18 walks with buckets', done: 'create:train' },
    { name: 'War', run: '/war', gives: 'Declare it on a crew that holds a big wreck', done: 'cmp:quest/war', ship: true },
    { name: 'Coins', run: '/sell', gives: 'The server buys metal, and /shop takes the coins', done: 'cmp:quest/market' },
]

function cmpNextIdeas(player, hasShip) {
    const look = cmpNextLookAt(player, {})
    const done = idea => typeof idea.done == 'string' ? player.isAdvancementDone(idea.done) : idea.done(player, look)
    const left = CMP_NEXT_IDEAS.filter(idea => (hasShip || !idea.ship) && !done(idea)).slice(0, 5)
    if (left.length == 0) return player.tell(Text.gold('You have done it all. Show somebody new how it goes.'))
    player.tell(cmpCrewsLine('What now?', 'gold', left.map(idea => [idea.name, 'green', idea.run || '/ftbquests open_book ' + idea.id, idea.gives])))
}

// ---- what a step needs to know

const $CmpNextBar = Java.loadClass('net.minecraft.server.level.ServerBossEvent')
const $CmpNextColor = Java.loadClass('net.minecraft.world.BossEvent$BossBarColor')
const $CmpNextOverlay = Java.loadClass('net.minecraft.world.BossEvent$BossBarOverlay')
const $CmpNextPos = Java.loadClass('net.minecraft.core.BlockPos')
const $CmpNextBox = Java.loadClass('net.minecraft.world.phys.AABB')
const $CmpNextRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $CmpNextBlockTags = Java.loadClass('net.minecraft.tags.BlockTags')
const $CmpNextProperties = Java.loadClass('net.minecraft.world.level.block.state.properties.BlockStateProperties')
const $CmpNextHeight = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
const $CmpNextArray = Java.loadClass('java.util.ArrayList')
const $CmpNextMap = Java.loadClass('java.util.HashMap')
const $CmpNextPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
const $CmpNextConfig = Java.loadClass('dev.cmp.cmpwar.CmpWarConfig')
const $CmpNextData = Java.loadClass('dev.cmp.cmpwar.CmpWarData')
const $CmpNextClaims = Java.loadClass('dev.cmp.cmpwar.ClaimService')
const $CmpNextTier = Java.loadClass('dev.cmp.cmpwar.Tier')
const $CmpNextHomes = Java.loadClass('dev.cmp.cmpwar.Homes')
const $CmpNextSeason = Java.loadClass('dev.cmp.cmpwar.places.SeasonMap')
const $CmpNextLands = Java.loadClass('dev.cmp.cmpwar.places.Lands')
const $CmpNextWrecks = Java.loadClass('dev.cmp.cmpwar.places.Wrecks')
const $CmpNextGuard = Java.loadClass('dev.cmp.cmpwar.places.PlaceGuard')
const $CmpNextSafe = Java.loadClass('dev.cmp.cmpwar.SafeZone')
const $CmpNextSpawn = Java.loadClass('dev.cmp.cmpwar.spawn.SpawnService')
const $CmpNextWorld = Java.loadClass('dev.cmp.cmpwar.compat.SableCompat')
const $CmpNextCannons = Java.loadClass('dev.cmp.cmpwar.compat.CbcCompat')
const $CmpNextSable = Java.loadClass('dev.ryanhcode.sable.companion.SableCompanion')
const $CmpNextShipBox = Java.loadClass('dev.ryanhcode.sable.companion.math.BoundingBox3d')
const $CmpNextSeat = Java.loadClass('dev.cmp.fixes.SeatFacing')
const $CmpNextPlanData = Java.loadClass('com.simibubi.create.AllDataComponents')
const $CmpNextGlue = Java.loadClass('com.simibubi.create.content.contraptions.glue.SuperGlueEntity')
const $CmpNextStats = Java.loadClass('net.minecraft.stats.Stats')
const $CmpNextName = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $CmpNextTag = Java.loadClass('net.minecraft.nbt.CompoundTag')

// Kept with the player: the bar switched off, the first evening over, the arrow to the next small wreck after that, where the picture of
// the ship stands, where the ship was last and which one it was.
const CMP_NEXT_OFF = 'cmp_s3_next_off'
const CMP_NEXT_OVER = 'cmp_s3_next_over'
const CMP_NEXT_ARROW = 'cmp_s3_next_arrow'
const CMP_NEXT_PLAN = 'cmp_s3_next_plan'
const CMP_NEXT_SHIP = 'cmp_s3_next_ship'
const CMP_NEXT_SUB = 'cmp_s3_next_sub'

let cmpNextStates = {} // player id -> their bar and what was seen a second ago

// Everything the steps ask about, looked at once a second. A player on a ship is where the ship is in the world, not where its blocks lie.
function cmpNextLookAt(player, state) {
    const level = player.level
    const at = $CmpNextWorld.worldPosition(level, player.position())
    const look = { level: level, state: state, x: at.x(), y: at.y(), z: at.z(), station: $CmpNextSafe.contains(player), home: $CmpNextHomes.at(player) }
    look.land = cmpNextLandAt(look.x, look.z)
    look.teamId = $CmpNextClaims.teamOf(player.getServer(), player.getGameProfile().getId())
    look.team = String(look.teamId)
    look.atHome = look.home != null && cmpNextCrewOf(level, look.home) == look.team
    look.ship = cmpNextShip(player, look)
    look.mine = look.ship != null && look.ship.mine ? look.ship : null
    return look
}

// ICE, CANYONS, JUNGLE, MIDDLE or MOUNTAIN, or null without a map.
function cmpNextLandAt(x, z) {
    const land = $CmpNextLands.at(Math.floor(x), Math.floor(z))
    return land == null ? null : String(land)
}

function cmpNextInLand(look) {
    return look.land == 'ICE' || look.land == 'CANYONS' || look.land == 'JUNGLE'
}

// "the ice", as the map has it.
function cmpNextLandName(land) {
    let name = null
    $CmpNextSeason.get().lands().forEach((one, arrival) => { if (String(one) == land) name = String(arrival.name()) })
    return name || 'another land'
}

function cmpNextTime(look) {
    return look.level.getServer().getTickCount()
}

function cmpNextFar(look, to) {
    return Math.sqrt((to[0] - look.x) * (to[0] - look.x) + (to[1] - look.z) * (to[1] - look.z))
}

// Whose a Protection Block is now: one that a player put down alone is the crew's they joined since.
function cmpNextCrewOf(level, block) {
    return String($CmpNextClaims.currentTeam(level.getServer(), block.team(), block.holder()))
}

// The Protection Block on land nearest to the player that is theirs or their crew's, as [x, z], or null.
function cmpNextOwnLand(look) {
    if (look.own !== undefined) return look.own
    look.own = null
    $CmpNextData.get(look.level.getServer()).blocks().forEach(block => {
        if (!block.land() || cmpNextCrewOf(look.level, block) != look.team) return
        let at = [block.pos().getX(), block.pos().getZ()]
        if (look.own == null || cmpNextFar(look, at) < cmpNextFar(look, look.own)) look.own = at
    })
    return look.own
}

function cmpNextHomeLand(look) {
    const own = cmpNextOwnLand(look)
    return own == null ? null : cmpNextLandAt(own[0], own[1])
}

// A place kept with the player, as a list of numbers, or null.
function cmpNextKept(player, key) {
    const text = String(player.persistentData.getString(key))
    return text == '' ? null : text.split(',').map(n => Number(n))
}

// True when it is another one than before.
function cmpNextKeep(player, key, numbers) {
    const text = numbers.map(n => String(Math.floor(n))).join(',')
    if (String(player.persistentData.getString(key)) == text) return false
    player.persistentData.putString(key, text)
    return true
}

// Calls each(stack, id) for every stack the player carries.
function cmpNextBag(player, each) {
    const inv = player.inventory
    for (let i = 0; i < inv.getContainerSize(); i++) {
        let stack = inv.getItem(i) // let: Rhino keeps the first value of a const declared in a loop
        if (!stack.isEmpty()) each(stack, String(stack.getId()))
    }
}

function cmpNextCarries(player, id) {
    let found = false
    cmpNextBag(player, (stack, name) => { if (name == id) found = true })
    return found
}

// The blocks in a tag: their ids as keys, the blocks as values.
let cmpNextTags = {}
function cmpNextTag(name) {
    if (cmpNextTags[name] == null) {
        let blocks = {}
        $CmpNextRegistries.BLOCK.getTagOrEmpty($CmpNextBlockTags[name]).forEach(holder => { blocks[String(holder.getRegisteredName())] = holder.value() })
        cmpNextTags[name] = blocks
    }
    return cmpNextTags[name]
}

// ---- the picture of the first ship

// The blocks of the plan, from the same file the players' picture comes from: where each stands, counted from the low corner, and which
// block it is. Planks and envelopes may be of any wood and any colour.
let cmpNextParts = null
let cmpNextSize = null
function cmpNextShipPlan() {
    if (cmpNextParts != null) return cmpNextParts
    const plan = NBTIO.read('kubejs/data/cmp/structure/first_ship.nbt')
    const size = plan.getList('size', 3)
    cmpNextSize = [size.getInt(0), size.getInt(1), size.getInt(2)]
    const palette = plan.getList('palette', 10)
    const blocks = plan.getList('blocks', 10)
    const parts = []
    for (let i = 0; i < blocks.size(); i++) {
        let block = blocks.getCompound(i)
        let id = String(palette.getCompound(block.getInt('state')).getString('Name'))
        let pos = block.getList('pos', 3)
        if (id != 'minecraft:air') parts.push([pos.getInt(0), pos.getInt(1), pos.getInt(2), cmpNextKind(id)])
    }
    cmpNextParts = parts
    return parts
}

function cmpNextKind(id) {
    if (cmpNextTag('PLANKS')[id] != null) return 'planks'
    return /^aeronautics:\w+_envelope$/.test(id) ? 'envelope' : id
}

// The same for a block in the world. Kept for each block of the game that was met: somebody who builds has the whole ship looked at once a second.
const cmpNextKinds = new $CmpNextMap()
function cmpNextKindAt(level, pos) {
    const block = level.getBlockState(pos).getBlock()
    let kind = cmpNextKinds.get(block)
    if (kind == null) {
        kind = cmpNextKind(String($CmpNextRegistries.BLOCK.getKey(block)))
        cmpNextKinds.put(block, kind)
    }
    return kind
}

// held: the plan is in the player's bag. at: the low corner of the picture, as the plan says since it was put down. It is kept with the
// player, for when the plan lies in a chest. turned: engines and gun parts know their direction only as long as the plan stands as it came.
function cmpNextPlan(player) {
    const plan = { held: false, turned: false }
    let put = null
    cmpNextBag(player, (stack, id) => {
        if (id != 'create:schematic') return
        let data = stack.getComponents()
        if (String(data.get($CmpNextPlanData.SCHEMATIC_FILE)) != 'First ship.nbt') return
        plan.held = true
        let at = data.get($CmpNextPlanData.SCHEMATIC_ANCHOR)
        if (String(data.get($CmpNextPlanData.SCHEMATIC_DEPLOYED)) != 'true' || at == null) return
        plan.turned = [data.get($CmpNextPlanData.SCHEMATIC_ROTATION), data.get($CmpNextPlanData.SCHEMATIC_MIRROR)].some(way => way != null && String(way) != 'NONE')
        put = [at.getX(), at.getY(), at.getZ()]
    })
    if (put != null && cmpNextKeep(player, CMP_NEXT_PLAN, put)) cmpNextLost(player)
    plan.at = cmpNextKept(player, CMP_NEXT_PLAN)
    return plan
}

// Too far from the place of the picture to see what stands there, or its land isn't loaded yet.
function cmpNextNoSight(look, at) {
    cmpNextShipPlan()
    if (at == null || cmpNextFar(look, [at[0] + cmpNextSize[0] / 2, at[2] + cmpNextSize[2] / 2]) > 64) return true
    return [0, cmpNextSize[0] - 1].some(x => [0, cmpNextSize[2] - 1].some(z => !cmpNextLandThere(look.level, at[0] + x, at[2] + z)))
}

// How many blocks of the ship stand where the picture shows them, or -1 from too far away to say.
function cmpNextBuilt(look, at) {
    if (cmpNextNoSight(look, at)) return -1
    if (look.built == null) look.built = cmpNextCount(at, (part, pos) => part[3] == cmpNextKindAt(look.level, pos))
    return look.built
}

// How many blocks of the ship the glue has hold of, or -1 from too far away to say.
function cmpNextGlued(look, at) {
    if (cmpNextNoSight(look, at)) return -1
    if (look.glued == null) {
        let boxes = []
        look.level['getEntitiesOfClass(java.lang.Class,net.minecraft.world.phys.AABB)']($CmpNextGlue,
            new $CmpNextBox(at[0], at[1], at[2], at[0] + cmpNextSize[0], at[1] + cmpNextSize[1], at[2] + cmpNextSize[2])).forEach(glue => boxes.push(glue.getBoundingBox()))
        look.glued = boxes.length == 0 ? 0 : cmpNextCount(at, (part, pos) =>
            boxes.some(box => box.contains(pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5)))
    }
    return look.glued
}

function cmpNextCount(at, fits) {
    return cmpNextShipPlan().filter(part => fits(part, new $CmpNextPos(at[0] + part[0], at[1] + part[1], at[2] + part[2]))).length
}

function cmpNextBlockId(state) {
    return String($CmpNextRegistries.BLOCK.getKey(state.getBlock()))
}

// The Physics Assembler has been used and nothing of the ship stands in its place any more: it has become a ship.
function cmpNextLeftGround(player, look) {
    return cmpNextAssembled(player) && cmpNextBuilt(look, cmpNextPlan(player).at) == 0
}

// How often the player has used an assembler. The game counts it in their statistics. The statistic is looked up once: each lookup by a new name
// leaves an entry behind for good.
let cmpNextAssemblies = null
function cmpNextAssembled(player) {
    if (cmpNextAssemblies == null) cmpNextAssemblies = $CmpNextStats.CUSTOM.get($CmpNextRegistries.CUSTOM_STAT.get($CmpNextName.parse('simulated:interact_with_assembler')))
    return player.stats.get(cmpNextAssemblies)
}

// ---- the ship

// The airship the player stands or sits on, or null.
//   mine: it has a Hot Air Burner, no other crew's Protection Block is on it, and the player has used an assembler. Who never did can still
//   sit in a seat of their own crew's ship, and from then on stand on it too: two players may have built it together. A guest who only stands
//   on one learns nothing by that.
//   ground: the height of what is under it. air: blocks between that and its lowest point. up: it has left the ground. On a slope there is air
//   under a ship that stands.
//   drift: blocks a second to the east and to the south since the last look, speed: both together, climb: up.
//   spin: degrees a second to the right.
//   since: the seconds since the big lever was last moved.
//   first: it is the ship of the plan. off: how many of the plan's two small levers are off, 0 on any other ship. turns: 1 while its left
//   engine runs alone and pushes it to the right, -1 the other way round.
//   gun: its Fixed Cannon Mount, if it has one.
function cmpNextShip(player, look) {
    const sub = $CmpNextSable.INSTANCE.getTrackingOrVehicleSubLevel(player)
    if (sub == null) return null
    const parts = cmpNextShipParts(sub, look.state)
    const spot = cmpNextSpot(sub)
    const now = cmpNextTime(look), way = sub.logicalPose().orientation()
    const bow = Math.atan2(-2 * (way.x() * way.z() + way.w() * way.y()), 1 - 2 * (way.x() * way.x() + way.y() * way.y())) * 180 / Math.PI
    const last = look.state.spot != null && look.state.spot.sub == parts.sub ? look.state.spot : null
    const ship = { sub: sub, burner: parts.burner, solids: parts.solids, core: parts.core, gun: parts.gun, first: false, off: 0, turns: 0, drift: [0, 0], speed: 0, climb: 0, spin: 0, up: false }
    ship.throttle = parts.lever == null ? 0 : parts.lever.getState()
    // Without a lock it is theirs if they were aboard it before, if it is where they were last aboard one, if it left the spot of their own
    // picture, or, their own design, if they have used an assembler since they lost one (cmpNextLost): a friend's unlocked ship is not.
    const picture = cmpNextPlan(player).at, stands = cmpNextBuilt(look, picture), aboard = cmpNextKept(player, CMP_NEXT_SHIP)
    const theirs = parts.sub == String(player.persistentData.getString(CMP_NEXT_SUB)) || (stands >= 0 && stands < cmpNextShipPlan().length / 2)
        || (picture == null && cmpNextAssembled(player) > (aboard == null ? 0 : aboard[3] || 0))
        || (aboard != null && aboard.length == 3 && Math.abs(aboard[0] - spot[0]) + Math.abs(aboard[1] - spot[1]) < 48)
    ship.mine = parts.burner != null && (parts.core == null ? cmpNextAssembled(player) && theirs
        : cmpNextCrewOf(look.level, parts.core) == look.team && (cmpNextAssembled(player) || player.isPassenger() || cmpNextHas(player, 'ship')))
    // Not there yet, on a fast flight: what was under it before, or the server stands still until that land is read.
    if (cmpNextLandThere(look.level, spot[0], spot[1])) look.state.ground = look.level.getHeight($CmpNextHeight.MOTION_BLOCKING, Math.floor(spot[0]), Math.floor(spot[1]))
    ship.ground = look.state.ground == null ? sub.boundingBox().minY() : look.state.ground
    ship.air = sub.boundingBox().minY() - ship.ground
    if (last != null && now > last.tick) {
        let drift = [0, 1, 2].map(i => (spot[i] - last.at[i]) * 20 / (now - last.tick))
        ship.drift = [drift[0], drift[1]]
        ship.speed = Math.sqrt(drift[0] * drift[0] + drift[1] * drift[1])
        ship.climb = drift[2]
        ship.spin = ((bow - last.bow + 540) % 360 - 180) * 20 / (now - last.tick)
    }
    const moved = last == null || last.throttle != ship.throttle
    look.state.spot = { sub: parts.sub, at: spot, bow: bow, tick: now, throttle: ship.throttle, moved: moved ? now : last.moved, up: last != null && last.up, more: last == null ? 0 : last.more }
    ship.since = (now - look.state.spot.moved) / 20
    if (parts.burner != null) {
        // The two small levers of the plan, counted from its burner. Another ship has something else there, and then nothing is said about them.
        let small = [-1, 1].map(side => look.level.getBlockState(parts.burner.getBlockPos().offset(side, 3, 3))).filter(state => cmpNextBlockId(state) == 'minecraft:lever')
        ship.first = small.length == 2
        if (ship.first) {
            let off = small.map(state => String(state.getValue($CmpNextProperties.POWERED)) != 'true')
            ship.off = off.filter(one => one).length
            ship.turns = off[0] == off[1] ? 0 : off[0] ? 1 : -1
        }
    }
    ship.up = look.state.spot.up = !cmpNextDown(ship) && (look.state.spot.up || Math.abs(ship.climb) > 0.5 || ship.speed > 4 || ship.air > 20)
    ship.hangs = cmpNextHangs(look, ship)
    if (ship.mine) {
        look.state.sub = sub
        cmpNextKeep(player, CMP_NEXT_SHIP, spot)
        player.persistentData.putString(CMP_NEXT_SUB, parts.sub)
    } else if (look.state.sub != null && String(look.state.sub.getUniqueId()) == parts.sub) {
        look.state.sub = null // they have left its crew
    }
    return ship
}

// How high the ship hangs on a step of its big lever. Whoever has built on it has made it heavier: how much that is shows once it hangs still.
// Flying lifts it by up to five blocks and turning lets it sink as much (lab), so on the way only more than that counts, and after it a bit less.
function cmpNextHangs(look, ship) {
    const spot = look.state.spot, table = CMP_NEXT_HANGS[Math.min(12, ship.throttle)]
    const more = table == null || !ship.up || ship.since < 20 || Math.abs(ship.climb) > 0.2 ? spot.more : look.y - 0.9 - table
    if (Math.abs(more - spot.more) > (ship.off == 0 && ship.speed < 0.5 ? 4 : 7)) spot.more = more
    return step => CMP_NEXT_HANGS[step] + spot.more
}

// Where a ship is, as [x, z, y].
function cmpNextSpot(sub) {
    const at = sub.logicalPose().position()
    return [at.x(), at.z(), at.y()]
}

// The few blocks of a ship the steps ask about. Looked up again every five seconds: a big ship has hundreds of machines.
function cmpNextShipParts(sub, state) {
    const id = String(sub.getUniqueId())
    if (state.parts != null && state.parts.sub == id && state.parts.looks++ < 5) return state.parts
    const parts = { sub: id, looks: 0, burner: null, solids: [], lever: null, core: null, gun: null }
    sub.getPlot().getLoadedChunks().forEach(holder => {
        holder.getChunk().getBlockEntities().forEach((pos, machine) => {
            let block = cmpNextBlockId(machine.getBlockState())
            if (block == 'aeronautics:adjustable_burner') parts.burner = machine
            else if (block == 'createpropulsion:solid_burner') parts.solids.push(machine)
            else if (block == 'simulated:throttle_lever') parts.lever = machine
            else if (block == 'cmpwar:protection_block') parts.core = machine
            else if (block == 'createbigcannons:fixed_cannon_mount') parts.gun = machine
        })
    })
    state.parts = parts
    return parts
}

// Coal in the Hot Air Burner: it holds ten, and one burns for 1600 ticks.
function cmpNextCoal(ship) {
    return Math.min(10, Math.ceil(ship.burner['aeroBurnerFuel$getSolidFuelTicks']() / 1600))
}

function cmpNextFed(ship) {
    return ship.solids.filter(burner => !burner.getFuelStack().isEmpty()).length
}

// ---- the bar

// Eight arrows, clockwise from straight ahead, all in the game's own font. The slanted ones are the bold kind: the thin ones are hard to see.
const CMP_NEXT_ARROWS = ['\u2191', '\u2b08', '\u2192', '\u2b0a', '\u2193', '\u2b0b', '\u2190', '\u2b09']

// The arrow to something dx blocks east and dz blocks south, for somebody who looks along yaw: 0 is south, 90 west, 180 north.
function cmpNextArrow(dx, dz, yaw) {
    const turn = Math.atan2(-dx, dz) * 180 / Math.PI - yaw
    return CMP_NEXT_ARROWS[Math.round((((turn % 360) + 360) % 360) / 45) % 8]
}

// A notch for each step. The game draws notches for 6, 10, 12 and 20 of them, and a plain bar for any other number.
function cmpNextOverlay() {
    const steps = CMP_NEXT_STEPS.length
    return [6, 10, 12, 20].indexOf(steps) < 0 ? $CmpNextOverlay.PROGRESS : $CmpNextOverlay['NOTCHED_' + steps]
}

// The bars outlive a reload of the scripts. So they are kept with the server too, where the next run finds them and takes them off the
// screens. (KubeJS' own global can only be written to by startup scripts.)
let cmpNextBars = null
function cmpNextFindBars(server) {
    const kept = server.getData()
    if (kept.get('cmpNextBars') != null) kept.get('cmpNextBars').forEach(bar => bar.removeAllPlayers())
    cmpNextBars = new $CmpNextArray()
    kept.put('cmpNextBars', cmpNextBars)
}

function cmpNextHas(player, key) {
    return player.isAdvancementDone('cmp:quest/' + key)
}

// The step whose turn it is, or the length of the list after the last one.
function cmpNextNow(player, look) {
    const now = CMP_NEXT_STEPS.findIndex(step => !cmpNextHas(player, step.key) && !(step.skip != null && step.skip(player, look)))
    return now < 0 ? CMP_NEXT_STEPS.length : now
}

// Ticks one step that is done: the one whose turn it is, or a later one that is looked at early. False when there is none.
function cmpNextTick(player, look) {
    const now = cmpNextNow(player, look)
    for (let i = now; i < CMP_NEXT_STEPS.length; i++) {
        let step = CMP_NEXT_STEPS[i]
        if (step.done == null || (i > now && !step.early) || cmpNextHas(player, step.key) || !step.done(player, look)) continue
        if (step.also != null) step.also.forEach(key => cmpQuestDone(player, key))
        return cmpQuestDone(player, step.key)
    }
    return false
}

function cmpNextSay(player, look, step) {
    if (step.needs == 'ship' && look.mine == null) return cmpNextToShip(player, look)
    const dry = look.mine != null && (step.key == 'next_part' || (!look.atHome && (look.mine.air > 3 || step.key == 'back'))) ? cmpNextDry(look.mine) : null
    if (dry != null) return dry
    const none = cmpNextOwnLand(look) == null
    if (step.needs == 'home' && none) step = CMP_NEXT_STEPS.find(one => one.key == 'home')
    if (step.needs == 'land' && none && !cmpNextInLand(look)) {
        // In the mountains the land they came from may be much nearer than the Station.
        let spot = step.key == 'home' && look.land == 'MOUNTAIN' ? cmpNextHomeSpot(look) : null
        // The search goes on for up to half a minute, and anew after every 64 blocks. Until it is through the bar says what it said last.
        if (step.key == 'home' && look.land == 'MOUNTAIN' && spot == null && look.state.search.next < CMP_NEXT_ROUND.length) {
            return look.state.text == null ? ['Walk to a good place for your home'] : [look.state.text, look.state.to]
        }
        return spot == null ? cmpNextDoor(player, look) : ['Walk to a good place for your home', spot]
    }
    return step.text(player, look)
}

// Once a second for each player: tick what is done, then show the first step that isn't.
function cmpNextLook(player) {
    const id = String(player.getGameProfile().getId())
    const data = player.persistentData
    const over = data.getBoolean(CMP_NEXT_OVER)
    // Not in the first five seconds: the welcome comes first (s2_welcome.js).
    if ((over && !data.getBoolean(CMP_NEXT_ARROW)) || !data.getBoolean(CMP_QUEST_BOOK_GIVEN)) return
    if (!player.isAlive() || player.isSpectator()) {
        cmpNextHide(id)
        return
    }
    const state = cmpNextStates[id] || (cmpNextStates[id] = {})
    const look = cmpNextLookAt(player, state)
    if (over) return cmpNextToWreck(player, look)
    let left = CMP_NEXT_STEPS.length
    while (left-- > 0 && cmpNextTick(player, look)) continue
    const now = cmpNextNow(player, look)
    if (now == CMP_NEXT_STEPS.length) {
        data.putBoolean(CMP_NEXT_OVER, true)
        cmpNextHide(id)
        player.tell(Text.gold('That was your first evening.'))
        cmpNextIdeas(player, true)
        return
    }
    const step = CMP_NEXT_STEPS[now]
    const say = cmpNextKit(player) || cmpNextSay(player, look, step)
    state.step = step.key
    cmpNextPut(state, say, (now + Math.max(0, Math.min(1, say[2] || 0))) / CMP_NEXT_STEPS.length)
    if (data.getBoolean(CMP_NEXT_OFF)) cmpNextTakeOff(state)
    else cmpNextDraw(player, state)
}

// /next wreck, after the first evening: the same way to the next small wreck, until the player has had them all.
function cmpNextToWreck(player, look) {
    if (cmpNextWreck(player, look) != null) {
        cmpNextPut(look.state, (look.ship != null ? cmpNextDry(look.ship) : null) || cmpNextAtWreck(player, look), 1)
        return cmpNextDraw(player, look.state)
    }
    player.persistentData.putBoolean(CMP_NEXT_ARROW, false)
    cmpNextHide(String(player.getGameProfile().getId()))
    player.tell(Text.gold('You have had the part of every small wreck in this land.'))
    player.tell(Text.gold('Their crates are full again after 20 hours.'))
}

// The kit comes with the first arrival in a land. Whose bag was full then has none yet, and no step works without it.
function cmpNextKit(player) {
    return player.persistentData.getBoolean(CMP_KIT_GIVEN) || !cmpNextHas(player, 'land') ? null : ['Make some room in your bag and type /kit']
}

//   say    [sentence, where to go], as a step's text gives them
//   fill   how full the bar is, from 0 to 1
function cmpNextPut(state, say, fill) {
    state.text = say[0]
    state.to = say[1]
    state.fill = fill
}

// Puts the sentence, the arrow and the fill on the player's screen. The game sends only what changed.
function cmpNextDraw(player, state) {
    let text = state.text
    if (state.to != null) {
        let at = $CmpNextWorld.worldPosition(player.level, player.position())
        let far = cmpNextFar({ x: at.x(), z: at.z() }, state.to)
        // In a seat on a ship the game knows only which way the player looks as seen from the ship.
        let yaw = player.isPassenger() ? $CmpNextSeat.worldYaw(player, player.getYaw(), player.getPitch()) : player.getYaw()
        if (far >= 8) text += '  ' + cmpNextArrow(state.to[0] - at.x(), state.to[1] - at.z(), yaw) + ' ' + (far >= 100 ? Math.round(far / 10) * 10 : Math.round(far / 5) * 5) + ' blocks'
    }
    if (state.bar == null) {
        state.bar = new $CmpNextBar(Text.of(text), $CmpNextColor.YELLOW, cmpNextOverlay())
        state.shown = text
        cmpNextBars.add(state.bar)
    }
    state.bar.setProgress(state.fill)
    if (state.shown != text) state.bar.setName(Text.of(text))
    state.shown = text
    if (state.player != player) { // new on the screen, or a new body after a death
        state.bar.removeAllPlayers()
        state.bar.addPlayer(player)
        state.player = player
    }
}

function cmpNextTakeOff(state) {
    if (state.bar == null) return
    state.bar.removeAllPlayers()
    cmpNextBars.remove(state.bar)
    state.bar = null
    state.player = null
}

function cmpNextHide(id) {
    if (cmpNextStates[id] == null) return
    cmpNextTakeOff(cmpNextStates[id])
    delete cmpNextStates[id]
}

// Each player is looked at once a second, not all in the same tick. An arrow turns with the player four times a second.
let cmpNextErrors = {} // so that a broken step fills one line of the log, not one a second
ServerEvents.tick(event => {
    if (cmpNextBars == null) cmpNextFindBars(event.getServer())
    const tick = event.getServer().getTickCount()
    const players = event.getServer().getPlayerList().getPlayers()
    for (let i = 0; i < players.size(); i++) {
        let turn = (tick + i) % 20
        if (turn % 5 != 0) continue
        let player = players.get(i)
        try {
            if (turn == 0) {
                cmpNextLook(player)
            } else {
                let state = cmpNextStates[String(player.getGameProfile().getId())]
                if (state != null && state.bar != null && state.to != null) cmpNextDraw(player, state)
            }
        } catch (err) {
            if (!cmpNextErrors[err]) console.error('[next] ' + player.getGameProfile().getName() + ': ' + err)
            cmpNextErrors[err] = true
        }
    }
})

PlayerEvents.loggedOut(event => cmpNextHide(String(event.player.getGameProfile().getId())))

// The first shot. Big Cannons doesn't say who fired, so it is whoever stands nearest to where the ball leaves the barrel, up to 32 blocks
// away. Shots at home, in the Station and on safe ground are taken away before this listener, so they don't count.
NativeEvents.onEvent($CmpNextPriority.LOWEST, 'net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => {
    try {
        let shot = event.getEntity()
        if (!$CmpNextCannons.isCannonProjectile(shot) || event.loadedFromDisk()) return
        let from = $CmpNextWorld.worldPosition(event.getLevel(), shot.position())
        let gunner = null
        let best = 32 * 32
        event.getLevel().getServer().getPlayerList().getPlayers().forEach(player => {
            if (player.level != event.getLevel() || player.isSpectator()) return
            let far = $CmpNextWorld.worldPosition(player.level, player.position()).distanceToSqr(from)
            if (far > best) return
            best = far
            gunner = player
        })
        if (gunner == null) return
        cmpQuestDone(gunner, 'shot')
        let state = cmpNextStates[String(gunner.getGameProfile().getId())]
        if (state == null) return
        state.fired = shot.getServer().getTickCount()
        state.shots = (state.shots || 0) + 1
    } catch (err) {
        console.error('[next] a shot: ' + err)
    }
})

//   wreck   /next wreck: the arrow to the next small wreck, on or off. During the first evening the bar leads there anyway.
function cmpNextCommand(source, wreck) {
    const player = source.player
    if (!player) {
        source.sendFailure(Text.of('Only players can use /next.'))
        return 0
    }
    const data = player.persistentData
    if (data.getBoolean(CMP_NEXT_OVER)) {
        if (!wreck) cmpNextIdeas(player, true)
        else {
            let on = !data.getBoolean(CMP_NEXT_ARROW)
            data.putBoolean(CMP_NEXT_ARROW, on)
            if (!on) cmpNextHide(String(player.getGameProfile().getId()))
            player.tell(Text.yellow(on ? 'The bar at the top leads you there. /next wreck takes it off.' : 'The bar is off. /next wreck brings it back.'))
        }
        return 1
    }
    const off = !wreck && !data.getBoolean(CMP_NEXT_OFF)
    data.putBoolean(CMP_NEXT_OFF, off)
    player.tell(Text.yellow(off ? 'The bar is off. /next brings it back.' : 'The bar at the top shows your next step again.'))
    // Whoever takes it off wants something else than the first ship, or has lost it.
    if (off) cmpNextIdeas(player, false)
    return 1
}

ServerEvents.commandRegistry(event => {
    const literal = name => event.commands.literal(name)
    event.register(literal('next').executes(ctx => cmpNextCommand(ctx.source, false)).then(literal('wreck').executes(ctx => cmpNextCommand(ctx.source, true))))
})
