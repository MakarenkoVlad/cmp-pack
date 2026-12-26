// What nobody can get in Season 3 stays off the item list (EMI reads the tag c:hidden_from_recipe_viewers): no recipe that runs, no drop, no
// shop, no kit, and it stands nowhere. scripts/tests/s3_reach.py says what belongs here and what doesn't, from the recipes as the server
// loaded them and from what the land holds. When in doubt a thing stays on the list: a dead page costs a look, a missing one costs a
// player the item.
//
// What brings some of it back, and then its line here has to go:
//   the moulds       artillery_parts.js takes their recipes out
//   the Nether, the End, monsters, structures: closed or off
//   glow squid, axolotls and frogs: switched off (cmpwar [mobs]) or at home in no land
const CMP_S3_NOT_HERE = [
    // vanilla: every spawn egg
    /^minecraft:[a-z_]+_spawn_egg$/,
    /^minecraft:nether_(gold|quartz)_ore$/,
    // staff blocks and tools, and blocks that never come along when they are broken
    /^minecraft:((repeating_|chain_)?command_block|command_block_minecart|structure_(block|void)|jigsaw|barrier|light|debug_stick|knowledge_book|petrified_oak_slab|end_portal_frame|reinforced_deepslate|bedrock)$/,
    /^(minecraft:(farmland|budding_amethyst|infested_cobblestone)|farmersdelight:rich_soil_farmland)$/,
    // from structures and their chests: there are none, and the crates at the wrecks hold other things
    /^minecraft:[a-z_]+_pottery_sherd$/,
    /^minecraft:(suspicious_(sand|gravel)|spawner|trial_spawner|vault|(ominous_)?trial_key|heavy_core|mace|sponge|wet_sponge|gilded_blackstone|bundle|elytra|totem_of_undying|heart_of_the_sea|conduit|trident|disc_fragment_5|echo_shard)$/,
    /^minecraft:(sculk|sculk_(vein|catalyst|shrieker|sensor)|calibrated_sculk_sensor)$/,
    /^minecraft:(chainmail_(helmet|chestplate|leggings|boots)|(iron|golden|diamond)_horse_armor)$/,
    // from monsters, bosses, the Nether and the End
    /^minecraft:(blaze_(rod|powder)|breeze_rod|wind_charge|ghast_tear|nether_star|brewing_stand|chorus_(plant|flower)|dragon_breath|tipped_arrow|((wither_)?skeleton_skull)|(zombie|creeper|piglin)_head)$/,
    /^minecraft:(shulker_shell|[a-z_]+_shulker_box)$/,
    // plants and animals of places this land doesn't have
    /^minecraft:(blue_orchid|allium|lily_of_the_valley|lilac|rose_bush|peony|sunflower|mycelium|torchflower(_seeds)?|pitcher_(plant|pod)|sniffer_egg|frogspawn|(axolotl|tadpole)_bucket)$/,

    // Chipped: made from sponge and gilded blackstone
    /^chipped:([a-z]+_sponge|[a-z_]*gilded_blackstone[a-z_]*)$/,

    // Create: creative parts, the two old metals, crushed ores of other mods
    /^create:(creative_(blaze_cake|motor|fluid_tank|crate)|handheld_worldshaper|chromatic_compound|shadow_steel|refined_radiance|(copper|netherite)_backtank_placeable)$/,
    /^create:crushed_raw_(osmium|silver|tin|lead|quicksilver|aluminum|uranium|nickel)$/,
    /^create:([a-z]+_)?minecart_contraption$/, // the Cart Assembler is out
    // Create Encased. Airship Plates and Black Plates dress machines in the two old metals.
    /^createcasing:creative_(cogwheel|chain_conveyor|adjustable_chain_gearshift)$/,
    /^createcasing:(oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|bamboo|crimson|warped)_(large_)?cogwheel$/, // the mod forgot their recipes
    // Create: Connected: catalysts for mods we don't have, its own copycats (Copycats+ makes them)
    /^create_connected:fan_(seething|enriched|ending_catalyst_dragons_breath|withering|chocolate_coating|honey_coating|exploding|resonance|sculking|purifying|transmutation|glooming|soul_stripping)/,
    /^create_connected:(copycat_(slab|block|beam|vertical_step|stairs|fence|wall|fence_gate|board|box|catwalk)|creative_fluid_vessel|charged_kinetic_battery)$/,
    // other Create add-ons
    /^create_enchantment_industry:(classic_blaze_enchanter|blazes_enchanting_handbook|experience_lantern)$/,
    /^create_dragons_plus:(levitite_fragile_fluid_tank|dragon_breath_bucket)$/,
    /^createfactorycontroller:(production_pattern|arrangement_marker)$/,
    'create_radar:creative_radar_plate',
    /^bits_n_bobs:(test_rope|gigantic_cogwheel|brass_lamp|throttle_lever)$/,
    /^powergrid:(creative_(voltage_source|current_source|resistor)|debug|triode|pentode|thyratron|portable_battery_placeable)$/,
    /^tracks:(large_)?(suspension_track|track_drive_wheel)$/,
    'azimuth:ponder_coordinate',

    // Big Cannons and Advanced Technologies: casting, boring and building up are gone, so are the moulds and the rockets
    /^(createbigcannons|cbc_at):(unbored|incomplete)_/,
    /^(createbigcannons|cbc_at):[a-z_]+_mould$/,
    /^createbigcannons:[a-z_]+_cannon_layer$/,
    /^cbc_at:(cast_iron|bronze|steel)_rocket_pod_(rail|breech)$/,
    /^cbc_at:[a-z_]+_rocket_item$/,
    /^(createbigcannons:creative_autocannon_ammo_container|cbc_at:creative_heavy_autocannon_ammo_box)$/,
    /^createbigcannons:(yaw_controller|traffic_cone|mortar_stone_projectile|partially_assembled_machine_gun_round|cannon_crafting_wand)$/,
    /^tacz:(gun_smith_table|workbench_[abc])$/, // guns.js took them out

    // ships and physics
    /^synaxis:(awe_in_wand|controller_wire_cable|(constraint_)?anchor|tweakerminal|jet(_rudder)?|propeller(_blade)?|cimulink_[a-z0-9_]+|circuit(_diagram)?)$/,
    /^ccsconnector:/,
    /^createpropulsion:(creative_(vector_)?thruster|cable_hub|assembler_stick|auto_glue|glued_contraption_(mover|cloner)|contraption_remover)$/,
    /^create_aeronautics_toolgun:((survival_)?structure_tool|creative_magnetic_gun|portable_structure_container|disposable_vehicle_container)$/,
    /^sable_schematic_api:(blueprint_tool|survival_blueprint|physics_manager|blueprint_cannon)$/,
    /^aeronautics_utility_objects:(universal_joint|creative_hydraulic_rod)$/,
    'grapplemod:long_fall_boots_smithing_template',
    /^(aeronautics:levitite(_blend_bucket)?|hotstuff:redstone_levitite|simulated:creative_physics_staff)$/, // the blend's recipe is out

    // food: dishes of mods we don't have, and what glow squid and frogs give
    /^displaydelight:(cd|ed|df|pd|od|ad|ctd|lm|fd|bnc|acd|erd|edd|mnd|nd|abd|fr|md)_/,
    'displaydelight:crd_plated_frog_leg_kebab',
    'farmersdelight:debug_pumpkin_pie',
    /^crabbersdelight:(crab_spawn_egg|conch|(raw|cooked)_(glow_squid_tentacles|frog_leg)|frog_leg_kebab|(glow_squid|frog_leg)_barrel)$/,
    /^kaleidoscope_tavern:((orchid|allium|peony|pitcher_plant|torchflower)_sandwich_board|starry_night_painting|(catnip|butterfly)_incense)$/,

    // plants that cmpfixes keeps out of the world; the shop's seeds grow the crops
    /^addictives:wild_(weed|coca|poppy|shrooms|tobacco)$/,

    // blocks of the server and of staff
    /^lootr:/,
    /^ftbquests:(lootcrate|missing_item|custom_icon|(stage_)?barrier|detector)$/,
    /^(cmpball:.*|cmpcity:.*|ftblibrary:icon_item|(kubejs:incomplete|cmp:unfinished)_.*)$/, // the last are half-made parts on the Deployers' line
    /^computercraft:(computer_command|treasure_disk)$/,
    /^easy_villagers:(villager|inventory_viewer)$/,
]

ServerEvents.tags('item', event => event.add('c:hidden_from_recipe_viewers', CMP_S3_NOT_HERE))
