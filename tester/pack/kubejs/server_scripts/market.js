// Selling metal to the server: CMP_MARKET_INGOTS ingots of copper, iron or zinc make 1 spur, and CMP_MARKET_GOLD_INGOTS of gold,
// the money metal. A crew can make CMP_MARKET_DAILY spurs a UTC day, every metal together. The metal is used up, and the coins
// count as minted. A sale counts for the crew and for everybody in it, and the higher count decides: who leaves a crew or makes a
// new one takes the day's count along. What somebody sold before they joined binds them alone, or one recruit could use up a crew's day.
//
//   /sell                      the screen (cmpshop's MetalMarketScreen), from anywhere, or the prices in chat
//   /sell <metal> <ingots>     sells them, from anywhere; the screen's button runs it
//
// The Metal Market, a block in the Station's hall (cmpcity:market), opens the same screen. Like every trade, a sale is refused for
// 30 seconds after taking damage (shop.js).
//
// Ore is ordinary in Season 3, so the day's cap alone keeps coins scarce, and this is the only place they come from: 32 spurs a day for a
// crew, half a Cog, however much it mines.
//
// cmp_shop/market/<crew or player>: day, spurs (copper, iron and zinc), gold (the spurs gold made). cmpwar's Jade lines read the crew's.
const CMP_MARKET_INGOTS = 16
const CMP_MARKET_DAILY = 32
const CMP_MARKET_GOLD_INGOTS = 8
const CMP_METALS = { copper: 'minecraft:copper_ingot', iron: 'minecraft:iron_ingot', zinc: 'create:zinc_ingot', gold: 'minecraft:gold_ingot' }
const CMP_DESK_BLOCK = 'cmpcity:market'

const $CmpDeskWord = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')
const $CmpDeskInt = Java.loadClass('com.mojang.brigadier.arguments.IntegerArgumentType')
const $CmpDeskPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
const $CmpDeskResult = Java.loadClass('net.minecraft.world.InteractionResult')
const $CmpDeskRegs = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $CmpDeskFake = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayer')
// The screen (the cmpshop mod, in the pack on both sides). Without it /sell and a click say in chat what sells.
let $CmpDeskNet = null
try { $CmpDeskNet = Java.loadClass('dev.cmp.shop.DeskNet') } catch (e) { $CmpDeskNet = null }

function cmpDeskToday() {
    return new Date(Date.now()).toISOString().slice(0, 10)
}

// Opens the screen. A game without it gets the prices and the command in chat.
function cmpDeskOpen(player) {
    const source = player.createCommandSourceStack()
    if (cmpDeskSend(source, 'open', null)) return true
    cmpShopSay(source, Text.gold('The server buys metal: ' + CMP_MARKET_INGOTS + ' ingots of copper, iron or zinc make 1 Spur, or ' + CMP_MARKET_GOLD_INGOTS
        + ' of gold. A crew can make ' + CMP_MARKET_DAILY + ' Spur a day. /sell <' + Object.keys(CMP_METALS).join('|') + '> <ingots>'))
    return false
}

function cmpMetalId(key) {
    return Object.prototype.hasOwnProperty.call(CMP_METALS, key) ? CMP_METALS[key] : null
}

function cmpDeskHas(player, id) {
    const inv = player.getInventory()
    let count = 0
    for (let i = 0; i < 36; i++) {
        let stack = inv.getItem(i)
        if (!stack.isEmpty() && cmpShopStackId(stack) == id) count += stack.getCount()
    }
    return count
}

// The spurs a crew has made today from copper, iron and zinc, or from gold. The two add up to the day's total.
function cmpMarketSold(server, crew, gold) {
    const entry = cmpShopSub(cmpShopSub(cmpShopData(server), 'market'), crew)
    return String(entry.getString('day')) == cmpDeskToday() ? entry.getInt(gold ? 'gold' : 'spurs') : 0
}

// What counts today for this player: the crew's total, or their own when that is higher.
function cmpMarketToday(server, team, player) {
    const own = String(player.getGameProfile().getId())
    return Math.max.apply(null, [team.key, own].map(id => cmpMarketSold(server, id, false) + cmpMarketSold(server, id, true)))
}

function cmpMarketCount(server, id, gold, spurs) {
    const entry = cmpShopSub(cmpShopSub(cmpShopData(server), 'market'), id)
    // A new day starts both counts again, whichever metal is sold first.
    if (String(entry.getString('day')) != cmpDeskToday()) {
        entry.putInt('spurs', 0)
        entry.putInt('gold', 0)
    }
    entry.putString('day', cmpDeskToday())
    const key = gold ? 'gold' : 'spurs'
    entry.putInt(key, entry.getInt(key) + spurs)
}

function cmpMarketSell(source, metal, ingots) {
    const player = cmpShopTrader(source, true)
    if (player == null) return 0
    const id = cmpMetalId(metal)
    if (id == null) return cmpShopFail(source, "The server doesn't buy that. It buys " + Object.keys(CMP_METALS).join(', ') + '.')
    const server = source.getServer()
    const team = cmpShopTeam(player)
    const gold = String(metal) == 'gold'
    const per = gold ? CMP_MARKET_GOLD_INGOTS : CMP_MARKET_INGOTS
    const total = cmpMarketToday(server, team, player)
    const left = CMP_MARKET_DAILY - total
    const crews = cmpMarketSold(server, team.key, false) + cmpMarketSold(server, team.key, true)
    if (left <= 0) {
        return cmpShopFail(source, (team.party && crews >= CMP_MARKET_DAILY ? 'Your crew has' : 'You have') + " sold today's " + CMP_MARKET_DAILY + ' Spur. More after 00:00 UTC.')
    }
    const spurs = Math.min(left, Math.floor(Math.min(ingots, cmpDeskHas(player, id)) / per))
    if (spurs <= 0) return cmpShopFail(source, 'It takes ' + per + (gold ? ' gold' : '') + ' ingots to make 1 Spur.')
    const take = {}
    take[id] = spurs * per
    const coins = cmpShopCoinsFor(spurs)
    const slots = cmpShopPlan(player, take, coins)
    if (slots == null) return cmpShopFail(source, 'Your bag is full. Make some room and try again.')
    cmpShopApply(player, slots)
    cmpShopAddScore(server, '#minted', spurs)
    // A solo player's crew key is their own id, so it is counted once.
    cmpMarketCount(server, team.key, gold, spurs)
    team.members.filter(id => id != team.key).forEach(id => cmpMarketCount(server, id, gold, spurs))
    console.info('[shop] market ' + cmpShopName(player) + ' ' + cmpShopLogParty(team) + ' ' + take[id] + ' ' + metal + ' for ' + spurs + ' spurs (' + (total + spurs) + '/' + CMP_MARKET_DAILY + ' today)')
    cmpShopSay(source, Text.green('You sold ' + take[id] + ' ingots for ' + cmpShopCoinWords(coins) + '. ' + (left - spurs) + ' Spur left to sell today.'))
    cmpQuestDone(player, 'market') // the Quest Book's "Sell metal" quest
    return 1
}

// The screen's whole message, as JSON: the prices, the day's cap and what the crew sold, and, as the shop's screen gets them,
// whether trading is open, how long until the player may trade, whether they are in a crew, and what the last command said.
// mode: open (opens the screen) or update (refreshes it if it is open).
function cmpDeskJson(player, mode, result) {
    const server = player.getServer()
    const team = cmpShopTeam(player)
    return JSON.stringify({
        v: 1, mode: mode, kind: 'market',
        metals: Object.keys(CMP_METALS).map(key => ({ key: key, item: CMP_METALS[key] })),
        ingots: CMP_MARKET_INGOTS, goldIngots: CMP_MARKET_GOLD_INGOTS, cap: CMP_MARKET_DAILY,
        sold: Math.min(CMP_MARKET_DAILY, cmpMarketToday(server, team, player)),
        open: cmpShopOpen(server), hurt: Math.max(0, Math.ceil(cmpShopHurtWait(player) / 1000)), party: team.party,
        result: result == null ? null : { ok: result.ok, text: cmpShopJsonText(result.text) },
    })
}

// Sends it to the player behind the command. False for the console, or a player without the screen.
function cmpDeskSend(source, mode, result) {
    const player = source.getPlayer()
    if (player == null || $CmpDeskNet == null) return false
    try {
        return $CmpDeskNet.send(player, cmpDeskJson(player, mode, result)) == true
    } catch (err) {
        console.error('[shop] could not send the metal screen to ' + cmpShopName(player) + ': ' + err)
        return false
    }
}

// A native listener: KubeJS's own BlockEvents.rightClicked is not posted for every click (it skips some, which the headless test
// showed). An error thrown here would not be caught by KubeJS and would crash the server, so everything is inside try.
NativeEvents.onEvent($CmpDeskPriority.HIGH, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock', event => {
    try {
        if (event.getLevel().isClientSide()) return
        let state = event.getLevel().getBlockState(event.getPos())
        if (String($CmpDeskRegs.BLOCK.getKey(state.getBlock())) != CMP_DESK_BLOCK) return
        event.setCanceled(true)
        event.setCancellationResult($CmpDeskResult.SUCCESS)
        if (String(event.getHand()) != 'MAIN_HAND') return
        let player = event.getEntity()
        if (player == null || player instanceof $CmpDeskFake || !player.isAlive()) return
        cmpDeskOpen(player)
    } catch (err) {
        console.error('[shop] metal market click: ' + err)
    }
})

ServerEvents.commandRegistry(event => {
    const Commands = event.commands
    const metals = (ctx, builder) => {
        const typed = String(builder.getRemaining()).toLowerCase()
        Object.keys(CMP_METALS).forEach(key => {
            if (key.indexOf(typed) == 0) builder.suggest(key)
        })
        return builder.buildFuture()
    }
    event.register(Commands.literal('sell')
        .executes(ctx => {
            const player = ctx.source.getPlayer()
            if (player == null) return cmpShopFail(ctx.source, 'Only players can use /sell.')
            cmpDeskOpen(player)
            return 1
        })
        .then(Commands.argument('metal', $CmpDeskWord.word()).suggests(metals)
            .then(Commands.argument('ingots', $CmpDeskInt.integer(1))
                .executes(ctx => cmpShopAct(ctx.source, () => cmpMarketSell(ctx.source, String($CmpDeskWord.getString(ctx, 'metal')), $CmpDeskInt.getInteger(ctx, 'ingots')), cmpDeskSend)))))
})
