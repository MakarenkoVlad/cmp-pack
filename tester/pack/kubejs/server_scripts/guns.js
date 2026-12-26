// CMP guns: only guns that are built with Create. Create: Immersive TaCZ Integration adds Create
// recipes (mechanical crafting, sequenced assembly, mixing) for the Create Armorer gun pack's guns,
// ammo and attachments. Everything TaCZ makes at its own gun tables goes, which removes TaCZ's
// modern guns (AK-47, M4 and so on) from survival.
ServerEvents.recipes(event => {
    event.remove({ type: 'tacz:gun_smith_table_crafting' })
    // The gun tables themselves have nothing left to make.
    event.remove({ id: 'tacz:gun_smith_table' })
    event.remove({ id: 'tacz:ammo_workbench' })
    event.remove({ id: 'tacz:attachment_workbench' })
    // TaCZ's hand-crafted gunpowder (flint, sugar, charcoal) would skip the Create gunpowder chain.
    event.remove({ id: 'tacz:gunpowder' })
    // Makes an "atomic" melee weapon that this Create Armorer version does not have: a broken item.
    event.remove({ id: 'createimmersivetacz:guns/special_melee_atomic' })
    // The Create Armorer wrench (a melee "gun") is out of the game, with the spike that only fits it. The
    // unmelee_wrench recipe turned it back into a Create wrench; its 1.20-style "nbt" filter is ignored on
    // 1.21, so it also ate any other gun put in the crafter.
    event.remove({ id: 'createimmersivetacz:guns/melee_wrench' })
    event.remove({ id: 'createimmersivetacz:guns/unmelee_wrench' })
    event.remove({ id: 'createimmersivetacz:attachments/wrench_iron_spike' })
})

// market_board.js asks a gun with it which one it is.
const CmpGunsDataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
