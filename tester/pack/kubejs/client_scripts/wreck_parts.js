// The parts of the old wrecks and what is made of them (server_scripts/wreck_parts.js), as players read it: grey lines, a page in the
// recipe viewer for each part, and names a newcomer understands. scripts/test_wreck_parts.py holds that each part names everything it goes
// into and that each line fits a small screen: 40 letters, 196 of the game's units. We break the lines, or the game does it anywhere.
const CMP_WRECK_LINES = {
    'cmp:rocket_nozzle': ['Off an old rocket.', 'Nobody can make one.', 'Makes by hand: Rockets.', 'In machines: a Thruster,', 'a Blaze Burner.'],
    'cmp:airship_rib': ['Off an old airship.', 'Nobody can make one.', 'Makes by hand: an Airship Chest.', 'In machines: Airship Plates,', 'a Gyroscope, Bombs.'],
    'cmp:floating_stone': ['Off a hanging rock.', 'Nobody can make one.', 'Makes by hand: Long Fall Boots.', 'In machines: Floating Blocks, a Beacon.'],
    'cmp:barometer': ['Out of a crate at an old airship.', 'Nobody can make one.', 'Makes by hand: a Recovery Compass.', 'In machines: a Gyroscope,', 'a Radar Warner.'],
    'cmp:lens': ['Out of a crate at an old airship.', 'Nobody can make one.', 'Makes in machines: End Rods,', 'a Beacon, an Old Rifle.'],
    'cmp:gun_body': ['Out of a crate at an old airship,', 'a rare one. Nobody can make one.', 'Makes in machines: an Old Pistol,', 'an Old Shotgun or an Old Rifle.'],
    'cmp:heat_shield': ['Out of a crate at an old rocket.', 'Nobody can make one.', 'Makes in machines: Black Plates,', 'a Thruster, a Blaze Burner.'],
    'cmp:compressor': ['Out of a crate at an old rocket.', 'Nobody can make one.', 'Makes by hand: a Ship\'s Horn.', 'In machines: a Thruster,', 'a Blaze Burner, a Healing Cloud.'],
    'cmp:detonator': ['Out of a crate at a hanging rock.', 'Nobody can make one.', 'Makes in machines: Bombs,', 'Shrapnel Shells, Smoke Shells,', 'Mortar Shells.'],
    'cmp:medicine': ['Out of a crate at a hanging rock.', 'Nobody can make one.', 'Drink it: four hearts.', 'Makes in machines: a Healing Cloud,',
        'a Splash Potion of Regeneration,', 'an Enchanted Golden Apple.'],
    'cmp:shock_absorber': ['Out of a crate at a hanging rock.', 'Nobody can make one.', 'Makes in machines: an Old Shotgun,', 'an Old Rifle, a Drop Mortar.'],
    'createpropulsion:thruster': ['On a balloon ship put it high on', 'the balloon\'s back, at half power.'],
    'aeronautics:pearlescent_levitite': ['Holds up 18 planks.', 'When it breaks, it is gone.', 'On a balloon ship put it on top:', 'on the deck it rolls the ship over.'],
    'cbcmoreshells:he_rocket': ['Put it on the side of a block,', 'a lever on that block.', 'Goes off only after 20 blocks.', 'Never into a cannon.'],
    'cbcmoreshells:he_bomb': ['Put it under a block,', 'a lever on that block.', 'Never into a cannon.'],
    'createbigcannons:shrapnel_shell': ['Aim up a little. Flat, it bursts early.'],
    'createbigcannons:drop_mortar_shell': ['Kills within 8 blocks.', 'At a wreck or a home one hit counts', 'every three seconds.'],
    'createbigcannons:wrought_iron_drop_mortar_end': ['Needs a wrought iron cannon chamber', 'and a cannon mount.'],
    'create:refined_radiance_casing': ['Hard as iron, light as wood.'],
    'create:shadow_steel_casing': ['Harder than iron and as heavy.'],
    'minecraft:shulker_box': ['Stays full when you pick it up.', 'It drops when you die,', 'with everything in it.'],
    'minecraft:recovery_compass': ['Points to where you last died.', 'Keep it at home, or it falls there too.'],
    'minecraft:beacon': ['Shines on a floor of nine blocks: wood,', 'stone or metal, under the open sky.'],
    // The recipe viewer draws this one under every hot Basin. The kit has the other.
    'create:blaze_burner': ['A Solid Burner with coal in it', 'heats a Basin too.'],
}
ItemEvents.modifyTooltips(event => Object.keys(CMP_WRECK_LINES).forEach(id => event.add(id, CMP_WRECK_LINES[id].map(line => Text.gray(line)))))

// The crates of each land, and how many of ten hold a part: the weights in data/cmp/loot_table/crates/part.
const CMP_CRATES = {
    ice: { at: 'old airships, in the ice and in the pass between ice and canyons', often: { 'cmp:barometer': 'six', 'cmp:lens': 'three', 'cmp:gun_body': 'one' } },
    canyons: { at: 'old rockets, in the canyons and in the pass between canyons and jungle', often: { 'cmp:heat_shield': 'six', 'cmp:compressor': 'four' } },
    jungle: { at: 'hanging rocks, in the jungle and in the pass between jungle and ice', often: { 'cmp:detonator': 'four', 'cmp:medicine': 'four', 'cmp:shock_absorber': 'two' } },
}
RecipeViewerEvents.addInformation('item', event => {
    event.add('cmp:rocket_nozzle', ['Shoot it off an old rocket with a cannon. Four stand in the canyons, the big ones in the pass between canyons and jungle.'])
    event.add('cmp:airship_rib', ['Shoot it off an old airship with a cannon. Four lie in the ice, the big ones in the pass between ice and canyons.'])
    event.add('cmp:floating_stone', ['Shoot it off a hanging rock with a cannon. Four hang over the jungle, the big ones in the pass between jungle and ice.'])
    Object.keys(CMP_CRATES).forEach(land => Object.keys(CMP_CRATES[land].often).forEach(id => event.add(id, [
        'Look into the crates at the ' + CMP_CRATES[land].at + ': ' + CMP_CRATES[land].often[id] + (CMP_CRATES[land].often[id] == 'one' ? ' in ten holds one.' : ' in ten hold one.'),
        'Everybody finds their own things: one part in a crate, two at the big wreck. 20 hours after somebody opened it a crate is full again, and what you left in it is gone.'])))
})
// The item list has a Lingering Potion for every effect, and nobody can make one but ours.
const $CmpWreckData = Java.loadClass('net.minecraft.core.component.DataComponents')
RecipeViewerEvents.removeEntries('item', event => {
    event.remove(stack => String(stack.getId()) == 'minecraft:lingering_potion' && stack.get($CmpWreckData.POTION_CONTENTS).customEffects().isEmpty())
})
RecipeViewerEvents.addEntries('item', event => event.add(
    'minecraft:lingering_potion[item_name=\'"Healing Cloud"\',potion_contents={custom_effects:[{id:"minecraft:instant_health",amplifier:1,duration:1}]}]'))

// English in every language: half of these are translated somewhere, and "Refined Radiance" says nothing in any of them.
const CMP_WRECK_NAMES = {
    'block.cbcmoreshells.he_rocket': 'Rocket',
    'block.cbcmoreshells.he_bomb': 'Bomb',
    'block.create.refined_radiance_casing': 'Airship Plate',
    'block.create.shadow_steel_casing': 'Black Plate',
    'block.minecraft.shulker_box': 'Airship Chest',
    'block.aeronautics.pearlescent_levitite': 'Floating Block',
    'block.createbigcannons.drop_mortar_shell': 'Mortar Shell',
    'block.createbigcannons.wrought_iron_drop_mortar_end': 'Drop Mortar',
    'block.create_radar.radar_warning_receiver': 'Radar Warner',
    'item.minecraft.goat_horn': 'Ship\'s Horn',
    'item.createcasing.vertical_refined_radiance_gearbox': 'Vertical Airship Gearbox',
    'item.createcasing.vertical_shadow_steel_gearbox': 'Vertical Black Gearbox',
    'tacz.gun.m1911.name': 'Old Pistol',
    'tacz.gun.db_short.name': 'Old Shotgun',
    'tacz.gun.kar98.name': 'Old Rifle',
    'tacz.ammo.45acp.name': 'Pistol Rounds',
    'tacz.ammo.12g.name': 'Shotgun Rounds',
    'tacz.ammo.792x57.name': 'Rifle Rounds',
}
const CMP_LANGUAGES = 'en_us af_za ar_sa ast_es az_az ba_ru bar be_by be_latn bg_bg br_fr brb bs_ba ca_es cbk_zam cs_cz cv_cu cy_gb da_dk de_at de_ch de_de el_gr en_au en_ca en_gb en_nz '
    + 'en_pt en_ud enp enws eo_uy es_ar es_cl es_ec es_es es_mx es_uy es_ve esan et_ee eu_es fa_ir fi_fi fil_ph fo_fo fr_ca fr_ch fr_fr fra_de fur_it fy_nl ga_ie gd_gb gl_es go_fr got_de '
    + 'hal_ua haw_us he_il hi_in hn_no hr_hr hu_hu hy_am id_id ig_ng io_en is_is isv it_it ja_jp jbo_en jv_id ka_ge kk_kz kn_in ko_kr ksh kw_gb ky_kg la_la lb_lu li_li lmo lo_la lol_us '
    + 'lt_lt lv_lv lzh mk_mk mn_mn ms_my mt_mt nah nds_de nl_be nl_nl nn_no no_no oc_fr ovd pl_pl pls pt_br pt_pt qcb_es qid qya_aa ro_ro rpr ru_ru ry_ua sah_sah se_no sk_sk sl_si so_so '
    + 'sq_al sr_cs sr_sp sv_se sxu szl ta_in th_th tl_ph tlh_aa tok tr_tr tt_ru tzo_mx uk_ua uz_uz val_es vec_it vi_vn vp_vl vro yi_de yo_ng zh_cn zh_hk zh_tw zlm_arab'
const $CmpWreckRegs = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
CMP_LANGUAGES.split(' ').forEach(language => ClientEvents.lang(language, event => {
    // The mod a name belongs to, else that mod's own name may win: tacz.gun.m1911.name, block.create.shadow_steel_casing.
    Object.keys(CMP_WRECK_NAMES).forEach(key => event.add(key.split('.')[/^tacz/.test(key) ? 0 : 1], key, CMP_WRECK_NAMES[key]))
    event.add('minecraft', 'container.shulkerBox', 'Airship Chest')
    event.add('tacz', 'tacz.gun.db_short.desc', 'Good up to five blocks.') // the Old Shotgun's grey line: all guns are one thing, so none has its own above
    // What the two plates dress: refined_radiance_encased_oak_shaft reads Airship Encased Oak Shaft.
    $CmpWreckRegs.BLOCK.keySet().forEach(id => {
        let name = /^createcasing:((refined_radiance|shadow_steel)_(.+))$/.exec(String(id))
        if (name != null) event.add('createcasing', 'block.createcasing.' + name[1],
            (name[2] == 'shadow_steel' ? 'Black ' : 'Airship ') + name[3].split('_').map(word => word[0].toUpperCase() + word.substring(1)).join(' '))
    })
}))
