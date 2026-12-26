// The game's own lessons for beginners are off: "Move with W, A, S and D", after five minutes "Find a tree. Punch it to collect wood". They slide in at the
// top right, over the end of the bar with the next step of the first evening (server_scripts/next_step.js), and stay until it is done.
ClientEvents.loggedIn(event => {
    try {
        Java.loadClass('net.minecraft.client.Minecraft').getInstance().getTutorial().setStep(Java.loadClass('net.minecraft.client.tutorial.TutorialSteps').NONE)
    } catch (error) { console.warn('The lessons for beginners stay on: ' + error) }
})
