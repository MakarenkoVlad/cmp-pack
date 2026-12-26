// /plan: pictures of things that are known to work, for whoever wants to build one block by block. Each is a Create schematic, the same
// file twice: pack/schematics/<file> is the picture in the player's own game, kubejs/data/cmp/structure/<from>.nbt goes to where a
// Schematicannon looks for it. (scripts/test_starter_kit.py compares the two.) A plan costs nothing: it is only a picture.
//   ship   the first ship of the kit (starter_kit.js), for whoever lost that plan
//   bore   Its engine stands at 128 and its Throttle Lever at 15, so a printed one stands still until somebody lets it go. Whoever builds it
//          by hand sets both (the quest book says so): at the factory's 256 the engine is too weak and nothing turns. The two dusts on the rear
//          Wheel Mounts carry the brake's signal: without them it pushes at full speed and jams after 3 to 14 blocks (lab, 2026-12-24).
//          On 8 it digs 5 blocks a minute up to 2,048 from 0 0 along its way and 10 up to 4,096. Beyond that 6 and more stand still and 5 digs
//          20: the physics keep positions in steps that grow with the distance. Seven of seven in the land's own mountains dug on until the time
//          was over, 69 to 257 blocks. In lanes strewn with ore one of eight jammed on 8, after 117, and most on 5, after 47 to 129 (lab, 2026-12-25).
// The next ones were each built by a test player's own clicks and printed by a Schematicannon, and both were then used (lab, 2026-12-25):
//   still  36 buckets of crude oil by hand give 18 of diesel (hatch in the middle) and 18 of gasoline (top) in 9 minutes and eat 14 coal.
//          The column is made by clicking 12 Fluid Tanks with 12 Distillation Controllers at once: with 11 nothing happens.
//   gun    the kit's gun on the ground. One charge, set to 12: 72 to 82 blocks on flat ground. 6 hits 50 blocks away, 14 hits 80, 35 to 40
//          is the farthest (127). It holds one charge: two kill the gunner. A mount from the shop or the crafting table stands on 0 and
//          stands upright only when the player looks down more than 45 degrees.
//   wagon  81 Fluid Tanks on two wheels, 648 buckets. Filled in 4.3 minutes, 310 blocks in 20 seconds, emptied in 4.3 minutes. Station and
//          glue are in the plan, so a printed one needs only the station's button. By hand: station, rails, Train Casing, glue, button.
//   plane  A high wing with a cabin, on two floats. One engine for each key: W forward, A and D turn, Space up. 19 blocks a second, W burns 240 mB
//          of diesel a minute. W alone sinks up to 3 blocks a second until it is fast and about one block then, so it wants a touch of Space now
//          and then. All keys let go: it comes down whole, on land and on water, and Space lifts it off both. The gyroscope runs on the fire:
//          one coal burns 80 seconds, a Block of Coal 800, and 8 of either fit. W is safe 3 seconds after the coal and at once after the Physics
//          Assembler (lab, 2026-12-25). Without fire W puts it on its back on the ground and dives in the air; the Physics Assembler stands it up again.
//          Its sides and its fin are upright sails for a reason: in wood it turned its nose and went on sideways (lab, 2026-12-25).
//          By hand: three drags of glue (back corner of the left wing tip to the front of the right float; front corner of the right wing tip to
//          the left end of the tail; the nose; one big box takes the ground along), and each Redstone Link gets a sneak-click and an item.
//          A printed one has glue and links ready, but its engines are empty (8 buckets into the hatch, half a minute at the crank) and its four
//          items are those of every other printed one: near each other (linkRange, 256 blocks) they all fly on one controller.
//          Left standing as a ship on uneven ground it creeps up to 6 blocks a minute, so press the Physics Assembler again after landing.
const CMP_PLANS = [
    { key: 'ship', name: 'First ship', file: 'First ship.nbt', from: 'first_ship', bounds: [9, 7, 11], gives: 'The ship from your kit' },
    { key: 'bore', name: 'Bore cart', file: 'Bore cart.nbt', from: 'bore_cart', bounds: [10, 4, 3], gives: 'It digs a tunnel, five to ten blocks a minute',
        mind: 'The redstone dust on its rear wheels is the brake. Without it the cart jams. Its lever digs on 8. If the cart doesn\'t move at all there after a minute, set 5.' },
    { key: 'still', name: 'Still', file: 'Still.nbt', from: 'still', bounds: [2, 4, 3], gives: 'Half your crude oil becomes diesel, half gasoline',
        mind: 'Stack 12 Fluid Tanks, then click them with 12 Distillation Controllers in your hand. Put 8 coal in each burner and pull the lever. Crude oil goes into the bottom hatch, diesel comes out of the middle one, gasoline out of the top one.' },
    { key: 'gun', name: 'Gun', file: 'Gun.nbt', from: 'gun', bounds: [1, 2, 3], gives: 'It throws a ball about 75 blocks',
        mind: 'Look down when you place the mount, and set it to 12. The lever under the barrel puts the gun together. Load it from the front: one Powder Charge, never two, push it in with the Ram Rod, then a Solid Shot. The lever behind fires.' },
    { key: 'wagon', name: 'Tank wagon', file: 'Tank wagon.nbt', from: 'tank_wagon', bounds: [9, 5, 18], gives: 'It carries 648 buckets of oil',
        mind: 'Press Create new Train on the Train Station, click the rails with Train Casing, glue each car, press Assemble Train. Pour oil into the hatch and put 8 coal in the burner, the pump does the rest. A Wrench turns the pump round to empty the wagon. The other end of your line needs a stop like this one too.' },
    { key: 'plane', name: 'Small plane', file: 'Small plane.nbt', from: 'small_plane', bounds: [11, 8, 14], gives: 'It flies 19 blocks a second',
        mind: 'Glue the plane, not the ground. Put an item of your own on each Redstone Link and bind it to a Linked Controller: the rear one W, the left one A, the right one D, the one over the seat Space. The links must receive, a sneak-click switches them. Fill up: 8 buckets of diesel into the hatch on the left, then half a minute at the crank on the right. Put coal in the burner in the nose before you fly: 8 last ten minutes, a Block of Coal 13. Without fire the plane dives. After landing, press the Physics Assembler again.' },
]

// The item's data as the game writes it: nobody has put this picture down yet.
function cmpPlanData(plan) {
    return {
        'create:schematic_file': plan.file, 'create:schematic_owner': 'CMP', 'create:schematic_deployed': false,
        'create:schematic_anchor': [0, 0, 0], 'create:schematic_rotation': 'none', 'create:schematic_mirror': 'none', 'create:schematic_bounds': plan.bounds,
    }
}

function cmpPlanItem(server, plan) {
    return CmpKitStack.parseOptional(server.registryAccess(), CmpKitTagParser.parseTag(JSON.stringify({ id: 'create:schematic', count: 1, components: cmpPlanData(plan) })))
}

function cmpPlanGive(source, key) {
    const player = source.player
    if (!player) {
        source.sendFailure(Text.of('Only players can use /plan.'))
        return 0
    }
    const plan = CMP_PLANS.find(p => p.key == key)
    if (plan == null) {
        player.tell(cmpCrewsLine('Plans of things that work:', 'gold', CMP_PLANS.map(p => [p.name, 'green', '/plan ' + p.key, p.gives])))
        return 1
    }
    const item = cmpPlanItem(player.getServer(), plan)
    if (item.isEmpty() || !cmpKitHasRoom(player, [item])) {
        player.tell(Text.red('Make some room in your bag first.'))
        return 0
    }
    player.give(item)
    player.tell(Text.yellow('Hold the plan and right-click: the picture shows where every block goes.' + (plan.mind ? ' ' + plan.mind : '')))
    return 1
}

// KubeJS counts these paths from the server's folder.
ServerEvents.loaded(event => {
    CmpKitPaths.dir('schematics/uploaded/CMP')
    CMP_PLANS.forEach(plan => NBTIO.write('schematics/uploaded/CMP/' + plan.file, NBTIO.read('kubejs/data/cmp/structure/' + plan.from + '.nbt')))
})

ServerEvents.commandRegistry(event => {
    const root = event.commands.literal('plan').executes(ctx => cmpPlanGive(ctx.source, ''))
    CMP_PLANS.forEach(plan => root.then(event.commands.literal(plan.key).executes(ctx => cmpPlanGive(ctx.source, plan.key))))
    event.register(root)
})
