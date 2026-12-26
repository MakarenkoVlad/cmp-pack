// The item list shows only the guns, ammo and attachments that can be made. TaCZ's own gun pack (54 guns, 23 kinds of ammo, 99
// attachments) has no recipe left (server_scripts/guns.js), so all that stays is Create Armorer, the 12 gauge shells its shotguns take,
// and three old guns with their rounds, made of what lies at the wrecks (server_scripts/wreck_parts.js). Three things of Create Armorer
// go as well: its wrench is out of the game, with the spike that only fits it and its melee "ammo".
// A tag can't do this: every gun is one item, and only the TaCZ id in its data tells them apart.
const CmpGunsClientDataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
const CMP_TACZ_KIND = { 'tacz:modern_kinetic_gun': 'GunId', 'tacz:attachment': 'AttachmentId', 'tacz:ammo': 'AmmoId' }
const CMP_TACZ_MADE = /^(create_armorer:|tacz:(12g|m1911|db_short|kar98|45acp|792x57)$)/
const CMP_TACZ_OUT = ['create_armorer:special_melee_wrench', 'create_armorer:muzzle_refit_iron_spike', 'create_armorer:melee_weapon']

RecipeViewerEvents.removeEntries('item', event => {
    event.remove(stack => {
        let kind = CMP_TACZ_KIND[String(stack.getId())]
        if (!kind) return false
        let data = stack.get(CmpGunsClientDataComponents.CUSTOM_DATA)
        if (data == null) return false
        let id = String(data.copyTag().getString(kind))
        return id != '' && (!CMP_TACZ_MADE.test(id) || CMP_TACZ_OUT.indexOf(id) >= 0)
    })
})
