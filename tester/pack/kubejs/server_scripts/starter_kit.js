// The one kit of Season 3: the machines, a cogwheel (no crank fits onto a Mixer, it turns beside one), what the first thing off a wreck
// takes (gunpowder, iron or planks, eight round the piece), two Protection Blocks (one for the home, one for the first ship) and a barrel
// with the parts of a first ship that flies and carries a gun.
// Every player gets it once, the moment they first stand in one of the three lands. With no room in the bag nothing is given and nothing
// lost: it waits for /kit or the next login. That it was given is kept in the player's KubeJS persistent data, which is saved with the
// player and kept through death. To give everybody a new kit, change the key: the old one is then never read.
const CMP_KIT_GIVEN = 'cmp_s3_kit_lands'
const CMP_KIT_ITEMS = [
    ['create:mechanical_press', 1], ['create:mechanical_mixer', 1], ['create:cogwheel', 1], ['create:mechanical_saw', 1], ['create:hand_crank', 2],
    ['createpropulsion:solid_burner', 1], ['create:basin', 1], ['offroad:tire', 4], ['minecraft:gunpowder', 16], ['minecraft:bread', 16],
    ['minecraft:iron_ingot', 8], ['minecraft:spruce_planks', 88], ['cmpwar:protection_block', 2],
]
// The first ship (2026-12-25): 249 blocks, flown in the lab with these parts. It lifts off at y 137, as high as homes stand in the canyons,
// and hangs at y 121, 147, 171 or 193 with the big lever on 9, 10, 11 or 12. 80 of the kit's planks and the second Protection Block go
// into it. Everything else is in one barrel with its slots in the order of building, so it takes one slot of the inventory and stands
// next to the ship. A third thing in an entry is the item's data:
//   - The plan is a Create schematic. Held in the main hand it shows where every block goes, once the player has put the picture down. The
//     game reads it from schematics/First ship.nbt in the player's own game folder (pack/schematics/), so without that file there is no
//     picture. plans.js has it too, for whoever lost it, and puts it where a Schematicannon looks.
//   - The Hot Air Burner stands on 130. A new one stands on 500, and with that the ship shoots up at the first step of the throttle lever.
//   - Engines and gun parts know their direction, bow to the north as the plan appears, so they go down right from wherever the player
//     stands. By his look alone half of them went wrong in the lab (2026-12-22). Taken off and put down again they are ordinary parts.
//   - The gun mount is turned so that the lever behind the gun fires and the one under the barrel puts it together, in the plan too:
//     whoever fires stands behind the gun. From before the muzzle nobody reaches that lever (lab). It is set 12 degrees up: with one
//     charge the ball then hits a ship 40 to 60 blocks ahead at the same height (lab, both hanging still: 30 of 30). A new mount stands on 0.
// One Powder Charge for each ball: with two the gun bursts and kills the gunner (lab). The coal keeps all three burners lit for 57 minutes.
// The iron pickaxe takes a wrong part off again: without one, engines, Solid Burners and gun parts break into nothing.
const CMP_FIRST_SHIP = [
    ['create:schematic', 1, {
        'create:schematic_file': 'First ship.nbt', 'create:schematic_owner': 'CMP', 'create:schematic_deployed': false,
        'create:schematic_anchor': [0, 0, 0], 'create:schematic_rotation': 'none', 'create:schematic_mirror': 'none', 'create:schematic_bounds': [9, 7, 11],
    }],
    ['minecraft:iron_pickaxe', 1], ['aeronautics:white_envelope', 64], ['aeronautics:white_envelope', 64], ['aeronautics:white_envelope', 24],
    ['aeronautics:adjustable_burner', 1, { 'minecraft:block_entity_data': { id: 'aeronautics:adjustable_burner', ScrollValue: 130 } }],
    ['simulated:throttle_lever', 1], ['create:white_seat', 2], ['createpropulsion:solid_burner', 2],
    ['createpropulsion:stirling_engine', 2, { 'minecraft:block_state': { facing: 'south' } }],
    ['aeronautics:andesite_propeller', 2], ['minecraft:lever', 4], ['simulated:physics_assembler', 1], ['create:super_glue', 1],
    ['minecraft:coal', 64], ['minecraft:coal', 64],
    ['createbigcannons:fixed_cannon_mount', 1, {
        'minecraft:block_state': { facing: 'up', rotation: 'north' },
        'minecraft:block_entity_data': { id: 'createbigcannons:fixed_cannon_mount', PitchAdjustment: 12 },
    }],
    ['createbigcannons:wrought_iron_cannon_end', 1, { 'minecraft:block_state': { facing: 'south' } }],
    ['createbigcannons:wrought_iron_cannon_chamber', 2, { 'minecraft:block_state': { facing: 'north' } }],
    ['createbigcannons:powder_charge', 40], ['createbigcannons:solid_shot', 40], ['createbigcannons:ram_rod', 1],
]
const CMP_KIT_AT = 'cmp:quest/land'
const CmpKitStack = Java.loadClass('net.minecraft.world.item.ItemStack')
const CmpKitTagParser = Java.loadClass('net.minecraft.nbt.TagParser')
const CmpKitPaths = Java.loadClass('dev.latvian.mods.kubejs.KubeJSPaths')

// The barrel with the parts, read the way the game reads a saved item. The name and the grey line belong to the item only: once it
// stands it is an ordinary barrel.
function cmpKitShipBarrel(server) {
    const data = {
        id: 'minecraft:barrel', count: 1, components: {
            'minecraft:item_name': JSON.stringify({ text: 'First Ship' }),
            'minecraft:lore': [JSON.stringify({ text: 'Put it down where you want to build. The plan is inside.', color: 'gray', italic: false })],
            'minecraft:container': CMP_FIRST_SHIP.map((part, slot) => ({ slot: slot, item: { id: part[0], count: part[1], components: part[2] || {} } })),
        }
    }
    return CmpKitStack.parseOptional(server.registryAccess(), CmpKitTagParser.parseTag(JSON.stringify(data)))
}

// Room in the 36 main slots, where give() puts things, for all the stacks at once; whatever does not
// fit would drop at the player's feet, which on a ship is a long way down. Each stack
// first fills the slots that hold the same item (same components too, or it would not stack), and
// what is left needs empty slots.
function cmpKitHasRoom(player, stacks) {
    const inv = player.inventory
    let empty = 0
    for (let i = 0; i < 36; i++) if (inv.getItem(i).isEmpty()) empty++
    for (let s = 0; s < stacks.length; s++) {
        let stack = stacks[s] // let: Rhino keeps the first value of a const declared in a loop
        let left = stack.getCount()
        for (let i = 0; i < 36 && left > 0; i++) {
            let slot = inv.getItem(i)
            if (!slot.isEmpty() && CmpKitStack.isSameItemSameComponents(slot, stack)) left -= slot.getMaxStackSize() - slot.getCount()
        }
        if (left > 0) empty -= Math.ceil(left / stack.getMaxStackSize())
    }
    return empty >= 0
}

// Gives the kit to a player who has not had it, and says what happened. True when it was given now.
function cmpKitGive(player) {
    const data = player.persistentData
    if (data.getBoolean(CMP_KIT_GIVEN)) {
        player.tell(Text.red('You already had your kit. Everybody gets one.'))
        return false
    }
    if (!player.isAdvancementDone(CMP_KIT_AT)) {
        player.tell(Text.yellow('Walk through a door of the Station. Your kit is in your bag when you arrive.'))
        return false
    }
    if (!player.isAlive()) return false
    const barrel = cmpKitShipBarrel(player.getServer())
    if (barrel.isEmpty()) { // a part an update renamed: the log has the game's own line about it, and nobody loses the kit
        console.error('[kit] the barrel with the first ship could not be made')
        player.tell(Text.red('Your kit is broken right now. Tell the staff, and type /kit later.'))
        return false
    }
    const stacks = CMP_KIT_ITEMS.map(entry => Item.of(entry[0], entry[1])).concat([barrel])
    // Some things don't stack and 88 planks are two stacks, so count what really goes into a slot of its own.
    const slots = stacks.reduce((sum, stack) => sum + Math.ceil(stack.getCount() / stack.getMaxStackSize()), 0)
    if (!cmpKitHasRoom(player, stacks)) {
        player.tell(Text.red('Your kit needs ' + slots + ' free slots. Make some room and type /kit.'))
        return false
    }
    data.putBoolean(CMP_KIT_GIVEN, true)
    stacks.forEach(stack => player.give(stack))
    // No list of the things: the bag shows them, and the bar and the Quest Book say what each is for when its turn comes.
    player.tell(Text.yellow('Your kit is in your bag.'))
    cmpQuestDone(player, 'kit') // the Quest Book's kit quest
    return true
}

// cmpwar ticks this when somebody first stands in one of the lands, whichever way they came. PlayerEvents.advancement never hears of it:
// the game tells of an earned advancement only when it has a title and a picture, and the Quest Book's ticks have neither.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.AdvancementEvent$AdvancementProgressEvent', event => {
    try { // an error in here would take the server down
        if (String(event.getAdvancement().id()) == CMP_KIT_AT && event.getAdvancementProgress().isDone()) cmpKitGive(event.getEntity())
    } catch (err) {
        console.error('[kit] ' + err)
    }
})
// Whoever had no room then, or was cut off by a restart.
PlayerEvents.loggedIn(event => {
    if (event.player.isAdvancementDone(CMP_KIT_AT) && !event.player.persistentData.getBoolean(CMP_KIT_GIVEN)) cmpKitGive(event.player)
})

ServerEvents.commandRegistry(event => {
    const Commands = event.commands
    event.register(Commands.literal('kit').executes(ctx => {
        const player = ctx.source.player
        if (!player) {
            ctx.source.sendFailure(Text.of('Only players can use /kit.'))
            return 0
        }
        return cmpKitGive(player) ? 1 : 0
    }))
})
