// The first-join welcome and the Quest Book. In Season 2's beta 27 players joined, half played under an hour, and the chat was
// full of questions nothing in the game answered. Season 3 first answered them all at once, with a dozen lines of chat at the first login
// (Vlad, 2026-12-24: "bc i just start and what...."). Now a new player reads one short line in the Station: the bar of next_step.js says
// what is next, and the book is in the bag. A second one only when a crew looks for people (crew_board.js). The kit comes later, when
// they first stand in a land (starter_kit.js).
// The book is FTB Quests' own, written by scripts/questbook.py: three pages with pictures.
// Players open it with FTB Quests' own item, the Quest Book: a right-click opens the quest window on the player's own game, with no
// permission needed. So a player's first login gives them one. Open Parties and
// Claims refuses most items used in a claim that isn't the player's, the Station's included, with a "not allowed" line in
// chat; the book is on its itemUseProtectionExceptionList (pack/config/openpartiesandclaims-server.toml), since on the
// server its use does nothing.
// The book is given 5 seconds after the first login, so the line lands under the join messages. Whether a player has had
// it is kept in their KubeJS persistent data; the key is new with the season, so a player of Season 2 gets one too.
// /quests and /guide open it too, item or not, and give a new book to a player who has none. FTB
// Quests keeps the book through death by itself (drop_book_on_death, which data.snbt leaves off; it takes the book out of
// the drops before the Corpse mod gathers them), so a lost book is one thrown away, put in a chest or burnt. Its own recipe is a
// book and a stone block (#c:stones: stone, andesite, diorite, granite, deepslate, tuff).
const CMP_QUEST_BOOK_GIVEN = 'cmp_s3_quest_book'
const CMP_QUEST_BOOK = 'ftbquests:book'
const CmpQuestBookStack = Java.loadClass('net.minecraft.world.item.ItemStack')

// How many Quest Books a player carries: the 36 main slots, the armour slots and the off hand.
function cmpQuestBooks(player) {
    const inv = player.inventory
    const book = Item.of(CMP_QUEST_BOOK)
    let n = 0
    for (let i = 0; i < inv.getContainerSize(); i++) {
        let stack = inv.getItem(i) // let: Rhino keeps the first value of a const declared in a loop
        if (!stack.isEmpty() && CmpQuestBookStack.isSameItem(stack, book)) n += stack.getCount()
    }
    return n
}

// Puts one Quest Book in a free main slot. False, and nothing given, when no slot is free: give() would drop it at the
// player's feet, which on a ship is the way down.
function cmpQuestBookGive(player) {
    return player.inventory.add(Item.of(CMP_QUEST_BOOK))
}

function cmpQuestBookWelcome(player) {
    const has = cmpQuestBooks(player) > 0 || cmpQuestBookGive(player)
    player.tell(Text.gold('Welcome to CMP Season 3. The bar at the top shows your next step (/next hides it). ' + (has ? 'The map is in your Quest Book.' : 'Type /quests for the map.')))
}

// Every login of a player who has had no book sets up a call 5 seconds later. The call finds the player by id, so a
// player who left in the meantime gets nothing (and the book at their next login), and one who came back gets it on
// the new login's player. It checks the flag again: two logins inside the 5 seconds set up two calls, and only the
// first may give a book.
function cmpQuestBookLogin(server, player) {
    if (player.persistentData.getBoolean(CMP_QUEST_BOOK_GIVEN)) return
    const id = player.getGameProfile().getId() // KubeJS hides Entity.getUUID() from scripts; the profile id is the same
    const name = player.getGameProfile().getName()
    server.scheduleInTicks(100, () => {
        try {
            let now = server.getPlayerList().getPlayer(id)
            if (now == null || !now.isAlive()) return
            if (now.persistentData.getBoolean(CMP_QUEST_BOOK_GIVEN)) return
            now.persistentData.putBoolean(CMP_QUEST_BOOK_GIVEN, true)
            cmpQuestBookWelcome(now)
            cmpCrewsHello(now)
        } catch (err) {
            console.error('[guide] could not give ' + name + ' a quest book: ' + err)
        }
    })
}

PlayerEvents.loggedIn(event => {
    cmpQuestBookLogin(event.server, event.player)
    cmpQuestCrewCheck(event.player)
})

// Quests that tick themselves when the player does the thing (Vlad, 2026-11-13: "completes after person types /money"): the first
// evening's steps (next_step.js), the kit, metal sold to the server, and what cmpQuestLooks() sees below.
// Each is a hidden advancement, cmp:quest/<name>, with a criterion nothing in the game meets; scripts/questbook.py
// writes it into the cmp_s2_sites datapack and gives the quest an advancement task that FTB Quests checks by itself
// four times a second. So all a script does is grant the advancement: cmpQuestDone(player, name). It belongs to the
// player, so it stays through crew changes, and FTB Quests ticks the quest for the whole crew the player is in.
// The names are the tick() tasks in questbook.py.
// Called from commands and click handlers that must keep working whatever happens here, so nothing is thrown.
const $CmpQuestRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $CmpQuestFake = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayer')
const $CmpQuestTeams = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI')
let cmpQuestMissing = {} // names already reported as having no advancement, so a missing datapack logs once each

function cmpQuestDone(player, name) {
    try {
        if (player == null || player instanceof $CmpQuestFake) return false
        // let, not const: Rhino fails on a const inside a block ("redeclaration of var")
        let holder = player.getServer().getAdvancements().get($CmpQuestRL.parse('cmp:quest/' + name))
        if (holder == null) {
            if (!cmpQuestMissing[name]) console.error('[quests] no advancement cmp:quest/' + name + ': the cmp_s2_sites datapack is missing or older than the quest book')
            cmpQuestMissing[name] = true
            return false
        }
        return player.getAdvancements().award(holder, 'done')
    } catch (err) {
        console.error('[quests] could not tick ' + name + ': ' + err)
        return false
    }
}

// "A crew": a player who is in a party has done it. Checked when they join one (making a party joins it) and at
// login, for crews older than this quest.
function cmpQuestCrewCheck(player) {
    try {
        let api = $CmpQuestTeams.api()
        if (!api.isManagerLoaded()) return
        let found = api.getManager().getTeamForPlayer(player)
        if (found.isPresent() && found.get().isPartyTeam()) cmpQuestDone(player, 'crew')
    } catch (err) {
        console.error('[quests] crew check: ' + err)
    }
}

// What a look at a player tells about the quests further on in the book: a job, a tunnel round them, a train of their crew with oil on board.
// Every ten seconds; a quest that is ticked already stays as it is.
const $CmpQuestClaims = Java.loadClass('dev.cmp.cmpwar.ClaimService')
const $CmpQuestRails = Java.loadClass('com.simibubi.create.Create')
const $CmpQuestLevel = Java.loadClass('net.minecraft.world.level.Level')
const $CmpQuestRegs = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
function cmpQuestLooks(server) {
    const oil = cmpQuestOilCrews(server)
    server.getPlayerList().getPlayers().forEach(player => {
        let id = player.getGameProfile().getId()
        if (cmpJobOf(server, id) != null) cmpQuestDone(player, 'job')
        if (cmpQuestInTunnel(player)) cmpQuestDone(player, 'tunnel')
        if (oil[String($CmpQuestClaims.teamOf(server, id))]) cmpQuestDone(player, 'oil_train')
    })
}

// The mountains have no caves, and only a bore digs their rock (worldgen/s3/land, cmpveins). So whoever is deep in them and has it close
// overhead is in a tunnel. In the passes something else can be overhead: the wrecks.
function cmpQuestInTunnel(player) {
    const level = player.level
    const at = $CmpNextPos.containing($CmpNextWorld.worldPosition(level, player.position()))
    if (cmpNextLandAt(at.getX(), at.getZ()) != 'MOUNTAIN' || level.getHeight($CmpNextHeight.MOTION_BLOCKING, at.getX(), at.getZ()) < at.getY() + 10) return false
    for (let up = 2; up <= 8; up++) {
        let over = level.getBlockState(at.above(up))
        if (!over.isAir()) return ['cmpveins:hard_rock', 'cmpveins:summit_rock'].indexOf(cmpNextBlockId(over)) >= 0
    }
    return false
}

// The crews that have a train with crude oil on board in one of the three lands: the oil lies in the middle, behind the mountains.
function cmpQuestOilCrews(server) {
    const crews = {}
    $CmpQuestRails.RAILWAYS.trains.values().forEach(train => {
        if (train.owner == null) return
        train.carriages.forEach(carriage => {
            let at = carriage.getPositionInDimension($CmpQuestLevel.OVERWORLD)
            if (carriage.storage == null || !at.isPresent()) return
            if (['ICE', 'CANYONS', 'JUNGLE'].indexOf(cmpNextLandAt(at.get().getX(), at.get().getZ())) < 0) return
            let tanks = carriage.storage.getFluids()
            for (let i = 0; i < tanks.getTanks(); i++) {
                if (String($CmpQuestRegs.FLUID.getKey(tanks.getFluidInTank(i).getFluid())) == 'createdieselgenerators:crude_oil') crews[String($CmpQuestClaims.teamOf(server, train.owner))] = true
            }
        })
    })
    return crews
}

ServerEvents.tick(event => {
    const server = event.getServer()
    if (server.getTickCount() % 200 != 0) return
    try {
        cmpQuestLooks(server)
    } catch (err) {
        console.error('[quests] looks: ' + err)
    }
})

// FTB Teams' own KubeJS event (FTB XMod Compat). Without it the login check above still ticks the quest.
if (typeof FTBTeamsEvents !== 'undefined') {
    FTBTeamsEvents.playerJoinedParty(event => {
        cmpQuestDone(event.getEntity(), 'crew')
    })
} else {
    console.warn('[quests] no FTBTeamsEvents: the crew quest ticks at the next login instead of at once')
}

// /quests and /guide open the book at its map with FTB Quests' own command, which anybody may use and which asks for no item (the links in
// the chat run it too: jobs.js, next_step.js). Whoever has no Quest Book gets a new one with it, if there is room.
// The book keeps the place where it was closed, and a link to a quest puts that quest in the middle: then half the map lies outside the
// window. Only the way from one page to another centres a page (QuestScreen.selectChapter), so another page comes first, too short to see.
const CMP_QUEST_BOOK_WAY = ['0E2BEC555FB029D1', '2E69C80588460265'] // First evening, The map
function cmpQuestBookCommand(ctx, name) {
    const player = ctx.source.player
    if (!player) {
        ctx.source.sendFailure(Text.of('Only players can use /' + name + '.'))
        return 0
    }
    CMP_QUEST_BOOK_WAY.forEach(page => player.runCommandSilent('ftbquests open_book ' + page))
    if (player.isAlive() && cmpQuestBooks(player) == 0 && cmpQuestBookGive(player)) player.tell(Text.gold('A new Quest Book is in your bag.'))
    return 1
}

ServerEvents.commandRegistry(event => {
    const Commands = event.commands
    event.register(Commands.literal('quests').executes(ctx => cmpQuestBookCommand(ctx, 'quests')))
    event.register(Commands.literal('guide').executes(ctx => cmpQuestBookCommand(ctx, 'guide')))
})
