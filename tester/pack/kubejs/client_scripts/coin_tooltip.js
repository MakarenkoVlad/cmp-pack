// The six Numismatics coins come from airdrops and from metal sold with /sell, and are spent in /shop (server_scripts/market.js,
// shop.js and numismatics.js); one line on their tooltip says so.
ItemEvents.modifyTooltips(event => {
    event.add(['numismatics:spur', 'numismatics:bevel', 'numismatics:sprocket', 'numismatics:cog', 'numismatics:crown', 'numismatics:sun'],
        [Text.gray('You get these from /sell and coin drops, and spend them with /shop')])
})
