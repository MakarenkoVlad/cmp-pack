// ignored: true
// Off while the new land is only looked at (look_around.js, 2026-12-24): it belongs to the island map or to a player's first start. KubeJS skips the file.
// The first-join welcome and the Quest Book. In Season 2's beta 27 players joined, half played under an hour, and the chat was
// full of questions nothing in the game answered.
// The guide lives in the quest book (FTB Quests), as its first page, written by scripts/questbook.py with the rest of the
// book (Vlad, 2026-11-11: "they should open in questbook and guide should be in questbook too"). Players open the book
// with FTB Quests' own item, the Quest Book: a right-click opens the quest window on the player's own game, with no
// permission needed. So a player's first login gives them one, and one short line says what is in it. Open Parties and
// Claims refuses most items used in a claim that isn't the player's, the harbour's included, with a "not allowed" line in
// chat; the book is on its itemUseProtectionExceptionList (pack/config/openpartiesandclaims-server.toml), since on the
// server its use does nothing.
// The book is given 5 seconds after the first login, so the line lands under the join messages, and then the starter kit
// (starter_kit.js) and the crews that want people (crew_board.js). Whether a player has had the book is kept in their KubeJS
// persistent data; the key is new with the season, so a player of Season 2 gets a book and a kit too.
// /quests and /guide give a new book to a player who has none, and tell a player who has one to right-click it. FTB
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
// player's feet, which on a ship or a beach is the sea.
function cmpQuestBookGive(player) {
    return player.inventory.add(Item.of(CMP_QUEST_BOOK))
}

function cmpQuestBookWelcome(player) {
    player.tell(Text.gold('Welcome to CMP Season 3.'))
    if (cmpQuestBooks(player) > 0 || cmpQuestBookGive(player)) {
        player.tell(Text.yellow('The guide and the quests are in your Quest Book. Hold it and right-click to open it. Lost it? /quests gives a new one.'))
    } else {
        player.tell(Text.red('Your inventory is full, so you got no Quest Book. It holds the guide and the quests: make room and type /quests.'))
    }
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
            cmpKitGive(now)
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

// Quests that tick themselves when the player does the thing (Vlad, 2026-11-13: "completes after person types /money"): the
// kit, a crew, and metal sold to the server.
// Each is a hidden advancement, cmp:quest/<name>, with a criterion nothing in the game meets; scripts/questbook.py
// writes it into the cmp_s2_sites datapack and gives the quest an advancement task that FTB Quests checks by itself
// four times a second. So all a script does is grant the advancement: cmpQuestDone(player, name). It belongs to the
// player, so it stays through crew changes, and FTB Quests ticks the quest for the crew the player is in once the
// quests before it are done. The names are the done() tasks in questbook.py.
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

// "Make a crew": a player who is in a party has done it. Checked when they join one (making a party joins it) and at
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

// FTB Teams' own KubeJS event (FTB XMod Compat). Without it the login check above still ticks the quest.
if (typeof FTBTeamsEvents !== 'undefined') {
    FTBTeamsEvents.playerJoinedParty(event => {
        cmpQuestDone(event.getEntity(), 'crew')
    })
} else {
    console.warn('[quests] no FTBTeamsEvents: the crew quest ticks at the next login instead of at once')
}

// /quests and /guide: a new Quest Book for a player who has none. Nothing opens the book from a command any more.
function cmpQuestBookCommand(ctx, name) {
    const player = ctx.source.player
    if (!player) {
        ctx.source.sendFailure(Text.of('Only players can use /' + name + '.'))
        return 0
    }
    if (cmpQuestBooks(player) > 0) {
        player.tell(Text.yellow('Your Quest Book is in your inventory. Hold it and right-click to open it.'))
        return 1
    }
    if (!player.isAlive()) return 0
    if (!cmpQuestBookGive(player)) {
        player.tell(Text.red('Your inventory is full. Make some room and try /' + name + ' again.'))
        return 0
    }
    player.tell(Text.gold("Here's a new Quest Book. Hold it and right-click to open it."))
    return 1
}

ServerEvents.commandRegistry(event => {
    const Commands = event.commands
    event.register(Commands.literal('quests').executes(ctx => cmpQuestBookCommand(ctx, 'quests')))
    event.register(Commands.literal('guide').executes(ctx => cmpQuestBookCommand(ctx, 'guide')))
})
