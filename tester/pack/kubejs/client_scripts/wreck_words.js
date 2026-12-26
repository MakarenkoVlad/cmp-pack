// Jade counts in minutes and seconds only, and a crate waits 20 hours: "1,199m 59s". From an hour on it says the nearest hour, here and wherever else it
// shows a time. It reads its two sentences with java.text.MessageFormat, whose choice takes the last limit that isn't above the minutes.
const cmpJadeTime = belowAnHour => {
    let hours = ''
    for (let n = 2; n <= 24; n++) hours += '|' + (n * 60 - 30) + '#' + n + ' h'
    return '{0,choice,0#' + belowAnHour + '|60#1 h' + hours + '|1470#over a day}'
}
// What the mods themselves say of the wrecks, their crates and the things made of them and isn't so here, or that nobody understands ("Loot not generated
// yet"), in every language of wreck_parts.js: only diesel and gasoline push a Thruster, and nobody has a rack for bombs. The lesson about floating keeps
// its pictures, with the name that players read.
const CMP_MOD_LINES = {
    createpropulsion: {
        'createpropulsion.thruster.tooltip.summary': 'Pushes while it has redstone and fuel: diesel or gasoline.',
        'createpropulsion.turpentine_bucket.tooltip.summary': 'A Thruster does not burn it, only diesel and gasoline.',
    },
    cbcmoreshells: {
        'block.cbcmoreshells.fuzedrackedprojectile.tooltip.title': 'Needs no cannon',
        'block.cbcmoreshells.fuzedrackedprojectile.tooltip.desc': 'Redstone sets it off.',
        // One that doesn't burst lies where it fell for a while, and the mod has no name for it there.
        'entity.cbcmoreshells.he_rocket': 'Rocket',
        'entity.cbcmoreshells.he_bomb': 'Bomb',
    },
    createbigcannons: { 'entity.createbigcannons.drop_mortar_shell': 'Mortar Shell' },
    // The label of a crate, for each player their own: whoever has opened it sees what they left in it instead of the first line.
    jade: { 'jade.loot_not_generated': "You haven't opened it yet", 'jade.minutes': cmpJadeTime('{0}m'), 'jade.minutes_seconds': cmpJadeTime('{0}m {1}s') },
    jadeaddons: { 'jadeaddons.lootr.refresh': 'Full again in %s', 'jadeaddons.lootr.refreshed': 'Full again' },
    lootr: { 'lootr.toast.refresh.complete': 'The crate is full again', 'lootr.toast.refresh.complete_message': 'New things are in it.' },
    // The names of our own land: the big map writes the one under the pointer over itself, and "biome.cmp.ash" while it has none.
    cmp: {
        'biome.cmp.ash': 'Ash', 'biome.cmp.lava': 'Volcano', 'biome.cmp.tar': 'Oil',
        'biome.cmp.wall_deep': 'Mountains', 'biome.cmp.wall_fire': 'Mountains', 'biome.cmp.wall_grey': 'Mountains',
        'biome.cmp.wall_ice': 'Mountains', 'biome.cmp.wall_jungle': 'Mountains', 'biome.cmp.wall_red': 'Mountains',
    },
    create_radar: { 'block.create_radar.radar_warning_receiver.tooltip.condition1': 'On a ship' }, // it says "When placed on a Sable Sublevel"
    aeronautics: {
        'aeronautics.ponder.levitite.header': 'A ship on Floating Blocks',
        'aeronautics.ponder.levitite.text_1': 'With enough Floating Blocks on it...',
        'aeronautics.ponder.levitite.text_2': '...a ship stays where it is in the air',
        'aeronautics.ponder.levitite.text_3': 'Floating Blocks alone never lift it higher',
        'aeronautics.ponder.levitite.text_4': 'Something else has to push it',
        'aeronautics.ponder.levitite.text_5': 'They hold a slow ship back',
        'aeronautics.ponder.levitite.text_6': 'A fast one hardly feels it',
    },
}
CMP_LANGUAGES.split(' ').forEach(language => ClientEvents.lang(language, event =>
    Object.keys(CMP_MOD_LINES).forEach(mod => Object.keys(CMP_MOD_LINES[mod]).forEach(key => event.add(mod, key, CMP_MOD_LINES[mod][key])))))
// The other lesson pours and sets a blend that nothing makes any more.
ClientEvents.loggedIn(event => {
    try {
        Java.loadClass('net.createmod.ponder.foundation.PonderIndex').getSceneAccess().getRegisteredEntries()
            .removeIf(lesson => String(lesson.getValue().getSchematicLocation()) == 'aeronautics:levitite/blend')
    } catch (error) { console.warn('The lesson about Levitite Blend stays: ' + error) }
})
