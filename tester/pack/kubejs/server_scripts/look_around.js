// The new land, to look at (Vlad, 2026-12-24: "i might wanna see it and fly over it in creative", "u can put it on test server").
// Everybody who is let on the test server is in creative and flies. /go jumps to a place, /speed sets how fast. Nobody becomes an operator.
// Take this file out, and the "ignored" lines of the seven scripts that have one, when the season's start goes in.
const CMP_LOOK = {
  station:   { at: [-950, 112, 470, 180, 12],   say: 'where the Station will stand' },
  volcano:   { at: [60, 150, 260, -138, 2],     say: 'the volcano' },
  oil:       { at: [700, 170, 1950, 131, 22],   say: 'the oil lake' },
  ice:       { at: [150, 170, -4050, 175, 14],  say: 'the ice' },
  canyons:   { at: [-5050, 190, 2500, 130, 22], say: 'the red canyons' },
  jungle:    { at: [2960, 200, 5180, 151, 14],  say: 'the jungle and its floating rocks' },
  airships:  { at: [-4700, 122, -1520, -151, -4], say: 'the pass between ice and canyons, Frozen airships' },
  hanging:   { at: [4700, 122, -1520, 151, -4],  say: 'the pass between jungle and ice, Hanging rocks' },
  rockets:   { at: [-620, 130, 5400, -118, -2],  say: 'the pass between canyons and jungle, Old rockets' },
  top:       { at: [0, 420, 3600, 180, 20],     say: 'high up, looking over the middle' }
}

function cmpLookFly(player) {
  player.abilities.mayfly = true
  player.abilities.flying = true
  player.onUpdateAbilities()
}

function cmpLookGo(player, name) {
  let to = CMP_LOOK[name].at
  player.server.runCommandSilent(`execute in minecraft:overworld run tp ${player.username} ${to[0]} ${to[1]} ${to[2]} ${to[3]} ${to[4]}`)
  cmpLookFly(player)
}

function cmpLookList(player) {
  player.tell(Text.gold('The new land. Click a place to jump there, or type /go'))
  Object.keys(CMP_LOOK).forEach(name => player.tell(Text.aqua('  /go ' + name).clickRunCommand('/go ' + name).hover('Jump there').append(Text.gray('  ' + CMP_LOOK[name].say))))
  player.tell(Text.gray('  /speed 1 to 10 sets how fast you fly (3 to start with)'))
}

// The server puts everybody in survival at every login (force-gamemode), before this runs.
PlayerEvents.loggedIn(event => {
  const player = event.player
  player.server.runCommandSilent(`gamemode creative ${player.username}`)
  player.server.scheduleInTicks(20, () => {
    if (!player.persistentData.getBoolean('cmp_s3_land_seen')) {
      player.persistentData.putBoolean('cmp_s3_land_seen', true)
      player.abilities.flyingSpeed = 0.15
      cmpLookGo(player, 'rockets')
    }
    cmpLookFly(player)
    cmpLookList(player)
  })
})

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  let go = Commands.literal('go').executes(c => { cmpLookList(c.source.playerOrException); return 1 })
  Object.keys(CMP_LOOK).forEach(name => {
    go = go.then(Commands.literal(name).executes(c => {
      let player = c.source.playerOrException
      cmpLookGo(player, name)
      player.tell(Text.aqua(CMP_LOOK[name].say))
      return 1
    }))
  })
  event.register(go)
  event.register(Commands.literal('speed').then(Commands.argument('n', Arguments.INTEGER.create(event)).executes(c => {
    let player = c.source.playerOrException
    let n = Math.max(1, Math.min(10, Arguments.INTEGER.getResult(c, 'n')))
    player.abilities.flyingSpeed = 0.05 * n
    player.onUpdateAbilities()
    player.tell(Text.gray('Flying speed ' + n))
    return 1
  })))
})
