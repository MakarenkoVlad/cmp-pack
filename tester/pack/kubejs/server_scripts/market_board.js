// /market: every player shop there is, at home and on ships, with what it sells, its price, whose it is and where it stands.
// Frigulus, 2026-11-11: "a cool small ui showing all vendors in city w their location, content, and price ... I type
// /market, I can browse and type diamonds". Vlad: "okay then we do this", vendors read from Create's own shops, on a
// screen of its own.
//
//   /market              the screen (cmpshop's MarketScreen), or the first shops in chat for a game without it
//   /market <words>      the same, already searched
//   /market buying       the shops that give coins for something
//
// A shop is Create's own: a Table Cloth turned into a shop with a Shopping List and a price tag, tied to a Stock
// Ticker. Numismatics vendors stay off (numismatics.js: they can make coins from nothing). Nothing is traded here and
// no coin moves: the buyer goes to the shop. Every shop is listed, wherever it stands: putting up a shop is asking for
// customers. Until Season 3 only the ones in the city were.
//
// How shops are found: every tick one player has the loaded chunks around them looked through for Table
// Cloths, so each player comes round once in 10 seconds and no chunk is ever loaded for it. A chunk looked through in
// the last 10 seconds is skipped, which keeps players standing together and /market typed over and over cheap. What
// is found is kept by chunk in the server's KubeJS persistent data, one short text per chunk (a single text for the
// whole list would pass NBT's 65,535 bytes at a few hundred shops), so a shop nobody stands near stays listed as it
// was last seen. A chunk that is looked through again replaces its own entries, which is how a removed or emptied shop
// leaves the list. A ship's blocks are in no chunk around a player, so cmpwar's ShipShops hands out the cloths on loaded ships,
// every 10 seconds: a ship's shops are kept under the ship's id with the spot where it was last seen. They leave the list when
// the ship isn't found while that spot is loaded, or when nobody has seen it for CMP_BOARD_SHIP_DAYS.
// Rhino: a const inside a block (try, if, a loop) fails with "redeclaration of var" or keeps its first value, so
// everything below a function's top level is let.
const CMP_BOARD_KEY = 'cmp_market_board'
const CMP_BOARD_SCAN_TICKS = 200
const CMP_BOARD_RADIUS = 4      // chunks around a player, each way
const CMP_BOARD_SEND = 400      // listings a screen gets at most, nearest first
const CMP_BOARD_JSON = 200000   // characters of JSON a screen gets at most (the payload holds 262,144)
const CMP_BOARD_CHAT = 8        // lines of the chat list
const CMP_BOARD_ITEMS = 6       // items of one shop that are sent
const CMP_BOARD_SHIP_DAYS = 3   // a ship's shops stay listed this long after the ship was last loaded

let $CmpBoardCloth = null
let $CmpBoardShips = null // ShipShops.cloths(level), .worldPos(blockEntity) and .shipId(blockEntity); null without it
let $CmpBoardNet = null
try { $CmpBoardCloth = Java.loadClass('com.simibubi.create.content.logistics.tableCloth.TableClothBlockEntity') } catch (e) { $CmpBoardCloth = null }
try { $CmpBoardShips = Java.loadClass('dev.cmp.cmpwar.compat.ShipShops') } catch (e) { $CmpBoardShips = null }
try { $CmpBoardNet = Java.loadClass('dev.cmp.shop.MarketNet') } catch (e) { $CmpBoardNet = null }
const $CmpBoardText = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')

// "cx,cz" or "ship:<id>" -> { "x,y,z": listing }. Read from the persistent data on first use; a chunk's text is written when it changes.
let cmpBoard = null
// "cx,cz" -> the tick the chunk was last looked through.
let cmpBoardSeen = {}

function cmpBoardChunks(server) {
    if (cmpBoard != null) return cmpBoard
    cmpBoard = {}
    const prefix = CMP_BOARD_KEY + ':'
    const keys = server.persistentData.getAllKeys().toArray()
    for (let i = 0; i < keys.length; i++) {
        let key = String(keys[i])
        if (key.indexOf(prefix) != 0) continue
        try {
            let entries = JSON.parse(String(server.persistentData.getString(key)))
            cmpBoard[key.substring(prefix.length)] = entries
        } catch (err) {
            console.error('[market] the saved shops of chunk ' + key + ' could not be read and are dropped: ' + err)
        }
    }
    return cmpBoard
}

// Every listing.
function cmpBoardList(server) {
    const chunks = cmpBoardChunks(server)
    const out = []
    for (let ck in chunks) {
        let entries = chunks[ck]
        for (let key in entries) out.push(entries[key])
    }
    return out
}

// Writes down what a chunk or a ship holds now ({} for nothing). True when that changed.
function cmpBoardPut(server, place, found) {
    const chunks = cmpBoardChunks(server)
    const any = Object.keys(found).length > 0
    const before = chunks[place] == null ? '' : JSON.stringify(chunks[place])
    const now = any ? JSON.stringify(found) : ''
    if (before == now) return false
    if (any) {
        chunks[place] = found
        server.persistentData.putString(CMP_BOARD_KEY + ':' + place, now)
    } else {
        delete chunks[place]
        server.persistentData.remove(CMP_BOARD_KEY + ':' + place)
    }
    return true
}

function cmpBoardItemId(stack) {
    return String(stack.getItem().builtInRegistryHolder().key().location())
}

// A gun, its rounds and its sights are one item each, and what each is called stands in files that only players load: the server says
// "item.tacz.modern_kinetic_gun". The ones of the wrecks are called what players read (client_scripts/wreck_parts.js), Create Armorer's
// rounds what its pack says, the rest goes by its id, "Shotgun Pump Bearing".
const CMP_BOARD_GUNS = {
    m1911: 'Old Pistol', db_short: 'Old Shotgun', kar98: 'Old Rifle', '45acp': 'Pistol Rounds', '12g': 'Shotgun Rounds', '792x57': 'Rifle Rounds',
    slap: 'SLAP Ammo', rbapb: 'Rimmed Blunt AP Ammo', gernade: 'Pneumatic Grenade', '40mmhe': '40mm HE',
}
function cmpBoardName(stack) {
    const name = String(stack.getHoverName().getString())
    const data = name.indexOf('item.tacz.') == 0 ? stack.get(CmpGunsDataComponents.CUSTOM_DATA) : null // guns.js
    if (data == null) return name
    const id = ['GunId', 'AmmoId', 'AttachmentId'].map(key => String(data.copyTag().getString(key))).join('').replace(/^.*:/, '')
    return CMP_BOARD_GUNS[id] || id.split('_').map(word => word.charAt(0).toUpperCase() + word.substring(1)).join(' ') || name
}

// A listing for a Table Cloth that is a shop with a price, or null.
function cmpBoardEntry(server, be) {
    if (!be.isShop()) return null
    const pos = be.getBlockPos()
    const price = be.getPaymentItem()
    const amount = be.getPaymentAmount()
    if (price == null || price.isEmpty() || amount <= 0) return null
    const stacks = be.requestData.encodedRequest().stacks()
    const items = []
    for (let i = 0; i < stacks.size() && items.length < CMP_BOARD_ITEMS; i++) {
        let big = stacks.get(i) // let: Rhino keeps the first value of a const declared in a loop
        if (big.stack.isEmpty() || big.count <= 0) continue
        items.push({ id: cmpBoardItemId(big.stack), count: big.count, name: cmpBoardName(big.stack) })
    }
    if (items.length == 0) return null
    // A shop that hands out coins and takes something else buys. The word is in the seller's name, so /market buying finds every one.
    const buys = items.every(item => item.id.indexOf('numismatics:') == 0) && String(cmpBoardItemId(price)).indexOf('numismatics:') != 0
    const seller = (be.owner == null ? '?' : cmpPlayerName(server, be.owner) + cmpJobTag(server, be.owner)) + (buys ? ', buying' : '') // jobs.js
    return {
        x: pos.getX(), y: pos.getY(), z: pos.getZ(), seller: seller, items: items,
        price: { id: cmpBoardItemId(price), count: amount, name: cmpBoardName(price) },
    }
}

// Looks through the loaded chunks around a player and writes down what changed. A chunk looked through in the last
// 10 seconds is skipped unless `force` is set (/market does: the player asking stands there now). True when the list
// changed.
function cmpBoardScan(server, player, force) {
    if ($CmpBoardCloth == null) return false
    // KubeJS gives players and levels getters of its own that hide the game's methods of the same name: player.level()
    // and level.dimension() throw "is not a function". So: the level as a property, the overworld by comparing with the
    // server's, and the place from getBlockX and getBlockZ.
    const level = player.level
    if (level != server.overworld()) return false
    const tick = server.getTickCount()
    const pcx = player.getBlockX() >> 4
    const pcz = player.getBlockZ() >> 4
    let changed = false
    for (let cx = pcx - CMP_BOARD_RADIUS; cx <= pcx + CMP_BOARD_RADIUS; cx++) {
        for (let cz = pcz - CMP_BOARD_RADIUS; cz <= pcz + CMP_BOARD_RADIUS; cz++) {
            let ck = cx + ',' + cz
            if (!force && cmpBoardSeen[ck] != null && tick - cmpBoardSeen[ck] < CMP_BOARD_SCAN_TICKS && tick >= cmpBoardSeen[ck]) continue
            let chunk = level.getChunkSource().getChunkNow(cx, cz)
            if (chunk == null) continue
            cmpBoardSeen[ck] = tick
            let found = {}
            let iterator = chunk.getBlockEntities().values().iterator()
            while (iterator.hasNext()) {
                let be = iterator.next()
                if (!(be instanceof $CmpBoardCloth)) continue
                let entry = null
                try {
                    entry = cmpBoardEntry(server, be)
                } catch (err) {
                    console.error('[market] a Table Cloth at ' + be.getBlockPos().toShortString() + ' could not be read: ' + err)
                }
                if (entry != null) found[entry.x + ',' + entry.y + ',' + entry.z] = entry
            }
            if (cmpBoardPut(server, ck, found)) changed = true
        }
    }
    return changed
}

// The shops on the ships that are loaded now.
let cmpBoardShipTold = false
function cmpBoardShips(server) {
    if ($CmpBoardShips == null) return
    try {
        let now = Date.now()
        let seen = {}
        let cloths = $CmpBoardShips.cloths(server.overworld())
        for (let i = 0; i < cloths.size(); i++) {
            let be = cloths.get(i)
            let place = 'ship:' + $CmpBoardShips.shipId(be)
            if (seen[place] == null) seen[place] = {}
            let entry = cmpBoardEntry(server, be)
            if (entry == null) continue
            let spot = $CmpBoardShips.worldPos(be)
            // On a ship a block's own place is far away, in the ship's own yard. It only tells two cloths apart.
            let key = entry.x + ',' + entry.y + ',' + entry.z
            entry.x = Math.floor(spot.x())
            entry.y = Math.floor(spot.y())
            entry.z = Math.floor(spot.z())
            entry.seller += ', ship'
            entry.seen = now
            seen[place][key] = entry
        }
        let chunks = cmpBoardChunks(server)
        Object.keys(chunks).forEach(place => {
            if (place.indexOf('ship:') != 0 || seen[place] != null) return
            let last = chunks[place][Object.keys(chunks[place])[0]]
            let loaded = server.overworld().getChunkSource().getChunkNow(last.x >> 4, last.z >> 4) != null
            if (loaded || now - last.seen > CMP_BOARD_SHIP_DAYS * 24 * 60 * 60 * 1000) cmpBoardPut(server, place, {})
        })
        Object.keys(seen).forEach(place => cmpBoardPut(server, place, seen[place]))
        cmpBoardShipTold = false
    } catch (err) {
        if (!cmpBoardShipTold) console.error('[market] the shops on ships could not be read: ' + err)
        cmpBoardShipTold = true
    }
}

// One player a tick: the player whose place in the list is the tick's place in the 10 seconds.
ServerEvents.tick(event => {
    const server = event.server
    if ($CmpBoardCloth == null) return
    const players = server.getPlayerList().getPlayers()
    const turn = server.getTickCount() % CMP_BOARD_SCAN_TICKS
    if (turn == 0) cmpBoardShips(server)
    if (turn >= players.size()) return
    try {
        cmpBoardScan(server, players.get(turn), false)
    } catch (err) {
        console.error('[market] scan failed: ' + err)
    }
})

function cmpBoardWords(entry) {
    let text = entry.seller + ' ' + entry.price.name + ' ' + entry.price.id
    for (let i = 0; i < entry.items.length; i++) text += ' ' + entry.items[i].name + ' ' + entry.items[i].id
    return text.toLowerCase()
}

// Every listing that holds all the words, nearest to (x, z) first.
function cmpBoardMatching(server, query, x, z) {
    const words = String(query).trim().toLowerCase().split(/\s+/)
    const list = cmpBoardList(server)
    const out = []
    for (let n = 0; n < list.length; n++) {
        let entry = list[n]
        let text = cmpBoardWords(entry)
        let all = true
        for (let i = 0; i < words.length; i++) if (words[i].length > 0 && text.indexOf(words[i]) < 0) all = false
        if (all) out.push(entry)
    }
    out.sort((a, b) => ((a.x - x) * (a.x - x) + (a.z - z) * (a.z - z)) - ((b.x - x) * (b.x - x) + (b.z - z) * (b.z - z)))
    return out
}

function cmpBoardLine(entry) {
    const first = entry.items[0]
    return first.count + ' ' + first.name + (entry.items.length > 1 ? ' +' + (entry.items.length - 1) + ' more' : '') + ' for '
        + entry.price.count + ' ' + entry.price.name + ' - ' + entry.seller
        + ' (' + entry.x + ' ' + entry.y + ' ' + entry.z + ')'
}

function cmpBoardOpen(source, query) {
    const player = source.player
    if (!player) {
        source.sendFailure(Text.of('Only players can use /market.'))
        return 0
    }
    const server = source.getServer()
    if ($CmpBoardCloth == null) {
        player.tell(Text.red('The market needs Create, and this server has none.'))
        return 0
    }
    cmpBoardScan(server, player, true)
    cmpBoardShips(server)
    const px = player.getBlockX()
    const pz = player.getBlockZ()
    // The screen gets every shop and searches by itself; chat gets what the words match.
    const all = cmpBoardMatching(server, '', px, pz)
    if ($CmpBoardNet != null) {
        // The nearest shops that fit the payload: a quarter fewer until the text is short enough.
        let listings = all.slice(0, CMP_BOARD_SEND)
        let json = JSON.stringify({ query: String(query), x: px, z: pz, listings: listings })
        while (json.length > CMP_BOARD_JSON && listings.length > 1) {
            listings = listings.slice(0, Math.floor(listings.length * 3 / 4))
            json = JSON.stringify({ query: String(query), x: px, z: pz, listings: listings })
        }
        if ($CmpBoardNet.send(player, json)) return 1
    }
    const found = String(query).trim().length == 0 ? all : cmpBoardMatching(server, query, px, pz)
    if (found.length == 0) {
        player.tell(Text.yellow(all.length == 0 ? 'No shops yet. A Table Cloth shop shows up here, at home or on a ship.' : 'No shop sells that.'))
        return 1
    }
    player.tell(Text.gold('Market: ' + found.length + (found.length == 1 ? ' shop' : ' shops') + ', nearest first'))
    for (let i = 0; i < found.length && i < CMP_BOARD_CHAT; i++) player.tell(Text.white(cmpBoardLine(found[i])))
    if (found.length > CMP_BOARD_CHAT) player.tell(Text.gray((found.length - CMP_BOARD_CHAT) + ' more. Narrow it: /market <item or seller>'))
    return 1
}

ServerEvents.commandRegistry(event => {
    const Commands = event.commands
    event.register(Commands.literal('market')
        .executes(ctx => cmpBoardOpen(ctx.source, ''))
        .then(Commands.argument('search', $CmpBoardText.greedyString())
            .executes(ctx => cmpBoardOpen(ctx.source, $CmpBoardText.getString(ctx, 'search')))))
})
