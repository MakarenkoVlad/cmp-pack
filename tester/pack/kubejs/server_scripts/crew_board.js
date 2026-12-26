// Crews. Everything about them goes through /crews: a window (cmpshop's CrewsNet), or lines with buttons in chat for a game without
// it. Underneath a crew is a party of FTB Teams, which cmpwar's homes, the day's sales and the quests go by. Of 26 Season 2 newcomers
// without a crew none was left after a week, so crews have to be easy to find. But nobody gets into one unless its owner or an officer
// lets them (Vlad, 2026-12-24: "let anyone join is wrong ... people can be griefed this way").
//
//   /crews                                  the window
//   /crews new <name>                       starts a crew
//   /crews ask <crew>                       asks to join. Who is let in is in at once, online or not
//   /crews join, decline <crew>             the answer to an invite. The crew by its id, or by its name for who types it
//   /crews leave
//   /crews let, refuse <player>             the answer to an ask            (this and the next two: officers and the owner)
//   /crews invite, kick <player>
//   /crews name, colour, text <...>         its name, its colour, and who it needs
//   /crews officer, member, owner <player>  hands out ranks, or the crew    (the owner)
//   /crews chat                             what you type goes to the crew only, or to everybody again
//
// Every command checks the rights itself, whatever a window shows. It answers with one line in chat and sends the window's data with
// that line in it, because an open window hides the chat. Only /crews alone and a click on the board open the window.
//
// A home of one's own: when somebody joins, cmpwar drops their Protection Block if its square doesn't touch the crew's home
// (Homes.settle). So nobody with a home gets into a crew by an officer's click. Being let in is an invite for them, and they read what
// becomes of the home before they join.
//
// Open asks and invites are in the server's persistent data, so an officer who was offline sees them at the next login. FTB Teams' own
// window can still invite, behind a key that nobody has bound. The buttons of such an invite say to ask with /crews.
//
// The board in the Station's hall is a Display Board of Create with big letters in front of it: text displays, because the flaps' own
// letters are eight pixels high from the red square. worldgen/s3/station.py puts a marker with the tag cmp_crew_board into the board's
// top left block, and the letters with the tags cmp_crews_... Without them nothing is written. The flaps behind the letters are blank,
// and those of a crew turn once when it changes.
//
// Rhino: a const inside a block fails with "redeclaration of var" or keeps its first value, so everything below a function's top
// level is let. Ids are text here, and become a UUID only where Java wants one.
const CMP_CREWS_DATA = 'cmp_crews'
const CMP_CREWS_SEEN = 'cmp_crews_seen' // player id -> when they were last online
const CMP_CREWS_NAME = 24               // characters of a crew's name
const CMP_CREWS_WORDS = 40              // characters of who it needs: what a row of the window shows (TEXT_MAX in cmpshop)
const CMP_CREWS_DAYS = 7                // how long an ask or an invite stays open
const CMP_CREWS_ASKS = 5                // open asks of one player
const CMP_CREWS_INVITES = 30            // open invites of one crew
const CMP_CREWS_ASK_WAIT = 10 * 1000    // between two asks of a player
const CMP_CREWS_INVITE_WAIT = 60 * 1000 // milliseconds before a crew can invite the same player again
const CMP_CREWS_KEPT = 400              // asks and invites in all, at up to 150 characters: the game loses a text over 65,535 bytes
const CMP_CREWS_SEND = 200              // crews the window gets
const CMP_CREWS_JSON = 200000           // and characters. The payload holds 262,144
const CMP_CREWS_LINES = 8               // crews in chat without the window
const CMP_CREWS_TICKS = 600             // how often all of this is looked through
const CMP_CREWS_TAG = 'cmp_crew_board'
const CMP_CREWS_LETTERS = 'cmp_crews_'  // and what it says: ON_BOARD in worldgen/s3/station.py
const CMP_CREWS_ROWS = 3                // crews on the board at a time, three lines of flaps each
const CMP_CREWS_TURN = 300              // ticks until the next ones
const CMP_CREWS_GOLD = '#ffb733', CMP_CREWS_CREAM = '#f4efe2', CMP_CREWS_DIM = '#b9b4a6', CMP_CREWS_GREEN = '#7ed957'
// What /crews colour takes. The first name is the key.
const CMP_CREWS_COLOURS = {
    red: ['Red', 0xCC3333], orange: ['Orange', 0xE67E22], yellow: ['Yellow', 0xF2C94C], green: ['Green', 0x3FA34D], teal: ['Teal', 0x2AA198],
    blue: ['Blue', 0x3399FF], purple: ['Purple', 0x8E44CC], pink: ['Pink', 0xE86FB0], brown: ['Brown', 0x8B5A2B], white: ['White', 0xF2F2F2],
    grey: ['Grey', 0x8C8C8C],
}
// The bright ones of the game's 16 text colours, which can be read in the chat: code, name in KubeJS, red, green, blue.
const CMP_CREWS_CODES = [['c', 'red', 255, 85, 85], ['6', 'gold', 255, 170, 0], ['e', 'yellow', 255, 255, 85], ['a', 'green', 85, 255, 85],
    ['b', 'aqua', 85, 255, 255], ['9', 'blue', 85, 85, 255], ['d', 'lightPurple', 255, 85, 255], ['f', 'white', 255, 255, 255]]
// Characters that show nothing, and those that turn the text around them round.
const CMP_CREWS_HIDDEN = /[\u00a7\u00ad\u115f\u1160\u200b-\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0]/g

const $CmpCrewsApi = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI')
const $CmpCrewsProps = Java.loadClass('dev.ftb.mods.ftbteams.api.property.TeamProperties')
const $CmpCrewsRgb = Java.loadClass('dev.ftb.mods.ftblibrary.icon.Color4I')
const $CmpCrewsProfile = Java.loadClass('com.mojang.authlib.GameProfile')
const $CmpCrewsWord = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')
const $CmpCrewsId = Java.loadClass('java.util.UUID')
const $CmpCrewsOne = Java.loadClass('java.util.Collections')
const $CmpCrewsArray = Java.loadClass('java.util.ArrayList')
const $CmpCrewsCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')
const $CmpCrewsChunk = Java.loadClass('net.minecraft.world.level.ChunkPos')
const $CmpCrewsTypes = Java.loadClass('net.minecraft.world.entity.EntityType')
const $CmpCrewsFlaps = Java.loadClass('com.simibubi.create.content.trains.display.FlapDisplayBlockEntity')
const $CmpCrewsBus = Java.loadClass('net.neoforged.neoforge.common.NeoForge')
const $CmpCrewsPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
const $CmpCrewsRightClick = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock')
const $CmpCrewsResult = Java.loadClass('net.minecraft.world.InteractionResult')
const $CmpCrewsFake = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayer')
const $CmpCrewsWar = Java.loadClass('dev.cmp.cmpwar.CmpWarData')
const $CmpCrewsClaims = Java.loadClass('dev.cmp.cmpwar.ClaimService')
const $CmpCrewsCompat = Java.loadClass('dev.cmp.cmpwar.FtbTeamsCompat')
const $CmpCrewsHomes = Java.loadClass('dev.cmp.cmpwar.Homes')
const $CmpCrewsFight = Java.loadClass('dev.cmp.cmpwar.War')
const $CmpCrewsTier = Java.loadClass('dev.cmp.cmpwar.Tier')
const $CmpCrewsRules = Java.loadClass('dev.cmp.cmpwar.CmpWarConfig')
let $CmpCrewsNet = null
try { $CmpCrewsNet = Java.loadClass('dev.cmp.shop.CrewsNet') } catch (e) { $CmpCrewsNet = null }

let cmpCrewsAsked = {}     // player id -> when they last asked a crew, and 'invite <crew or inviter> <player id>' -> when they last invited them
let cmpCrewsShown = null   // board -> the crew id on each of its lines, for a click. null until the first pass after a start or a reload
let cmpCrewsSaid = []      // what stood in each row of the board at the last pass

// FTB Teams' own way to let everybody in: not in its window any more, and refused by its command.
$CmpCrewsProps.FREE_TO_JOIN.hidden().notPlayerEditable()
// -1 in this one makes FTB Teams throw halfway through every join, leave and kick.
$CmpCrewsProps.MAX_MSG_HISTORY_SIZE.hidden().notPlayerEditable()

// FTB Teams' own commands would go round what /crews asks and says: who may kick an officer, and what a joiner gives up. Allies stay,
// they share computers (CcGuard in cmpfixes) and /crews has nothing for them.
ServerEvents.command('ftbteams', event => {
    const source = event.parseResults.context.source
    if (source.hasPermission(2) || !/^\/?ftbteams\s+party\b(?!\s+allies\b)/.test(String(event.input))) return
    source.sendFailure(Text.of('Crews are run with /crews. To get into one, ask there.'))
    event.cancel()
})

// ---- text ----------------------------------------------------------------------------------------------------------

// A player's own words on one line, without formatting codes, control characters and hidden ones.
function cmpCrewsText(text) {
    return String(text).replace(/\u00a7./g, '').replace(CMP_CREWS_HIDDEN, '').replace(/[\u0000-\u001f\u007f-\u009f\s]+/g, ' ').trim()
}

// The characters of a text. An emoji is two of them for the game, and one here. (Not by charCodeAt: Rhino's is no number, and every comparison
// with it is false.)
function cmpCrewsCells(text) {
    return text.match(/[\ud800-\udbff][\udc00-\udfff]|[^]/g) || []
}

function cmpCrewsShort(text, most) {
    const cells = cmpCrewsCells(text)
    return cells.length > most ? cells.slice(0, most - 3).join('') + '...' : text
}

// How long ago, in the words of the window: "5 min ago".
function cmpCrewsAgo(when) {
    const min = Math.floor((Date.now() - when) / 60000)
    if (min < 1) return 'just now'
    if (min < 60) return min + ' min ago'
    if (min < 48 * 60) return Math.floor(min / 60) + ' h ago'
    return Math.floor(min / 60 / 24) + ' days ago'
}

// The game's text colour that comes nearest to a crew's, compared at full brightness, so a dark colour finds its own bright one.
function cmpCrewsCode(rgb) {
    const parts = [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255], top = Math.max(parts[0], parts[1], parts[2])
    if (top == 0) return CMP_CREWS_CODES[CMP_CREWS_CODES.length - 1]
    const far = code => parts.reduce((sum, part, i) => sum + Math.pow(part * 255 / top - code[i + 2], 2), 0)
    return CMP_CREWS_CODES.reduce((best, code) => (far(code) < far(best) ? code : best))
}

// A line of chat with its buttons, each one [label, colour, command, tooltip]. The tooltip is the command unless there is another one:
// the buttons go by a crew's id, which tells a player nothing. A command that ends with a space is put into the chat field for the
// player to finish. Text.literal, so that no name is ever read as anything but text.
function cmpCrewsLine(text, colour, buttons) {
    const line = Text.literal(text)[colour]()
    ;(buttons || []).forEach(button => {
        let part = Text.literal('[' + button[0] + ']')[button[1]]().hover(Text.literal(button[3] || button[2]))
        line.append(Text.literal(' ')).append(/ $/.test(button[2]) ? part.clickSuggestCommand(button[2]) : part.clickRunCommand(button[2]))
    })
    return line
}

// A line that leads to the window.
function cmpCrewsShowLine(text) {
    return cmpCrewsLine(text, 'gold', [['Show', 'green', '/crews']])
}

// ---- crews and players ---------------------------------------------------------------------------------------------

function cmpCrewsManager() {
    const api = $CmpCrewsApi.api()
    return api.isManagerLoaded() ? api.getManager() : null
}

function cmpCrewsFound(found) {
    return found.isPresent() && found.get().isPartyTeam() ? found.get() : null
}

// A crew somebody is in. One made in the last minutes before the server was cut off comes back with nobody in it: its name is free again.
function cmpCrewsLives(team) {
    return team.isPartyTeam() && !team.getMembers().isEmpty()
}

// The crew with this id, or null.
function cmpCrewsById(id) {
    const manager = cmpCrewsManager()
    if (manager == null || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return null
    return cmpCrewsFound(manager.getTeamByID($CmpCrewsId.fromString(id)))
}

function cmpCrewsByName(name) {
    const teams = cmpCrewsManager().getTeams().iterator()
    while (teams.hasNext()) {
        let team = teams.next()
        if (cmpCrewsLives(team) && cmpCrewsName(team).toLowerCase() == name.toLowerCase()) return team
    }
    return null
}

// The crew the player with this id is in, or null.
function cmpCrewsWith(id) {
    const manager = cmpCrewsManager()
    return manager == null ? null : cmpCrewsFound(manager.getTeamForPlayerID($CmpCrewsId.fromString(id)))
}

function cmpCrewsIdOf(player) {
    return String(player.getGameProfile().getId())
}

function cmpCrewsOf(player) {
    return cmpCrewsWith(cmpCrewsIdOf(player))
}

// The player with this id while they are online, else null.
function cmpCrewsOnline(server, id) {
    return server.getPlayerList().getPlayer($CmpCrewsId.fromString(id))
}

// A player's name by id. FTB Teams knows everybody who ever logged in; the server's own cache of names forgets.
function cmpCrewsPlayer(server, id) {
    const online = cmpCrewsOnline(server, id)
    if (online != null) return String(online.getGameProfile().getName())
    const known = cmpCrewsManager().getKnownPlayerTeams().get($CmpCrewsId.fromString(id))
    return known == null ? cmpPlayerName(server, $CmpCrewsId.fromString(id)) : String(known.getPlayerName())
}

// The id among these whose player has this name, or null.
function cmpCrewsPick(server, ids, name) {
    const found = ids.filter(id => cmpCrewsPlayer(server, id).toLowerCase() == name.toLowerCase())
    return found.length == 0 ? null : found[0]
}

// The id of somebody who has played here, by name, or null. Not through the server's cache of names, which would ask Mojang and wait.
function cmpCrewsKnown(server, name) {
    const online = server.getPlayerList().getPlayerByName(name)
    if (online != null) return cmpCrewsIdOf(online)
    const all = cmpCrewsManager().getKnownPlayerTeams().values().iterator()
    while (all.hasNext()) {
        let one = all.next()
        if (String(one.getPlayerName()).toLowerCase() == name.toLowerCase()) return String(one.getId())
    }
    return null
}

function cmpCrewsRank(team, id) {
    const rank = team.getRankForPlayer($CmpCrewsId.fromString(id))
    return rank.isOwner() ? 'owner' : rank.isOfficerOrBetter() ? 'officer' : rank.isMemberOrBetter() ? 'member' : 'none'
}

function cmpCrewsMembers(team) {
    return team.getMembers().toArray().map(id => String(id))
}

// The name and the words are cleaned when they are read, not only when they are typed here: FTB Teams' own window sets them too.
function cmpCrewsName(team) {
    return cmpCrewsShort(cmpCrewsText(team.getProperty($CmpCrewsProps.DISPLAY_NAME)), CMP_CREWS_NAME) || '?'
}

// Every crew as the window, the chat and the board show it. First those that say who they need and have somebody online, then by
// people online, by size and by name.
function cmpCrewsList(server) {
    const manager = cmpCrewsManager(), out = []
    if (manager == null) return out
    const teams = manager.getTeams().iterator()
    while (teams.hasNext()) {
        let team = teams.next()
        if (!cmpCrewsLives(team)) continue
        let members = cmpCrewsMembers(team), jobs = {}
        members.forEach(id => {
            let job = cmpJobOf(server, id)
            if (job != null) jobs[job] = (jobs[job] || 0) + 1
        })
        out.push({
            id: String(team.getId()), name: cmpCrewsName(team), colour: team.getProperty($CmpCrewsProps.COLOR).rgb() & 0xFFFFFF,
            text: cmpCrewsShort(cmpCrewsText(team.getProperty($CmpCrewsProps.DESCRIPTION)), CMP_CREWS_WORDS),
            online: members.filter(id => cmpCrewsOnline(server, id) != null).length, size: members.length,
            jobs: Object.keys(CMP_JOBS).filter(key => jobs[key]).map(key => jobs[key] + ' ' + CMP_JOBS[key].name).join(', '),
        })
    }
    const wants = crew => (crew.text.length > 0 && crew.online > 0 ? 1 : 0)
    return out.sort((a, b) => wants(b) - wants(a) || b.online - a.online || b.size - a.size || (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1))
}

// ---- open asks and invites -----------------------------------------------------------------------------------------

// Oldest first, each one {k, c, p, t}: what it is, the crew, the player, and when. k is ask, or invite, or news for somebody who was
// offline: in (they were let in), out (kicked), owner (the crew is theirs now). An invite has let when it was the answer to an ask, and
// told once the player has read what becomes of their home. Asks and invites end after CMP_CREWS_DAYS, when the crew is gone and when
// the player got into a crew, whichever way: they are taken out here. News waits for the player's next login.
function cmpCrewsKept(server) {
    const root = server.persistentData
    if (cmpCrewsManager() == null || !root.contains(CMP_CREWS_DATA)) return []
    let all = []
    try {
        all = JSON.parse(String(root.getString(CMP_CREWS_DATA)))
    } catch (err) {
        console.error('[crews] the open asks and invites could not be read and are dropped: ' + err)
        root.remove(CMP_CREWS_DATA)
    }
    const since = Date.now() - CMP_CREWS_DAYS * 24 * 60 * 60 * 1000
    const kept = all.filter(e => {
        let team = cmpCrewsWith(e.p)
        if (e.k == 'ask' || e.k == 'invite') return e.t >= since && team == null && cmpCrewsById(e.c) != null
        return e.k == 'out' ? team == null : team != null && String(team.getId()) == e.c
    })
    if (kept.length != all.length) cmpCrewsKeep(server, kept)
    return kept
}

function cmpCrewsKeep(server, kept) {
    if (kept.length == 0) server.persistentData.remove(CMP_CREWS_DATA)
    else server.persistentData.putString(CMP_CREWS_DATA, JSON.stringify(kept.slice(-CMP_CREWS_KEPT)))
}

// ---- homes ---------------------------------------------------------------------------------------------------------

// The land Protection Blocks of everybody with a home of their own, by player id: their own, or those of a crew that is gone and whose
// land they hold. That is what cmpwar's Homes.onPartyJoined takes for a joiner's. The blocks of a crew stand under the crew's id.
function cmpCrewsBlockOf(block) {
    return String($CmpCrewsCompat.exists(block.team()) == false ? block.holder() : block.team())
}

function cmpCrewsHomes(server) {
    const out = {}, blocks = $CmpCrewsWar.get(server).blocks().iterator()
    while (blocks.hasNext()) {
        let block = blocks.next()
        if (!block.land() || block.captured()) continue
        let id = cmpCrewsBlockOf(block)
        out[id] = (out[id] || []).concat([block])
    }
    return out
}

// Has this player a ship with their own lock? Its block follows them into a crew and stays the crew's when they go (cmpwar's followTeam).
function cmpCrewsShips(server, id) {
    return $CmpCrewsWar.get(server).shipCores().toArray().some(block => cmpCrewsBlockOf(block) == id)
}

function cmpCrewsPlace(home) {
    return home == null ? '' : 'x ' + home[0].pos().getX() + ' z ' + home[0].pos().getZ()
}

// What becomes of a player's own home when they join this crew, as {fate, text}, or null without a home. As cmpwar's Homes.settle does
// it a tick later: a square that touches none of the crew's drops its Protection Block, unless the crew has no home yet. Every other
// one becomes the crew's, and nothing gives it back when the player goes, so the text says that too.
function cmpCrewsFate(server, homes, id, team) {
    const mine = homes[id]
    if (mine == null) return null
    const crew = String(team.getId()), keys = mine.map(block => String(block.key())), theirs = []
    const blocks = $CmpCrewsWar.get(server).blocks().iterator()
    while (blocks.hasNext()) {
        let block = blocks.next()
        if (!block.land() || keys.indexOf(String(block.key())) >= 0) continue
        if (String($CmpCrewsClaims.currentTeam(server, block.team(), block.holder())) == crew) theirs.push(block)
    }
    const side = 2 * $CmpCrewsTier.radius($CmpCrewsTier.firstClaimingTier()) + 1
    const touch = (a, b) => {
        const squares = new $CmpCrewsArray()
        ;[a, b].forEach(block => squares.add(new $CmpCrewsChunk(block.pos().getX() >> 4, block.pos().getZ() >> 4)))
        return String(a.dim()) == String(b.dim()) && $CmpCrewsHomes.inOnePiece(squares, side)
    }
    const place = cmpCrewsPlace(mine), must = theirs.length > 0 && $CmpCrewsRules.HOMES_MUST_TOUCH.get()
    const drops = must ? mine.filter(block => !theirs.some(other => touch(other, block))).length : 0
    if (drops == 0) {
        return { fate: 'stays', text: 'If you join, your home at ' + place + " stays where it is, but it is the crew's, also when you leave again." }
    }
    const what = mine.length == 1 ? 'Your home at ' + place + " doesn't touch theirs. If you join, its Protection Block drops as an item"
        : drops + ' of the ' + mine.length + ' squares of your home at ' + place + " don't touch theirs. If you join, their Protection Blocks drop as items"
    // a declared war keeps the block where it is until it is over
    return { fate: 'drops', text: what + ' and that land is free' + (mine.some(block => $CmpCrewsFight.stuck(block.pos())) ? ', once the war on it is over.' : '.') }
}

// ---- the window ----------------------------------------------------------------------------------------------------

// What the windows and lists of several players have in common, so it is made once.
function cmpCrewsView(server) {
    return { list: cmpCrewsList(server), kept: cmpCrewsKept(server), homes: cmpCrewsHomes(server) }
}

function cmpCrewsSeen(server) {
    const root = server.persistentData
    if (!root.contains(CMP_CREWS_SEEN)) root.put(CMP_CREWS_SEEN, new $CmpCrewsCompound())
    return root.getCompound(CMP_CREWS_SEEN)
}

// The player's own crew for the window. Asks, invites and who else could be invited are for those who can answer them.
function cmpCrewsMine(server, team, leads, view) {
    const id = String(team.getId()), row = view.list.filter(crew => crew.id == id)[0]
    const seen = cmpCrewsSeen(server), ranks = ['owner', 'officer', 'member']
    const person = player => {
        let job = cmpJobOf(server, player)
        return { name: cmpCrewsPlayer(server, player), job: job == null ? '' : CMP_JOBS[job].name, online: cmpCrewsOnline(server, player) != null }
    }
    const members = cmpCrewsMembers(team).map(player => {
        let one = person(player), last = Number(seen.getLong(player))
        one.rank = cmpCrewsRank(team, player)
        one.seen = one.online || !(last > 0) ? '' : cmpCrewsAgo(last)
        return one
    })
    members.sort((a, b) => ranks.indexOf(a.rank) - ranks.indexOf(b.rank) || (b.online ? 1 : 0) - (a.online ? 1 : 0)
        || (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1))
    const open = kind => view.kept.filter(e => leads && e.k == kind && e.c == id)
    const asks = open('ask').map(e => {
        let one = person(e.p)
        one.when = cmpCrewsAgo(e.t)
        one.home = view.homes[e.p] != null || cmpCrewsShips(server, e.p)
        return one
    })
    const invited = open('invite').map(e => cmpCrewsPlayer(server, e.p))
    return { id: id, name: row.name, colour: row.colour, text: row.text, members: members, asks: asks, invited: invited }
}

// The names of the players who are online and in no crew.
function cmpCrewsAlone(server) {
    return server.getPlayerList().getPlayers().toArray().filter(player => cmpCrewsOf(player) == null)
        .map(player => String(player.getGameProfile().getName())).sort()
}

// The window's data. open: whether it opens the window or only brings an open one up to date; pick: the crew to show first; result:
// what a command answered.
function cmpCrewsJson(player, view, open, pick, result) {
    const server = player.getServer(), me = cmpCrewsIdOf(player), team = cmpCrewsWith(me)
    const rank = team == null ? 'none' : cmpCrewsRank(team, me), leads = rank == 'owner' || rank == 'officer'
    const has = (kind, crew) => view.kept.some(e => e.k == kind && e.p == me && e.c == crew)
    const data = {
        open: open, tab: team != null && pick == '' ? 'mine' : 'all', pick: pick,
        you: { name: String(player.getGameProfile().getName()), crew: team == null ? '' : String(team.getId()), rank: rank,
            chat: cmpCrewsManager().isChatRedirected(player) == true, home: team == null ? cmpCrewsPlace(view.homes[me]) : '',
            ships: team == null && cmpCrewsShips(server, me) },
        crews: view.list.slice(0, CMP_CREWS_SEND).map(crew => ({
            id: crew.id, name: crew.name, colour: crew.colour, text: crew.text, online: crew.online, size: crew.size, jobs: crew.jobs,
            asked: has('ask', crew.id), invited: has('invite', crew.id),
        })),
        mine: team == null ? null : cmpCrewsMine(server, team, leads, view),
        free: leads ? cmpCrewsAlone(server) : [],
        colours: Object.keys(CMP_CREWS_COLOURS).map(key => ({ key: key, name: CMP_CREWS_COLOURS[key][0], rgb: CMP_CREWS_COLOURS[key][1] })),
        result: result,
    }
    let json = JSON.stringify(data)
    while (json.length > CMP_CREWS_JSON && data.crews.length > 1) {
        data.crews = data.crews.slice(0, Math.floor(data.crews.length * 3 / 4))
        json = JSON.stringify(data)
    }
    return json
}

// False when the player's game has no such window.
function cmpCrewsSend(player, view, open, pick, result) {
    if ($CmpCrewsNet == null) return false
    try {
        return $CmpCrewsNet.send(player, cmpCrewsJson(player, view, open, pick, result)) == true
    } catch (err) {
        console.error('[crews] could not send the window to ' + player.getGameProfile().getName() + ': ' + err)
        return false
    }
}

// Opens the window, with a crew picked after a click on the board. Without the window the same comes in chat.
function cmpCrewsShow(player, pick) {
    const view = cmpCrewsView(player.getServer())
    if (!cmpCrewsSend(player, view, true, pick, null)) cmpCrewsChat(player.getServer(), player, view, pick, line => player.tell(line))
    return 1
}

// ---- in chat -------------------------------------------------------------------------------------------------------

function cmpCrewsAskText(server, id) {
    return cmpCrewsPlayer(server, id) + cmpJobTag(server, id) + ' wants to join your crew.'
}

function cmpCrewsAskLine(server, id) {
    const name = cmpCrewsPlayer(server, id)
    return cmpCrewsLine(cmpCrewsAskText(server, id), 'gold', [['Let in', 'green', '/crews let ' + name], ['No', 'red', '/crews refuse ' + name]])
}

// An invite as {text, home, fate, buttons}: what the player reads before they click Join, with what becomes of their home.
function cmpCrewsInviteText(server, homes, e) {
    const team = cmpCrewsById(e.c), name = cmpCrewsName(team), home = cmpCrewsFate(server, homes, e.p, team) || { fate: '', text: '' }
    if (cmpCrewsShips(server, e.p)) {
        home.fate = (home.fate + ' ships').trim()
        home.text = (home.text + " Your ships become the crew's, also when you leave again.").trim()
    }
    return {
        text: (name + (e.let ? ' lets you in. ' : ' invites you to join. ') + home.text).trim(), home: home.text, fate: home.fate,
        buttons: [['Join', 'green', '/crews join ' + e.c, '/crews join ' + name], ['No', 'red', '/crews decline ' + e.c, '/crews decline ' + name]],
    }
}

// One crew, with what a player without a crew can do about it.
function cmpCrewsRow(crew, buttons) {
    return Text.literal(crew.name)[cmpCrewsCode(crew.colour)[1]]().append(cmpCrewsLine(' ' + crew.online + ' of ' + crew.size + ' online'
        + (crew.jobs.length > 0 ? ', ' + crew.jobs : '') + (crew.text.length > 0 ? ': ' + crew.text : ''), 'white', buttons))
}

function cmpCrewsChat(server, player, view, pick, tell) {
    const me = player == null ? '' : cmpCrewsIdOf(player), team = player == null ? null : cmpCrewsWith(me)
    const rows = pick == '' ? view.list : view.list.filter(crew => crew.id == pick)
    if (team != null && pick == '' && cmpCrewsRank(team, me) != 'member') {
        view.kept.filter(e => e.k == 'ask' && e.c == String(team.getId())).forEach(e => tell(cmpCrewsAskLine(server, e.p)))
    }
    if (pick == '') tell(cmpCrewsLine(rows.length == 0 ? 'There are no crews yet.' : 'Crews: ' + rows.length, 'gold'))
    rows.slice(0, CMP_CREWS_LINES).forEach(crew => {
        let open = view.kept.filter(e => e.p == me && e.c == crew.id)
        let buttons = player == null || team != null ? [] : open.length == 0 ? [['Ask', 'yellow', '/crews ask ' + crew.id, '/crews ask ' + crew.name]]
            : open[0].k == 'invite' ? cmpCrewsInviteText(server, view.homes, open[0]).buttons : []
        tell(cmpCrewsRow(crew, buttons).append(Text.literal(open.length > 0 && open[0].k == 'ask' ? ' (you asked)' : '').gray()))
    })
    if (rows.length > CMP_CREWS_LINES) tell(cmpCrewsLine((rows.length - CMP_CREWS_LINES) + ' more.', 'gray'))
    if (player != null && team == null && pick == '') tell(cmpCrewsLine('Or your own:', 'gold', [['Start a crew', 'green', '/crews new ']]))
}

// What a new player gets after the kit (s2_welcome.js): one line, when a crew says who it needs. Somebody who is invited already gets
// that line at the login instead. Who has their own first evening behind them hears that somebody new is here, and whoever can take them in
// has a button. (On an opening day nobody has, so forty people coming in at once are not forty lines for each of them.)
function cmpCrewsHello(player) {
    try {
        if (cmpCrewsOf(player) != null || cmpCrewsKept(player.getServer()).some(e => e.k == 'invite' && e.p == cmpCrewsIdOf(player))) return
        let me = cmpCrewsIdOf(player), name = String(player.getGameProfile().getName())
        player.getServer().getPlayerList().getPlayers().toArray().forEach(other => {
            let id = cmpCrewsIdOf(other), team = cmpCrewsWith(id)
            if (id == me || !(other.persistentData.getBoolean(CMP_NEXT_OVER) || other.persistentData.getBoolean(CMP_NEXT_OFF))) return
            other.tell(cmpCrewsLine(name + ' is new here.', 'gold', team == null || cmpCrewsRank(team, id) == 'member' ? [] : [['Invite', 'green', '/crews invite ' + name]]))
        })
        let n = cmpCrewsList(player.getServer()).filter(crew => crew.text.length > 0).length
        if (n > 0) player.tell(cmpCrewsShowLine(n == 1 ? 'A crew is looking for people.' : n + ' crews are looking for people.'))
    } catch (err) {
        console.error('[crews] hello: ' + err)
    }
}

// At every login: what happened while they were away, then who wants in, or who invites them. At most one line of each.
function cmpCrewsLogin(server, id) {
    const player = cmpCrewsOnline(server, id)
    if (player == null) return
    cmpCrewsNote(server, player)
    const team = cmpCrewsWith(id), kept = cmpCrewsKept(server), news = kept.filter(e => e.p == id && e.k != 'ask' && e.k != 'invite')
    if (news.length > 0) {
        let last = news[news.length - 1].k, text = last == 'owner' ? ' is your crew now.' : ' let you in.'
        player.tell(cmpCrewsShowLine(last == 'out' ? 'You are not in your old crew any more.' : cmpCrewsName(team) + text))
        cmpCrewsKeep(server, kept.filter(e => news.indexOf(e) < 0))
    }
    if (team != null) {
        let asks = cmpCrewsRank(team, id) == 'member' ? 0 : kept.filter(e => e.k == 'ask' && e.c == String(team.getId())).length
        if (asks > 0) player.tell(cmpCrewsShowLine(asks == 1 ? 'A player wants to join your crew.' : asks + ' players want to join your crew.'))
        return
    }
    const invites = kept.filter(e => e.k == 'invite' && e.p == id)
    if (invites.length > 1) player.tell(cmpCrewsShowLine(invites.length + ' crews invite you to join.'))
    if (invites.length != 1) return
    const invite = cmpCrewsInviteText(server, cmpCrewsHomes(server), invites[0])
    player.tell(cmpCrewsLine(invite.text, 'gold', invite.buttons))
    invites[0].told = invite.fate
    cmpCrewsKeep(server, kept.filter(e => news.indexOf(e) < 0))
}

// ---- the commands --------------------------------------------------------------------------------------------------

// Says no: the command ends here, with nothing done yet, and the player reads why. An invite's buttons can stand behind it.
function cmpCrewsNo(text, buttons) {
    throw { cmpCrewsNo: text, buttons: buttons || [] }
}

// Runs one command. act(now) gives back the answer. What it needs is in now, and what it leaves there reaches the others: heard, the
// lines other players got, crews, the crews that changed, and told, that the chat has the answer already.
function cmpCrewsDo(source, act) {
    const player = source.player
    if (!player) {
        source.sendFailure(Text.of('Only players can do that.'))
        return 0
    }
    const server = source.getServer(), now = { server: server, source: source, player: player, me: cmpCrewsIdOf(player), heard: {}, crews: [] }
    const result = { ok: true, text: '' }
    let buttons = []
    try {
        if (cmpCrewsManager() == null) cmpCrewsNo('The crews are not loaded yet. Try again in a moment.')
        result.text = act(now)
    } catch (err) {
        result.ok = false
        if (err != null && err.cmpCrewsNo) {
            result.text = err.cmpCrewsNo
            buttons = err.buttons
        } else {
            result.text = "That didn't work. Try again, or tell the staff."
            console.error('[crews] ' + player.getGameProfile().getName() + ' at /crews: ' + err)
        }
    }
    if (!now.told) player.tell(cmpCrewsLine(result.text, result.ok ? 'green' : 'red', buttons))
    try {
        cmpCrewsRefresh(now, result)
    } catch (err) {
        console.error('[crews] windows: ' + err)
    }
    if (now.crews.length > 0) cmpCrewsBoard(server)
    return result.ok ? 1 : 0
}

// Brings the windows up to date: of who typed, of who heard something, and of everybody in the crews that changed.
function cmpCrewsRefresh(now, result) {
    const view = cmpCrewsView(now.server)
    cmpCrewsSend(now.player, view, false, '', result)
    now.server.getPlayerList().getPlayers().toArray().forEach(player => {
        let id = cmpCrewsIdOf(player), team = cmpCrewsWith(id), heard = now.heard[id]
        if (id == now.me || (heard == null && (team == null || now.crews.indexOf(String(team.getId())) < 0))) return
        cmpCrewsSend(player, view, false, '', heard == null ? null : { ok: true, text: heard })
    })
}

// A line for another player. False when they are offline.
function cmpCrewsHear(now, id, text, buttons) {
    const player = cmpCrewsOnline(now.server, id)
    if (player == null) return false
    player.tell(cmpCrewsLine(text, 'gold', buttons))
    now.heard[id] = text
    return true
}

function cmpCrewsNews(now, kind, crew, id) {
    cmpCrewsKeep(now.server, cmpCrewsKept(now.server).concat([{ k: kind, c: crew, p: id, t: Date.now() }]))
}

// The crew with this id or name. Stops when there is none, or none any more.
function cmpCrewsThere(which) {
    return cmpCrewsById(which) || cmpCrewsByName(cmpCrewsText(which)) || cmpCrewsNo('There is no such crew. /crews shows them all.')
}

// Stops for somebody who is in a crew.
function cmpCrewsMustBeFree(now) {
    const team = cmpCrewsWith(now.me)
    if (team != null) cmpCrewsNo('You are in ' + cmpCrewsName(team) + '. Leave it first.')
}

// The crew of who typed. Stops for somebody without one, and for a rank that may not do this. least: member, officer or owner.
function cmpCrewsMust(now, least) {
    const team = cmpCrewsWith(now.me)
    if (team == null) cmpCrewsNo('You are not in a crew.')
    const rank = cmpCrewsRank(team, now.me)
    if (least == 'owner' && rank != 'owner') cmpCrewsNo('Only the owner can do that.')
    if (least == 'officer' && rank == 'member') cmpCrewsNo('Only the owner and the officers can do that.')
    return team
}

// The id of somebody in the crew, by name. Stops for everybody else.
function cmpCrewsOne(now, team, name) {
    return cmpCrewsPick(now.server, cmpCrewsMembers(team), name) || cmpCrewsNo(name + ' is not in your crew.')
}

function cmpCrewsProfile(server, id) {
    return new $CmpCrewsProfile($CmpCrewsId.fromString(id), cmpCrewsPlayer(server, id))
}

// What a crew can be called. Two of the same name could pass for one another on the board. team: the crew that takes it, or null.
function cmpCrewsNamed(typed, team) {
    const name = cmpCrewsText(typed), long = cmpCrewsCells(name).length, other = cmpCrewsByName(name)
    if (long < 3 || long > CMP_CREWS_NAME) cmpCrewsNo('A crew name has 3 to ' + CMP_CREWS_NAME + ' characters.')
    if (other != null && (team == null || String(other.getId()) != String(team.getId()))) cmpCrewsNo('There is a crew called ' + name + ' already.')
    return name
}

// Changes one of the crew's settings as FTB Teams' own command does, for its window and for whoever listens to it.
function cmpCrewsSet(server, team, key, value) {
    const all = team.getProperties().copy()
    all.set(key, value)
    team.updatePropertiesFrom(all)
    team.syncOnePropertyToAll(server, key, value)
    team.syncOnePropertyToTeam(key, value)
}

function cmpCrewsRgb(key) {
    const rgb = CMP_CREWS_COLOURS[key][1]
    return $CmpCrewsRgb.rgb((rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255)
}

// A new crew gets the colour that the fewest crews have, the first of them. FTB Teams' own would be any colour at all, and none of ours.
function cmpCrewsNew(now, typed) {
    cmpCrewsMustBeFree(now)
    const name = cmpCrewsNamed(typed, null), taken = cmpCrewsList(now.server).map(crew => crew.colour)
    const have = key => taken.filter(rgb => rgb == CMP_CREWS_COLOURS[key][1]).length
    const free = Object.keys(CMP_CREWS_COLOURS).reduce((best, key) => (have(key) < have(best) ? key : best))
    const team = cmpCrewsManager().createPartyTeam(now.player, name, null, cmpCrewsRgb(free))
    now.crews.push(String(team.getId()))
    return cmpCrewsName(team) + ' is your crew now. Say who you need, and the board in the Station shows it.'
}

function cmpCrewsAsk(now, which) {
    cmpCrewsMustBeFree(now)
    const team = cmpCrewsThere(which), crew = String(team.getId()), name = cmpCrewsName(team), server = now.server
    const kept = cmpCrewsKept(server), mine = kept.filter(e => e.p == now.me), asks = mine.filter(e => e.k == 'ask')
    const invite = mine.filter(e => e.k == 'invite' && e.c == crew)[0]
    if (invite != null) cmpCrewsNo(name + ' invites you already. Click Join.', cmpCrewsInviteText(server, {}, invite).buttons)
    if (asks.some(e => e.c == crew)) cmpCrewsNo('You asked ' + name + ' already.')
    const wait = Math.ceil(((cmpCrewsAsked[now.me] || 0) + CMP_CREWS_ASK_WAIT - Date.now()) / 1000)
    if (wait > 0) cmpCrewsNo('Wait ' + wait + (wait == 1 ? ' second' : ' seconds') + ' before you ask another crew.')
    const old = asks.length >= CMP_CREWS_ASKS ? asks[0] : null // the oldest makes room, or five sleeping crews would block a newcomer for days
    cmpCrewsKeep(server, kept.filter(e => e !== old).concat([{ k: 'ask', c: crew, p: now.me, t: Date.now() }]))
    if (old != null) now.crews.push(old.c)
    cmpCrewsAsked[now.me] = Date.now()
    now.crews.push(crew)
    const told = cmpCrewsTellLeads(now, team, cmpCrewsAskText(server, now.me), cmpCrewsAskLine(server, now.me))
    if (told == 0) return 'You asked to join ' + name + '. Nobody who can let you in is online, so they see it at their next login.'
    return 'You asked to join ' + name + '. ' + (cmpCrewsHomes(server)[now.me] == null && !cmpCrewsShips(server, now.me) ? 'You are in as soon as they let you in.'
        : 'When they let you in you still have to click Join, because you have a home or a ship.')
}

// A line for the owner and the officers who are online. How many got it.
function cmpCrewsTellLeads(now, team, text, line) {
    const leads = cmpCrewsMembers(team).filter(id => cmpCrewsRank(team, id) != 'member' && cmpCrewsOnline(now.server, id) != null)
    leads.forEach(id => {
        cmpCrewsOnline(now.server, id).tell(line)
        now.heard[id] = text
    })
    return leads.length
}

// Puts a player into a crew. FTB Teams takes offline players too. With the player at hand it also ticks the crew quest at once.
function cmpCrewsEnter(now, team, id) {
    team.join(cmpCrewsOnline(now.server, id), cmpCrewsProfile(now.server, id))
    now.told = true // by FTB Teams, to everybody in the crew: who came in. It names no crew, so whoever comes in reads that from us as well.
    now.crews.push(String(team.getId()))
}

// Lets in a player who asked. With a home or a ship of their own they get an invite instead, and decide themselves.
function cmpCrewsTake(now, team, id) {
    const name = cmpCrewsPlayer(now.server, id), homes = cmpCrewsHomes(now.server)
    if (homes[id] == null && !cmpCrewsShips(now.server, id)) {
        cmpCrewsEnter(now, team, id)
        if (!cmpCrewsHear(now, id, 'You are in ' + cmpCrewsName(team) + ' now.')) cmpCrewsNews(now, 'in', String(team.getId()), id)
        return name + ' is in your crew.'
    }
    const told = cmpCrewsOffer(now, team, id, true, homes)
    return name + ' has a home or a ship of their own, so they have to click Join themselves. They ' + (told ? 'got an invite.' : 'get an invite at their next login.')
}

// Keeps an invite in place of an ask to the same crew, and tells the player. let: it is the answer to their ask.
function cmpCrewsOffer(now, team, id, asked, homes) {
    const crew = String(team.getId()), invite = { k: 'invite', c: crew, p: id, t: Date.now(), let: asked }
    const words = cmpCrewsInviteText(now.server, homes, invite), told = cmpCrewsHear(now, id, words.text, words.buttons)
    if (told) invite.told = words.fate
    cmpCrewsKeep(now.server, cmpCrewsKept(now.server).filter(e => e.p != id || e.c != crew).concat([invite]))
    now.crews.push(crew)
    return told
}

// Why somebody can't be let in who isn't asking (any more).
function cmpCrewsNotAsking(now, team, typed) {
    const id = cmpCrewsKnown(now.server, typed), theirs = id == null ? null : cmpCrewsWith(id), name = id == null ? typed : cmpCrewsPlayer(now.server, id)
    if (theirs == null) cmpCrewsNo(name + " isn't asking to join.")
    cmpCrewsNo(name + (String(theirs.getId()) == String(team.getId()) ? ' is in your crew already.' : ' is in another crew now.'))
}

function cmpCrewsLet(now, name) {
    const team = cmpCrewsMust(now, 'officer'), crew = String(team.getId())
    const asks = cmpCrewsKept(now.server).filter(e => e.k == 'ask' && e.c == crew).map(e => e.p)
    return cmpCrewsTake(now, team, cmpCrewsPick(now.server, asks, name) || cmpCrewsNotAsking(now, team, name))
}

// Says no to an ask. It takes back an invite too, which would stay open for days otherwise.
function cmpCrewsRefuse(now, name) {
    const team = cmpCrewsMust(now, 'officer'), crew = String(team.getId()), kept = cmpCrewsKept(now.server)
    const open = kept.filter(e => (e.k == 'ask' || e.k == 'invite') && e.c == crew)
    const id = cmpCrewsPick(now.server, open.map(e => e.p), name) || cmpCrewsNotAsking(now, team, name)
    const asked = open.some(e => e.k == 'ask' && e.p == id)
    cmpCrewsKeep(now.server, kept.filter(e => e.p != id || e.c != crew))
    now.crews.push(crew)
    if (asked) cmpCrewsHear(now, id, cmpCrewsName(team) + ' said no.')
    return asked ? 'You said no to ' + cmpCrewsPlayer(now.server, id) + '.' : 'You took back the invite for ' + cmpCrewsPlayer(now.server, id) + '.'
}

function cmpCrewsInvite(now, typed) {
    const team = cmpCrewsMust(now, 'officer'), crew = String(team.getId())
    const id = cmpCrewsKnown(now.server, typed) || cmpCrewsNo('Nobody called ' + typed + ' has played here yet.')
    const name = cmpCrewsPlayer(now.server, id), theirs = cmpCrewsWith(id), open = cmpCrewsKept(now.server).filter(e => e.c == crew)
    if (id == now.me) cmpCrewsNo('That is you.')
    if (theirs != null) cmpCrewsNo(name + (String(theirs.getId()) == crew ? ' is in your crew already.' : ' is in another crew.'))
    if (open.some(e => e.k == 'ask' && e.p == id)) return cmpCrewsTake(now, team, id)
    const invites = open.filter(e => e.k == 'invite')
    if (invites.some(e => e.p == id)) cmpCrewsNo(name + ' has your invite already.')
    if (invites.length >= CMP_CREWS_INVITES) cmpCrewsNo('Your crew has ' + invites.length + ' open invites already. Wait for an answer first.')
    // By the crew and by who asks: a crew made anew has a new id.
    const keys = ['invite ' + crew + ' ' + id, 'invite ' + now.me + ' ' + id]
    if (keys.some(key => Date.now() - (cmpCrewsAsked[key] || 0) < CMP_CREWS_INVITE_WAIT)) cmpCrewsNo(name + ' just had your invite. Wait a minute.')
    keys.forEach(key => { cmpCrewsAsked[key] = Date.now() })
    const told = cmpCrewsOffer(now, team, id, false, cmpCrewsHomes(now.server))
    return name + (told ? ' got your invite.' : ' gets your invite at their next login.')
}

// With a home of their own the click is the yes, but only to what the player has read. A home placed since the invite, or a crew whose
// own home moved, is said first, and the next click joins.
function cmpCrewsJoin(now, which) {
    cmpCrewsMustBeFree(now)
    const team = cmpCrewsThere(which), crew = String(team.getId()), name = cmpCrewsName(team), kept = cmpCrewsKept(now.server)
    const mine = kept.filter(e => e.p == now.me && e.c == crew), invite = mine.filter(e => e.k == 'invite')[0]
    if (invite == null) cmpCrewsNo(name + (mine.length > 0 ? " hasn't answered yet." : " hasn't let you in. Ask them first."))
    const words = cmpCrewsInviteText(now.server, cmpCrewsHomes(now.server), invite)
    if (words.fate != '' && words.fate != invite.told) {
        invite.told = words.fate
        cmpCrewsKeep(now.server, kept)
        cmpCrewsNo(words.home + ' Click Join again if you want that.', words.buttons)
    }
    cmpCrewsEnter(now, team, now.me)
    now.told = false
    return 'You are in ' + name + ' now.'
}

function cmpCrewsDecline(now, which) {
    const team = cmpCrewsThere(which), crew = String(team.getId()), kept = cmpCrewsKept(now.server)
    const left = kept.filter(e => e.k != 'invite' || e.p != now.me || e.c != crew)
    if (left.length == kept.length) cmpCrewsNo('You have no invite from ' + cmpCrewsName(team) + '.')
    cmpCrewsKeep(now.server, left)
    now.crews.push(crew)
    const text = cmpCrewsPlayer(now.server, now.me) + ' said no to your invite.'
    cmpCrewsTellLeads(now, team, text, cmpCrewsLine(text, 'gold'))
    return 'You said no to ' + cmpCrewsName(team) + '.'
}

function cmpCrewsLeave(now) {
    const team = cmpCrewsMust(now, 'member'), name = cmpCrewsName(team), last = team.getMembers().size() == 1
    if (!last && cmpCrewsRank(team, now.me) == 'owner') cmpCrewsNo('You own ' + name + '. Hand it to somebody else first.')
    team.leave($CmpCrewsId.fromString(now.me))
    cmpCrewsManager().setChatRedirected(now.player, false)
    now.crews.push(String(team.getId()))
    return last ? 'You left. You were the last one, so ' + name + ' is gone.' : 'You left ' + name + '.'
}

function cmpCrewsKick(now, typed) {
    const team = cmpCrewsMust(now, 'officer'), id = cmpCrewsOne(now, team, typed)
    const rank = cmpCrewsRank(team, id), name = cmpCrewsPlayer(now.server, id)
    if (id == now.me) cmpCrewsNo('That is you. To go, use Leave or type /crews leave.')
    if (rank == 'owner') cmpCrewsNo('Nobody can kick the owner.')
    if (rank == 'officer') cmpCrewsMust(now, 'owner')
    team.kick(now.source, $CmpCrewsOne.singletonList(cmpCrewsProfile(now.server, id)))
    now.crews.push(String(team.getId()))
    const told = cmpCrewsHear(now, id, 'You are not in ' + cmpCrewsName(team) + ' any more.')
    if (told) cmpCrewsManager().setChatRedirected(cmpCrewsOnline(now.server, id), false)
    else cmpCrewsNews(now, 'out', String(team.getId()), id)
    return name + ' is out of your crew.'
}

// Makes a member an officer, or an officer a member again.
function cmpCrewsRaise(now, typed, up) {
    const team = cmpCrewsMust(now, 'owner'), id = cmpCrewsOne(now, team, typed)
    const rank = cmpCrewsRank(team, id), name = cmpCrewsPlayer(now.server, id)
    if (rank == 'owner') cmpCrewsNo('You are the owner.')
    if (rank == (up ? 'officer' : 'member')) cmpCrewsNo(name + (up ? ' is an officer already.' : ' is no officer.'))
    const one = $CmpCrewsOne.singletonList(cmpCrewsProfile(now.server, id))
    if (up) team.promote(now.player, one)
    else team.demote(now.player, one)
    if (up) now.told = true // by FTB Teams, to the whole crew and in the same words
    now.crews.push(String(team.getId()))
    cmpCrewsHear(now, id, up ? 'You are an officer now: you can let people in.' : 'You are no officer any more.')
    return name + (up ? ' is an officer now.' : ' is no officer any more.')
}

function cmpCrewsHand(now, typed) {
    const team = cmpCrewsMust(now, 'owner'), id = cmpCrewsOne(now, team, typed), crew = String(team.getId()), name = cmpCrewsName(team)
    if (id == now.me) cmpCrewsNo('It is your crew already.')
    // By its signature: the other one of the same name takes a list, and Rhino can't tell them apart.
    team['transferOwnership(net.minecraft.commands.CommandSourceStack,com.mojang.authlib.GameProfile)'](now.source, cmpCrewsProfile(now.server, id))
    now.crews.push(crew)
    if (!cmpCrewsHear(now, id, name + ' is your crew now.')) cmpCrewsNews(now, 'owner', crew, id)
    return cmpCrewsPlayer(now.server, id) + ' owns ' + name + ' now. You are an officer.'
}

function cmpCrewsRename(now, typed) {
    const team = cmpCrewsMust(now, 'officer'), name = cmpCrewsNamed(typed, team)
    cmpCrewsSet(now.server, team, $CmpCrewsProps.DISPLAY_NAME, String(name))
    now.crews.push(String(team.getId()))
    return 'Your crew is called ' + name + ' now.'
}

function cmpCrewsPaint(now, key) {
    const team = cmpCrewsMust(now, 'officer'), keys = Object.keys(CMP_CREWS_COLOURS)
    if (keys.indexOf(key) < 0) cmpCrewsNo('Pick one of these: ' + keys.join(', ') + '.')
    cmpCrewsSet(now.server, team, $CmpCrewsProps.COLOR, cmpCrewsRgb(key))
    now.crews.push(String(team.getId()))
    return "Your crew's colour is " + CMP_CREWS_COLOURS[key][0].toLowerCase() + ' now.'
}

function cmpCrewsWant(now, typed) {
    const team = cmpCrewsMust(now, 'officer'), words = cmpCrewsText(typed), long = cmpCrewsCells(words).length
    if (long > CMP_CREWS_WORDS) cmpCrewsNo('That is ' + long + ' characters long, and ' + CMP_CREWS_WORDS + ' fit.')
    cmpCrewsSet(now.server, team, $CmpCrewsProps.DESCRIPTION, String(words))
    now.crews.push(String(team.getId()))
    return long > 0 ? 'Everybody can read now who you need: ' + words : 'Your crew looks for nobody now.'
}

function cmpCrewsTalk(now) {
    cmpCrewsMust(now, 'member')
    const on = !cmpCrewsManager().isChatRedirected(now.player)
    cmpCrewsManager().setChatRedirected(now.player, on)
    return on ? 'Crew chat is on: only your crew reads what you type.' : 'Crew chat is off: everybody reads what you type.'
}

ServerEvents.commandRegistry(event => {
    const Commands = event.commands
    // What fits the letters typed so far. give(server, crew, player id) lists it; crew is the one the player is in, or null.
    const hints = give => (ctx, builder) => {
        try {
            let player = ctx.source.player, typed = String(builder.getRemaining()).toLowerCase()
            let all = player ? give(ctx.source.getServer(), cmpCrewsOf(player), cmpCrewsIdOf(player)) : []
            all.filter(word => word.toLowerCase().indexOf(typed) == 0).forEach(word => builder.suggest(word))
        } catch (err) {
            console.error('[crews] hints: ' + err)
        }
        return builder.buildFuture()
    }
    const player = $CmpCrewsWord.word(), words = $CmpCrewsWord.greedyString() // a crew's name has spaces in it
    const one = (name, type, give, act) => Commands.literal(name).then(Commands.argument('what', type).suggests(hints(give))
        .executes(ctx => cmpCrewsDo(ctx.source, now => act(now, String($CmpCrewsWord.getString(ctx, 'what'))))))
    const none = () => []
    const open = kinds => (server, team) => cmpCrewsKept(server)
        .filter(e => team != null && e.c == String(team.getId()) && kinds.indexOf(e.k) >= 0).map(e => cmpCrewsPlayer(server, e.p))
    const ranked = ranks => (server, team, me) => (team == null ? [] : cmpCrewsMembers(team))
        .filter(id => id != me && ranks.indexOf(cmpCrewsRank(team, id)) >= 0).map(id => cmpCrewsPlayer(server, id))
    const inviting = (server, team, me) => cmpCrewsKept(server).filter(e => e.k == 'invite' && e.p == me).map(e => cmpCrewsName(cmpCrewsById(e.c)))
    event.register(Commands.literal('crews')
        .executes(ctx => {
            if (ctx.source.player) return cmpCrewsShow(ctx.source.player, '')
            cmpCrewsChat(ctx.source.getServer(), null, cmpCrewsView(ctx.source.getServer()), '', line => ctx.source.sendSuccess(line, false))
            return 1
        })
        .then(one('new', words, none, cmpCrewsNew))
        .then(one('ask', words, server => cmpCrewsList(server).map(crew => crew.name), cmpCrewsAsk))
        .then(one('join', words, inviting, cmpCrewsJoin))
        .then(one('decline', words, inviting, cmpCrewsDecline))
        .then(Commands.literal('leave').executes(ctx => cmpCrewsDo(ctx.source, cmpCrewsLeave)))
        .then(one('let', player, open(['ask']), cmpCrewsLet))
        .then(one('refuse', player, open(['ask', 'invite']), cmpCrewsRefuse))
        .then(one('invite', player, server => cmpCrewsAlone(server), cmpCrewsInvite))
        .then(one('kick', player, ranked(['officer', 'member']), cmpCrewsKick))
        .then(one('officer', player, ranked(['member']), (now, name) => cmpCrewsRaise(now, name, true)))
        .then(one('member', player, ranked(['officer']), (now, name) => cmpCrewsRaise(now, name, false)))
        .then(one('owner', player, ranked(['officer', 'member']), cmpCrewsHand))
        .then(one('name', words, none, cmpCrewsRename))
        .then(one('colour', player, () => Object.keys(CMP_CREWS_COLOURS), cmpCrewsPaint))
        .then(one('text', words, none, cmpCrewsWant).executes(ctx => cmpCrewsDo(ctx.source, now => cmpCrewsWant(now, ''))))
        .then(Commands.literal('chat').executes(ctx => cmpCrewsDo(ctx.source, cmpCrewsTalk))))
})

// ---- the board in the Station's hall -------------------------------------------------------------------------------

// As much of a text as so many pixels of the game's font hold. Most letters take 6 of them, those of a script with signs 9.
function cmpCrewsFit(text, room) {
    const wide = cell => (/[.,:;!'|i]/.test(cell) ? 2 : /[ ltI]/.test(cell) ? 4 : /[\u1100-\uffff]/.test(cell) ? 9 : 6)
    const cells = cmpCrewsCells(text), long = () => cells.reduce((sum, cell) => sum + wide(cell), 0)
    if (long() <= room) return text
    while (cells.length > 0 && long() > room - 6) cells.pop()
    return cells.join('') + '...'
}

// What entities of a kind the overworld has loaded, of those that pass.
function cmpCrewsThings(server, type, ours) {
    return server.overworld()['getEntities(net.minecraft.world.level.entity.EntityTypeTest,java.util.function.Predicate)'](type, ours).toArray()
}

// The boards a marker stands in, as their controllers: the block that keeps the text of all of them.
function cmpCrewsBoards(server) {
    const out = []
    cmpCrewsThings(server, $CmpCrewsTypes.MARKER, marker => marker.getTags().contains(CMP_CREWS_TAG)).forEach(marker => {
        let there = server.overworld().getBlockEntity(marker.blockPosition())
        let board = there instanceof $CmpCrewsFlaps ? there.getController() : null
        if (board != null) out.push(board)
    })
    return out
}

function cmpCrewsSpot(board) {
    return String(board.getBlockPos().toShortString())
}

// What stands on the board: every one of its letters as the text of the game that it shows, and the crews from the top down. A line that
// starts at the left or ends at the right has a line of spaces over it, 4 pixels each: the game puts the widest line in the middle.
function cmpCrewsPage(list, turn) {
    const some = list.length > 0, first = turn % Math.max(1, Math.ceil(list.length / CMP_CREWS_ROWS)) * CMP_CREWS_ROWS
    const say = (text, colour) => ({ text: text, color: colour }), under = (room, parts) => ({ text: ' '.repeat(room / 4) + '\n', extra: parts })
    const letters = {
        none: say(some ? '' : 'NO CREWS YET', CMP_CREWS_GOLD), first: say(some ? '' : 'Type /crews to start the first one', CMP_CREWS_CREAM),
        crews: say(some ? 'CREWS' : '', CMP_CREWS_GOLD), type: say(some ? 'Type /crews' : '', CMP_CREWS_CREAM),
        join: say(!some ? '' : list.length > CMP_CREWS_ROWS ? 'to see all ' + list.length : 'to join or start one', CMP_CREWS_CREAM),
    }
    const crews = []
    for (let i = 0; i < CMP_CREWS_ROWS; i++) {
        let crew = list[first + i], here = crew != null
        crews.push(here ? crew.id : '')
        letters['name' + i] = here ? under(212, [say('\u2588 ', '#' + ('00000' + crew.colour.toString(16)).slice(-6)),
            say(cmpCrewsFit(crew.name.toUpperCase(), 145), CMP_CREWS_CREAM)]) : say('', CMP_CREWS_CREAM)
        letters['online' + i] = here && crew.online > 0 ? under(212, [say(crew.online + ' ONLINE', CMP_CREWS_GREEN)]) : say('', CMP_CREWS_GREEN)
        letters['words' + i] = here ? under(320, [say(cmpCrewsFit(crew.text || crew.size + (crew.size == 1 ? ' player' : ' players'), 315), CMP_CREWS_DIM)])
            : say('', CMP_CREWS_DIM)
    }
    return { letters: letters, crews: crews }
}

// Turns the flaps behind each crew that changed, and gives back which crew stands on each line. They end as blank as they were: \u200c is
// a character without a picture, so for the board it is another text than none, and for who looks at it none.
function cmpCrewsFlaps(board, page, changed) {
    const lines = board.getLines(), wide = board.getMaxCharCount(), still = Math.floor(wide * 0.3), over = lines.size() - 3 * CMP_CREWS_ROWS
    const turned = ' '.repeat(still) + '\u200c'.repeat(wide - still), out = []
    for (let i = 0; i < lines.size(); i++) {
        let row = Math.floor((i - over) / 3), now = lines.get(i).getSections().get(0).getText(), text = now == null ? '' : String(now.getString())
        if (changed[row] || (text != '' && text != turned)) board.applyTextManually(i, Text.literal(text == '' ? turned : ''))
        out.push(page.crews[row] || '')
    }
    return out
}

// Writes the board. How many boards there are.
function cmpCrewsBoard(server) {
    const shown = {}
    try {
        let boards = cmpCrewsBoards(server)
        if (boards.length > 0) {
            let page = cmpCrewsPage(cmpCrewsList(server), Math.floor(server.getTickCount() / CMP_CREWS_TURN)), keys = Object.keys(page.letters)
            cmpCrewsThings(server, $CmpCrewsTypes.TEXT_DISPLAY, () => true).forEach(display => {
                let key = keys.filter(one => display.getTags().contains(String(CMP_CREWS_LETTERS + one)))[0]
                if (key == null) return
                let change = new $CmpCrewsCompound()
                change.putString('text', JSON.stringify(page.letters[key]))
                display.mergeNbt(change)
            })
            let said = page.crews.map((crew, i) => JSON.stringify([page.letters['name' + i], page.letters['online' + i], page.letters['words' + i]]))
            let changed = said.map((row, i) => row != cmpCrewsSaid[i])
            boards.forEach(board => { shown[cmpCrewsSpot(board)] = cmpCrewsFlaps(board, page, changed) })
            cmpCrewsSaid = said
        }
    } catch (err) {
        console.error('[crews] board: ' + err)
    }
    cmpCrewsShown = shown
    return Object.keys(shown).length
}

// The board of ours that this block is a part of, or null.
function cmpCrewsOurs(level, pos) {
    const there = level.getBlockEntity(pos), board = there instanceof $CmpCrewsFlaps ? there.getController() : null, server = level.getServer()
    if (board == null || level != server.overworld()) return null
    const spot = cmpCrewsSpot(board)
    if (cmpCrewsShown != null && cmpCrewsShown[spot] != null) return board
    // It is a player's own, or its chunks were loaded since the last pass.
    if (!cmpCrewsBoards(server).some(ours => cmpCrewsSpot(ours) == spot)) return null
    cmpCrewsBoard(server)
    return cmpCrewsShown[spot] == null ? null : board
}

// A right-click on a board of ours opens the window with the crew of that line, and nothing else happens: an empty hand would wipe the
// line, a dye colour it. An error thrown in here would crash the server, so everything is inside try.
function cmpCrewsClick(event) {
    try {
        let level = event.getLevel(), player = event.getEntity(), board = level.isClientSide() ? null : cmpCrewsOurs(level, event.getPos())
        if (board == null) return
        event.setCanceled(true)
        event.setCancellationResult($CmpCrewsResult.SUCCESS)
        if (String(event.getHand()) != 'MAIN_HAND' || player instanceof $CmpCrewsFake || !player.isAlive()) return
        player.setStatusMessage('') // the claim has just said above the hotbar that nobody builds in the Station
        cmpCrewsShow(player, cmpCrewsShown[cmpCrewsSpot(board)][board.getLineIndexAt(event.getHitVec().getLocation().y())] || '')
    } catch (err) {
        console.error('[crews] click on the board: ' + err)
    }
}

// The Station's claim refuses every click before a listener of KubeJS hears of it, and KubeJS has none for refused clicks. So ours
// stands on the event bus itself. Nothing takes it off there at a /reload, so it is put there once for as long as the server runs, and
// calls the function of the scripts that run now.
function cmpCrewsListen(server) {
    const data = server.data
    data.put('cmpCrewsClick', cmpCrewsClick)
    if (data.containsKey('cmpCrewsHears')) return
    data.put('cmpCrewsHears', true)
    $CmpCrewsBus.EVENT_BUS.addListener($CmpCrewsPriority.HIGHEST, true, $CmpCrewsRightClick, event => data.get('cmpCrewsClick')(event))
}

// ---- every 30 seconds, and at a login ------------------------------------------------------------------------------

// Free to Join off for every crew. FTB Teams goes by what a game says about a setting, so a changed game could still turn it on.
function cmpCrewsClose(server) {
    const manager = cmpCrewsManager()
    if (manager == null) return
    const teams = manager.getTeams().iterator()
    while (teams.hasNext()) {
        let team = teams.next()
        if (team.isPartyTeam() && team.getProperty($CmpCrewsProps.FREE_TO_JOIN) == true) cmpCrewsSet(server, team, $CmpCrewsProps.FREE_TO_JOIN, false)
    }
}

// Notes who is online, and gives the chat back to whoever has it set to a crew they are not in any more: nobody would read them.
function cmpCrewsNote(server, player) {
    cmpCrewsSeen(server).putLong(cmpCrewsIdOf(player), Date.now())
    const manager = cmpCrewsManager()
    if (manager != null && manager.isChatRedirected(player) && cmpCrewsOf(player) == null) manager.setChatRedirected(player, false)
}

function cmpCrewsPass(server) {
    try {
        cmpCrewsClose(server)
        cmpCrewsKept(server)
        server.getPlayerList().getPlayers().toArray().forEach(player => cmpCrewsNote(server, player))
        cmpCrewsListen(server)
    } catch (err) {
        console.error('[crews] pass: ' + err)
    }
    cmpCrewsBoard(server)
}

ServerEvents.tick(event => {
    const tick = event.server.getTickCount()
    if (cmpCrewsShown == null || tick % CMP_CREWS_TICKS == 0) cmpCrewsPass(event.server)
    else if (tick % CMP_CREWS_TURN == 0) cmpCrewsBoard(event.server)
})

// Six seconds after the login, so the line stands under what the other mods say at a login, and a first login's welcome. Whoever left
// again by then gets it at the next one.
PlayerEvents.loggedIn(event => {
    const server = event.server, player = event.player, id = cmpCrewsIdOf(player)
    server.scheduleInTicks(120, () => {
        try {
            if (!player.hasDisconnected()) cmpCrewsLogin(server, id)
        } catch (err) {
            console.error('[crews] login: ' + err)
        }
    })
})

PlayerEvents.loggedOut(event => {
    try {
        cmpCrewsNote(event.server, event.player)
    } catch (err) {
        console.error('[crews] logout: ' + err)
    }
})
