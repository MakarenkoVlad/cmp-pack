// The one kit of Season 3: the machines, the boat and the two protection blocks (one for the home, one for the first ship) that
// make a first evening possible. Every player gets it once, with the Quest Book at the first login (s2_welcome.js). With no room
// then, nothing is given and /kit gives it later. That it was given is kept in the player's KubeJS persistent data, which is
// saved with the player and kept through death. To give everybody a new kit, change the key: the old one is then never read.
// Season 2's kit every 24 hours and the weekly /kit2 are gone: animals, seeds, trees and flowers stand in this world, and
// netherrack and soul sand are mixed from sulfur (s2_recipes.js).
const CMP_KIT_GIVEN = 'cmp_s3_kit'
const CMP_KIT_ITEMS = [
    ['create:mechanical_press', 1], ['create:mechanical_mixer', 1], ['create:mechanical_saw', 1], ['create:hand_crank', 2],
    ['createpropulsion:solid_burner', 1], ['offroad:tire', 4], ['aeronautics:propeller_bearing', 1],
    ['minecraft:gunpowder', 16], ['createbigcannons:powder_charge', 8], ['minecraft:coal', 16], ['minecraft:bread', 16],
    ['minecraft:oak_boat', 1], ['cmpwar:protection_block', 2],
]
const CmpKitStack = Java.loadClass('net.minecraft.world.item.ItemStack')

// Room in the 36 main slots, where give() puts things, for all the stacks at once; whatever does not
// fit would drop at the player's feet, which on a ship or a beach is the sea. Each stack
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
    if (!player.isAlive()) return false
    const stacks = CMP_KIT_ITEMS.map(entry => Item.of(entry[0], entry[1]))
    // A boat and a tire may not stack, so count what really goes into a slot of its own.
    const slots = stacks.reduce((sum, stack) => sum + Math.ceil(stack.getCount() / stack.getMaxStackSize()), 0)
    if (!cmpKitHasRoom(player, stacks)) {
        player.tell(Text.red('Your starter kit needs ' + slots + ' free slots. Make some room and type /kit.'))
        return false
    }
    data.putBoolean(CMP_KIT_GIVEN, true)
    stacks.forEach(stack => player.give(stack))
    player.tell(Text.gold('Your starter kit: ' + stacks.map(stack => stack.getCount() + ' ' + stack.getHoverName().getString()).join(', ')
        + '. One Protection Block is for your home, the other for your first ship.'))
    cmpQuestDone(player, 'kit') // the Quest Book's kit quest
    return true
}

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
