// No shot and no blast breaks a lever, a button or redstone. Blocks like these have no body, so cmpwar gives them no points and the first
// blast took them: one HE shell on the balloon broke the big lever, the burner went out, and the first ship lay on the sea 8 seconds
// later, whatever metal its Protection Block held (lab, 2026-12-22: 30 of 33 shells). With the levers safe it takes 8 shells, 4 with no
// metal and 16 with all of it. The rule takes every block of every mod that has no body and gives a signal, 89 of 16,675 that day.
// cmpwar reads the list for shots and blasts (BlockHp.unbreakable), Create for its drills and the bore. They still drop when the block
// they sit on breaks, and players take them off by hand as before.
const CmpAllBlocks = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').BLOCK
const CmpNoWorld = Java.loadClass('net.minecraft.world.level.EmptyBlockGetter').INSTANCE
const CmpNowhere = Java.loadClass('net.minecraft.core.BlockPos').ZERO

ServerEvents.tags('block', event => {
    let parts = []
    CmpAllBlocks.keySet().forEach(key => {
        let id = String(key)
        // Power Grid's transformers are no levers, and a script that touches one writes two red lines in the log: their class names a client screen.
        if (id.startsWith('powergrid:') && id.includes('transformer')) return
        let state = Block.getBlock(id).defaultBlockState()
        if (state.isSignalSource() && state.getCollisionShape(CmpNoWorld, CmpNowhere).isEmpty()) parts.push(id)
    })
    event.add('create:non_breakable', parts)
    console.info('levers, buttons and redstone no shot breaks: ' + parts.length)
})
