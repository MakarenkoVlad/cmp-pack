// For whoever tries the season out, operators only: /go jumps to every place of the map, /speed sets how fast one flies in creative.
// /go is for survival too: every spot is on the ground, with a view of its place. Nobody gets creative here, and no rule of the world changes.
// A spot is x, y, z, yaw, pitch: "look_from" in worldgen/s3/layout.json. "ice" is the camp there, "ice_1" to "ice_4" are its wrecks.
// scripts/test_s3_places.py compares them.
const CMP_GO = {
  'The middle': {
    station: [-951.5, 81, 344.5, -90, 0],
    volcano: [628.5, 209, -426.5, -119, 18],
    oil_lake: [-505.5, 76, 583.5, -50, 9]
  },
  'The ice': {
    ice: [-1.5, 77, -5118.5, -8.7, 0],
    ice_1: [5.5, 72, -5094.5, 0, -9],
    ice_2: [-44.5, 67, -5604.5, -137, -31],
    ice_3: [834.5, 82, -4499.5, -39, -8],
    ice_4: [-2057.5, 76, -3831.5, 35, -15]
  },
  'The canyons': {
    canyons: [-4567.5, 132, 4313.5, -115.3, 0],
    canyons_1: [-4567.5, 132, 4313.5, -101, -4],
    canyons_2: [-4212.5, 135, 4195.5, -92, -16],
    canyons_3: [-4949.5, 69, 3086.5, -22, -22],
    canyons_4: [-2484.5, 68, 5276.5, 8, -4]
  },
  'The jungle': {
    jungle: [2296.5, 103, 4007.5, 160.8, 0],
    jungle_1: [2301.5, 103, 4004.5, 165.7, -3],
    jungle_2: [2867.5, 79, 3966.5, 9, -24],
    jungle_3: [1326.5, 74, 4957.5, 166.4, -18],
    jungle_4: [3204.5, 68, 1936.5, 187.1, -20]
  },
  'The passes': {
    old_rockets: [-92.5, 73, 5056.5, -86, -8],
    frozen_airships: [-4296.5, 80, -2284.5, 25, -8],
    hanging_rocks: [4390.5, 82, -2170.5, 128, -12]
  }
}

function cmpGoList(player) {
  player.tell(Text.gold('Click a place to jump there, or type /go and its name'))
  Object.keys(CMP_GO).forEach(land => {
    let line = Text.gray(land + ':')
    Object.keys(CMP_GO[land]).forEach(name => { line = line.append(Text.gray('  ')).append(Text.aqua(name).clickRunCommand('/go ' + name).hover('Jump there')) })
    player.tell(line)
  })
  player.tell(Text.gray('/speed 1 to 10 sets how fast you fly in creative (1 is normal)'))
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  let go = Commands.literal('go').requires(s => s.hasPermission(2)).executes(c => { cmpGoList(c.source.playerOrException); return 1 })
  Object.keys(CMP_GO).forEach(land => Object.keys(CMP_GO[land]).forEach(name => {
    go = go.then(Commands.literal(name).executes(c => {
      let player = c.source.playerOrException
      player.server.runCommandSilent(`execute in minecraft:overworld run tp ${player.username} ${CMP_GO[land][name].join(' ')}`)
      player.tell(Text.gray('You are at ' + name))
      return 1
    }))
  }))
  event.register(go)
  // in survival nobody flies, so it says that too
  let speed = (player, more) => { player.tell(Text.gray('Flying speed ' + Math.round(player.abilities.flyingSpeed / 0.05) + (player.isCreative() || player.isSpectator() ? '' : ', once you are in creative') + more)); return 1 }
  event.register(Commands.literal('speed').requires(s => s.hasPermission(2)).executes(c => speed(c.source.playerOrException, '. /speed 1 to 10 sets it.')).then(Commands.argument('n', Arguments.INTEGER.create(event)).executes(c => {
    let player = c.source.playerOrException
    let n = Math.max(1, Math.min(10, Arguments.INTEGER.getResult(c, 'n')))
    player.abilities.flyingSpeed = 0.05 * n
    player.onUpdateAbilities()
    return speed(player, '')
  })))
})
