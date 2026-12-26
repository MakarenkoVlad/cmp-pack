// /job: one word for what a player does (Season 3). It stands in brackets behind their name in chat, in the Tab list and in
// Discord, on the crew board (crew_board.js) and on their shops (market_board.js). It locks nothing, everybody can still craft
// everything, and it can be changed at any time. With the first pick comes one small extra, once, and every pick says where to start.
//
//   /job          the list, each one with a button
//   /job <job>    pick or change it
//
// Kept by player id in the server's KubeJS persistent data (cmp_jobs), so it is there for players who are offline too. That the
// extra was given is kept on the player (cmp_s3_job_extra), like /kit.
// The name tag over a head does not show it: every game draws that from its own copy of the player. A scoreboard team would reach
// it, but Lootr takes one scoreboard team for one looter.
const CMP_JOB_DATA = 'cmp_jobs'
const CMP_JOB_EXTRA = 'cmp_s3_job_extra'
// first: what to do first, and the quest its button opens (the ids as in next_step.js) or the command it runs.
const CMP_JOBS = {
    digger: { name: 'Digger', color: 'yellow', does: 'digs tunnels, finds netherite', extra: [['offroad:rockcutting_wheel', 1]],
        first: ['First a bore cart. Nothing else gets through the rock of the mountains.', 'machines/bore'] },
    engineer: { name: 'Engineer', color: 'aqua', does: 'makes engines, shells and parts, prints ships to sell',
        extra: [['create:wrench', 1], ['create:goggles', 1], ['create:rotation_speed_controller', 1]],
        first: ['First brass, then a Schematicannon: it prints a ship or a house from a plan, block by block.', '/plan'] },
    pilot: { name: 'Pilot', color: 'blue', does: 'flies to the wrecks, scouts, escorts', extra: [['simulated:steering_wheel', 1]],
        first: ['First the four small wrecks of your land. What hangs on wrecks and lies in their crates makes thrusters, gyroscopes and floating blocks.', '/next wreck'] },
    gunner: { name: 'Gunner', color: 'red', does: 'takes a pass and holds it',
        extra: [['createbigcannons:cannon_mount', 1], ['createbigcannons:he_shell', 8], ['createbigcannons:impact_fuze', 8]],
        first: ['A Solid Shot chips a ship, an HE Shell hurts it. Put the shell on the ground, click its tip with an Impact Fuze, pick it up again.', 'evening/shot'] },
    builder: { name: 'Builder', color: 'green', does: 'homes, hulls, shop fronts, plans to sell',
        extra: [['createcobblestone:mechanical_generator', 1], ['rechiseled:chisel', 1], ['chipped:mason_table', 1], ['create:empty_schematic', 4]],
        first: ['Click the generator with a stone and crank it: that stone without end, out by a chute. A Schematic and Quill saves what you build, and plans sell.', ''] },
    cook: { name: 'Cook', color: 'gold', does: 'five dishes that help for 30 minutes', extra: [['farmersdelight:cooking_pot', 1]],
        first: ['Put your pot on a campfire. Honey Glazed Ham gives Haste, Roast Chicken Speed, and they sell on a Table Cloth while you are away.', ''] },
    dj: { name: 'DJ', color: 'lightPurple', does: 'music, parties, a bar at home',
        extra: [['minecraft:jukebox', 1], ['minecraft:music_disc_cat', 1, 'Music Disc (Cat)'],
            ['minecraft:music_disc_blocks', 1, 'Music Disc (Blocks)'], ['minecraft:music_disc_chirp', 1, 'Music Disc (Chirp)'], ['immersive_melodies:lute', 1]],
        first: ['Put the jukebox up at home: it is heard 64 blocks away. Your lute knows 55 songs, and guests can sit, drink and play there.', ''] },
}
const CMP_JOB_QUESTS = { 'machines/bore': '615663D55E2E8E28', 'evening/shot': '2B88B5D716A8F84F' }
const $CmpJobCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')

// The job of the player with this id, online or not: its key in CMP_JOBS, or null.
function cmpJobOf(server, id) {
    const root = server.persistentData
    if (id == null || !root.contains(CMP_JOB_DATA)) return null
    const key = String(root.getCompound(CMP_JOB_DATA).getString(String(id)))
    return Object.prototype.hasOwnProperty.call(CMP_JOBS, key) ? key : null
}

// A player's name by id: from the player list while they are online, else from the server's cache of names, else "?".
function cmpPlayerName(server, id) {
    const online = server.getPlayerList().getPlayer(id)
    if (online != null) return String(online.getGameProfile().getName())
    const cache = server.getProfileCache()
    const profile = cache == null ? null : cache.get(id)
    return profile != null && profile.isPresent() ? String(profile.get().getName()) : '?'
}

// " [Cook]" behind a name in plain text, or nothing.
function cmpJobTag(server, id) {
    const key = cmpJobOf(server, id)
    return key == null ? '' : ' [' + CMP_JOBS[key].name + ']'
}

function cmpJobLabel(key) {
    return Text.of('[' + CMP_JOBS[key].name + ']')[CMP_JOBS[key].color]()
}

// "a Cook", "an Engineer"
function cmpJobA(key) {
    return (/^[AEIOU]/.test(CMP_JOBS[key].name) ? 'an ' : 'a ') + CMP_JOBS[key].name
}

function cmpJobList(source) {
    const player = source.player
    const mine = player ? cmpJobOf(source.getServer(), player.getGameProfile().getId()) : null
    const tell = line => (player ? player.tell(line) : source.sendSuccess(line, false))
    tell(Text.gold(mine == null ? 'Pick what you do. It shows behind your name, locks nothing, and you can change it any time.'
        : 'You are ' + cmpJobA(mine) + '. Click another one to change it.'))
    Object.keys(CMP_JOBS).forEach(key => {
        tell(cmpJobLabel(key).clickRunCommand('/job ' + key).hover(Text.of('/job ' + key)).append(Text.of(' ' + CMP_JOBS[key].does).gray()))
    })
    if (player && !player.persistentData.getBoolean(CMP_JOB_EXTRA)) tell(Text.gray('Your first pick comes with a small extra, once.'))
    return 1
}

function cmpJobSet(source, key) {
    const player = source.player
    if (!player) {
        source.sendFailure(Text.of('Only players can use /job.'))
        return 0
    }
    if (!player.isAlive()) return 0
    const root = source.getServer().persistentData
    if (!root.contains(CMP_JOB_DATA)) root.put(CMP_JOB_DATA, new $CmpJobCompound())
    root.getCompound(CMP_JOB_DATA).putString(String(player.getGameProfile().getId()), key)
    player.refreshDisplayName()
    player.refreshTabListName()
    player.tell(Text.gold('You are ' + cmpJobA(key) + ' now. Change it any time with /job.'))
    const first = CMP_JOBS[key].first, quest = CMP_JOB_QUESTS[first[1]]
    player.tell(cmpCrewsLine(first[0], 'yellow', first[1] == '' ? [] : [['Show', 'green', quest ? '/ftbquests open_book ' + quest : first[1], quest ? 'The page about it' : first[1]]]))
    if (player.persistentData.getBoolean(CMP_JOB_EXTRA)) return 1
    const stacks = CMP_JOBS[key].extra.map(entry => Item.of(entry[0], entry[1]))
    if (!cmpKitHasRoom(player, stacks)) {
        player.tell(Text.red('Your extra needs ' + stacks.length + (stacks.length == 1 ? ' free slot' : ' free slots') + '. Make some room and type /job ' + key + ' again.'))
        return 1
    }
    player.persistentData.putBoolean(CMP_JOB_EXTRA, true)
    // Every disc is called "Music Disc", so those bring their own name.
    const words = stacks.map((stack, i) => stack.getCount() + ' ' + (CMP_JOBS[key].extra[i][2] || stack.getHoverName().getString())).join(', ')
    stacks.forEach(stack => player.give(stack))
    player.tell(Text.green('Your extra: ' + words + '.'))
    return 1
}

// The game asks both events for a name and keeps the answer until the two refresh calls above. An error thrown from a native
// handler is not caught by KubeJS: it would crash the server.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerEvent$NameFormat', event => {
    try {
        let player = event.getEntity()
        let key = player.getServer() == null ? null : cmpJobOf(player.getServer(), player.getGameProfile().getId())
        if (key != null) event.setDisplayname(event.getDisplayname().copy().append(' ').append(cmpJobLabel(key)))
    } catch (err) {
        console.error('[jobs] name: ' + err)
    }
})

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerEvent$TabListNameFormat', event => {
    try {
        let player = event.getEntity()
        let key = player.getServer() == null ? null : cmpJobOf(player.getServer(), player.getGameProfile().getId())
        if (key == null) return
        let name = event.getDisplayName() == null ? Text.of(player.getGameProfile().getName()) : event.getDisplayName().copy()
        event.setDisplayName(name.append(' ').append(cmpJobLabel(key)))
    } catch (err) {
        console.error('[jobs] Tab name: ' + err)
    }
})

ServerEvents.commandRegistry(event => {
    const Commands = event.commands
    const job = Commands.literal('job').executes(ctx => cmpJobList(ctx.source))
    Object.keys(CMP_JOBS).forEach(key => job.then(Commands.literal(key).executes(ctx => cmpJobSet(ctx.source, key))))
    event.register(job)
})
