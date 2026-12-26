// Dupes that are open on this pack's versions and that no mod here fixes yet, closed only where that costs
// players nothing (checked on 2026-10-06).

ServerEvents.tags('block', event => {
    // Create 6.0.10: the clipboard counts as safe NBT, so a hand-edited schematic carries any item data in it
    // (Sharpness 255 gear, filled shulkers) into the world (Create #10733, #10373).
    event.remove('create:safe_nbt', 'create:clipboard')
    // Simulated 1.3.2: the Steering Wheel counts as safe NBT too, and it reads GeneratedSpeed from its saved data with
    // no limit, so a hand-edited schematic prints a wheel that makes any amount of stress for nothing (Simulated #1430,
    // the "infinite energy" builds a playtester reported on 2026-11-10). A printed wheel now comes out at rest.
    event.remove('create:safe_nbt', 'simulated:steering_wheel')
})

// A Schematicannon asks for a block, and for one item of the same kind for what is mounted in it, whatever is in that item or written on it. A
// plan is a file, and a player can write one by hand. All that is taken out of a print here came along for nothing (lab, 2026-12-25).
const $CmpPrints = Java.loadClass('net.createmod.catnip.nbt.NBTProcessors')
const $CmpPrintRegs = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
// A filter out of a funnel dug like no pickaxe. It keeps what Create writes on it. A slot that only shows an item gives none back.
const cmpPrintFilter = slot => {
    let own = slot && slot.Filter && /filter/.test(String(slot.Filter.id)) && slot.Filter.components
    if (own) Object.keys(own).filter(key => !/^create/.test(key)).forEach(key => delete own[key])
}
const cmpPrint = data => {
    // A Framed Tank broke into one full of molten metal, a Linked Typewriter into an item that turns into a full chest when eaten.
    delete data.components
    // A Control Desk and a Joystick gave back the block they look like, a barrel with 16 Rocket Nozzles in it. The look has a key of its own.
    delete data.SkinFrameItem
    delete data.SkinPanelItem
    // A framed sign looked like molten metal, and a bucket took it off. FramedBlocks takes such a look off its other blocks' prints itself.
    if (data.camo && data.camo.fluid) delete data.camo
    // The same barrel came out on a Track Mount, and a wheel with Sharpness 255.
    if (data.HeldTrackItem && /^"?tracks:/.test(String(data.HeldTrackItem.id))) delete data.HeldTrackItem.components
    else delete data.HeldTrackItem
    // A click on a sign ran any command, /give too: Create looks for those, but it can't read every text the game can. Plain words are '"words"'.
    ;['front_text', 'back_text'].filter(side => /[[,]["'][^"]/.test(String(data[side]))).forEach(side => delete data[side])
    cmpPrintFilter(data)
    ;(data.Filters || []).forEach(cmpPrintFilter) // a tunnel's
    ;['top_left', 'top_right', 'bottom_left', 'bottom_right'].forEach(panel => cmpPrintFilter(data[panel])) // a Factory Gauge's
    return data
}
$CmpPrintRegs.BLOCK_ENTITY_TYPE.forEach(type => $CmpPrints.addSurvivalProcessor(type, cmpPrint))

// Lootr's item frame gives everybody who hits it a copy of what is in it, and a Schematicannon prints one for a frame and that one thing.
EntityEvents.spawned('lootr:item_frame', event => event.cancel())

// Sable Photomancy 1.0.1: a photo of a ship, anybody's, prints a second one with everything that is in its chests, tanks and barrels, for the
// price of its blocks. A stranger 40 blocks off copied 1,728 diamonds that way (lab, 2026-12-24), and the picture's file comes from the player's
// own computer, so it can hold anything. The printer and the projector are out, and those that stand do nothing since cmpfixes 0.61.0. With
// them the rest of the camera has no use, so the recipe viewer hides all of it. A ship's plan prints in a Schematicannon, with empty chests.
// Look again when the mod empties what it copies.
const CMP_SHIP_CAMERA = ['camera', 'film', 'film_printer', 'blueprint_manuscript', 'blueprint_table', 'projector', 'projector_base', 'projector_screen', 'projector_screen_locator']
    .map(name => 'sable_schematic_api:' + name)
ServerEvents.recipes(event => CMP_SHIP_CAMERA.forEach(output => event.remove({ output: output })))
ServerEvents.tags('item', event => event.add('c:hidden_from_recipe_viewers', CMP_SHIP_CAMERA))
