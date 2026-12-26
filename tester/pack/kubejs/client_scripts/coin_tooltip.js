// The six Numismatics coins come from metal sold with /sell and from other players, and are spent in /shop (server_scripts/market.js,
// shop.js and numismatics.js); two lines on their tooltip say so.
ItemEvents.modifyTooltips(event => {
    event.add(['numismatics:spur', 'numismatics:bevel', 'numismatics:sprocket', 'numismatics:cog', 'numismatics:crown', 'numismatics:sun'],
        [Text.gray('You get these for metal with /sell'), Text.gray('and spend them with /shop')])
})
