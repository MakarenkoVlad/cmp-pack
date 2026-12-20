// Six rubber make two belts (the pattern Create: Ages used), beside Create's own kelp recipe. Rubber comes from the
// rubber tree's latex (cmpveins:rubber, s2_deposits.js).
ServerEvents.recipes(event => {
    event.shaped(Item.of('create:belt_connector', 2), [
        'AAA',
        'AAA'
    ], {
        A: 'cmpveins:rubber'
    }).id('cmp:crafting/belt_connector')
})
