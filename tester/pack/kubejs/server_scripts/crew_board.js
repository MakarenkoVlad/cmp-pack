// ignored: true
// Off while the new land is only looked at (look_around.js, 2026-12-24): it belongs to the island map or to a player's first start. KubeJS skips the file.
// The crew board: which crews want people, and who is in them. Of 26 Season 2 newcomers without a crew none was left after a
// week, so a new player sees this first.
//
//   /crews          every crew in chat: how many are online, what they say, what they do (/job), and a button to join or to ask
//   /crews ask <id> the Ask button: the crew's officers who are online get the question, with a button to invite
//
// In the harbour hall a text display with the tag cmp_crew_board shows the crews that want people (worldgen/s3/harbour.py puts it
// there). Nothing is stored here. A crew wants people when it is Free to Join or has a Description, both FTB Teams' own settings:
// anybody can join the first kind at once, and the second kind has to invite. An officer sets them in the team screen or with the
// two buttons at the end of /crews.
//
// Rhino: a const inside a block fails with "redeclaration of var" or keeps its first value, so everything below a function's top
// level is let.
const CMP_CREWS_TAG = 'cmp_crew_board'
const CMP_CREWS_TICKS = 600       // how often the text in the hall is made new
const CMP_CREWS_ON_BOARD = 6      // crews that fit on it: the panel holds 15 lines, and a crew takes two
const CMP_CREWS_BOARD_WORDS = 50  // characters that fit on one of its lines
const CMP_CREWS_HELLO = 4         // crews a new player gets in chat
const CMP_CREWS_WORDS = 70        // characters of a crew's own text
const CMP_CREWS_ASK_WAIT = 30 * 1000
const $CmpCrewsApi = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI')
const $CmpCrewsProps = Java.loadClass('dev.ftb.mods.ftbteams.api.property.TeamProperties')
const $CmpCrewsJson = Java.loadClass('net.minecraft.network.chat.Component$Serializer')
const $CmpCrewsCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')
const $CmpCrewsId = Java.loadClass('java.util.UUID')
const $CmpCrewsWord = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')
let cmpCrewsAsked = {}            // player id -> when they last asked a crew

// A player's own words on one line, without colour codes, cut to length.
function cmpCrewsText(text, most) {
    const clean = String(text).replace(/\u00a7./g, '').replace(/\s+/g, ' ').trim()
    return clean.length > most ? clean.substring(0, most - 3) + '...' : clean
}

// Every crew, the ones that want people first and then the ones with most people online.
function cmpCrewsList(server) {
    if (!$CmpCrewsApi.api().isManagerLoaded()) return []
    const out = []
    const teams = $CmpCrewsApi.api().getManager().getTeams().iterator()
    while (teams.hasNext()) {
        let team = teams.next()
        if (!team.isPartyTeam()) continue
        let jobs = {}
        let members = team.getMembers().toArray()
        for (let i = 0; i < members.length; i++) {
            let job = cmpJobOf(server, members[i])
            if (job != null) jobs[job] = (jobs[job] || 0) + 1
        }
        let says = cmpCrewsText(team.getProperty($CmpCrewsProps.DESCRIPTION), CMP_CREWS_WORDS)
        let open = team.getProperty($CmpCrewsProps.FREE_TO_JOIN) == true
        out.push({
            team: team, name: cmpCrewsText(team.getName().getString(), 30), says: says, open: open, wants: open || says.length > 0,
            online: team.getOnlineMembers().size(), size: members.length,
            jobs: Object.keys(CMP_JOBS).filter(key => jobs[key]).map(key => (jobs[key] > 1 ? jobs[key] + ' ' : '') + CMP_JOBS[key].name).join(', '),
        })
    }
    out.sort((a, b) => (b.wants - a.wants) || (b.online - a.online) || (b.size - a.size))
    return out
}

function cmpCrewsOf(player) {
    const found = $CmpCrewsApi.api().getManager().getTeamForPlayer(player)
    return found.isPresent() && found.get().isPartyTeam() ? found.get() : null
}

// One crew in chat, with its button when the reader has no crew.
function cmpCrewsLine(crew, button) {
    const line = Text.of(crew.name).aqua().append(Text.of(' ' + crew.online + ' of ' + crew.size + ' online'
        + (crew.jobs.length > 0 ? ', ' + crew.jobs : '') + (crew.says.length > 0 ? ': ' + crew.says : '') + ' ').white())
    if (!button) return line
    if (crew.open) {
        return line.append(Text.of('[Join]').green().clickRunCommand('/ftbteams party join ' + crew.team.getShortName())
            .hover(Text.of('Join ' + crew.name + ' now. If you have a home that does not touch theirs, it loses its protection at once: mine your Protection Block first.')))
    }
    return line.append(Text.of('[Ask]').yellow().clickRunCommand('/crews ask ' + crew.team.getId())
        .hover(Text.of('Ask ' + crew.name + ' to invite you')))
}

function cmpCrewsShow(source) {
    const player = source.player
    const tell = line => (player ? player.tell(line) : source.sendSuccess(line, false))
    const crews = cmpCrewsList(source.getServer())
    const mine = player ? cmpCrewsOf(player) : null
    tell(Text.gold(crews.length == 0 ? 'There are no crews yet.' : 'Crews: ' + crews.length + ', the ones that want people first'))
    crews.forEach(crew => tell(cmpCrewsLine(crew, player && mine == null)))
    if (player && mine == null) {
        tell(Text.of('[Make your own crew]').yellow().clickSuggestCommand('/ftbteams party create ').hover(Text.of('/ftbteams party create <name>')))
    } else if (player && mine.getRankForPlayer(player.getGameProfile().getId()).isOfficerOrBetter()) {
        tell(Text.gray('Want people in your crew? ')
            .append(Text.of('[Let anyone join]').green().clickSuggestCommand('/ftbteams party settings ftbteams:free_to_join true').hover(Text.of('Free to Join: anyone can join without an invite')))
            .append(Text.of(' ')).append(Text.of('[Say who you need]').yellow().clickSuggestCommand('/ftbteams party settings ftbteams:description ').hover(Text.of('Your Description shows in /crews and on the board in the harbour'))))
    }
    return 1
}

function cmpCrewsAsk(source, id) {
    const player = source.player
    if (!player) {
        source.sendFailure(Text.of('Only players can ask a crew.'))
        return 0
    }
    const no = text => {
        player.tell(Text.red(text))
        return 0
    }
    if (cmpCrewsOf(player) != null) return no('You are in a crew. Leave it first: /ftbteams party leave')
    let found = null
    try { found = $CmpCrewsApi.api().getManager().getTeamByID($CmpCrewsId.fromString(id)) } catch (err) { found = null }
    if (found == null || !found.isPresent() || !found.get().isPartyTeam()) return no('That crew is gone. /crews shows the others.')
    const team = found.get()
    const name = cmpCrewsText(team.getName().getString(), 30)
    const me = String(player.getGameProfile().getName())
    const mine = String(player.getGameProfile().getId())
    const now = Date.now()
    if (cmpCrewsAsked[mine] != null && now - cmpCrewsAsked[mine] < CMP_CREWS_ASK_WAIT) return no('You just asked a crew. Give them a moment.')
    const online = team.getOnlineMembers().toArray()
    let told = 0
    for (let i = 0; i < online.length; i++) {
        if (!team.getRankForPlayer(online[i].getGameProfile().getId()).isOfficerOrBetter()) continue
        online[i].tell(Text.gold(me + cmpJobTag(source.getServer(), mine) + ' wants to join your crew. ')
            .append(Text.of('[Invite]').green().clickSuggestCommand('/ftbteams party invite ' + me).hover(Text.of('/ftbteams party invite ' + me))))
        told++
    }
    if (told == 0) return no('Nobody from ' + name + ' who can invite is online. ' + cmpPlayerName(source.getServer(), team.getOwner()) + ' runs it: ask later, or on Discord.')
    cmpCrewsAsked[mine] = now
    player.tell(Text.green(name + ' got your question. An invite shows up in chat.'))
    return 1
}

// What a new player gets after the kit (s2_welcome.js): the crews that want people, or how to make one.
function cmpCrewsHello(player) {
    try {
        if (cmpCrewsOf(player) != null) return
        let crews = cmpCrewsList(player.getServer()).filter(crew => crew.wants).slice(0, CMP_CREWS_HELLO)
        if (crews.length > 0) {
            player.tell(Text.gold('These crews want people:'))
            crews.forEach(crew => player.tell(cmpCrewsLine(crew, true)))
        }
        player.tell(Text.yellow('/crews lists every crew. /job picks what you do, with a small extra.'))
    } catch (err) {
        console.error('[crews] hello: ' + err)
    }
}

// ---- the text in the harbour hall ------------------------------------------------------------------------------

function cmpCrewsBoardText(server) {
    const text = Text.of('Crews that want people').gold().bold()
    const crews = cmpCrewsList(server).filter(crew => crew.wants)
    crews.slice(0, CMP_CREWS_ON_BOARD).forEach(crew => {
        let line = Text.of('\n' + crew.name).aqua().append(Text.of('  ' + crew.online + ' of ' + crew.size + ' online' + (crew.open ? ', join right away' : ', ask them')).white())
        let words = crew.says.length > 0 ? crew.says : crew.jobs // /crews shows both
        if (words.length > 0) line.append(Text.of('\n' + cmpCrewsText(words, CMP_CREWS_BOARD_WORDS)).yellow())
        text.append(line.bold(false))
    })
    if (crews.length == 0) text.append(Text.of('\n\nNone right now. Make your own:\n/ftbteams party create <name>').white().bold(false))
    const more = crews.length - CMP_CREWS_ON_BOARD
    return text.append(Text.of('\n\n' + (more > 0 ? 'And ' + more + ' more. ' : '') + 'Type /crews to join or ask').green().bold(false))
}

// Through the entity's data and not a command, so a crew's name can hold any character. Returns how many displays it wrote.
function cmpCrewsBoard(server) {
    const boards = []
    const all = server.getMcEntities().iterator()
    while (all.hasNext()) {
        let entity = all.next()
        if (entity.getTags().contains(CMP_CREWS_TAG)) boards.push(entity)
    }
    if (boards.length == 0) return 0
    const json = String($CmpCrewsJson.toJson(cmpCrewsBoardText(server), server.registryAccess()))
    boards.forEach(entity => {
        if (String(entity.getNbt().getString('text')) == json) return
        let data = new $CmpCrewsCompound()
        data.putString('text', json)
        entity.mergeNbt(data)
    })
    return boards.length
}

ServerEvents.tick(event => {
    if (event.server.getTickCount() % CMP_CREWS_TICKS != 0) return
    try {
        cmpCrewsBoard(event.server)
    } catch (err) {
        console.error('[crews] board: ' + err)
    }
})

ServerEvents.commandRegistry(event => {
    const Commands = event.commands
    event.register(Commands.literal('crews')
        .executes(ctx => cmpCrewsShow(ctx.source))
        .then(Commands.literal('ask').then(Commands.argument('crew', $CmpCrewsWord.word())
            .executes(ctx => cmpCrewsAsk(ctx.source, String($CmpCrewsWord.getString(ctx, 'crew')))))))
})
