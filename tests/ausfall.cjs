// Crash the Chromium renderer, or close a WebKit page without unload handlers.
"use strict"
const {browser,page,assert,test,download,opt,save,origin}=require("./labor.cjs")
const wait=(p,s,v)=>p.waitForFunction(([s,v])=>document.querySelector(s)?.textContent.includes(v),[s,v],{timeout:25000})
async function crash(p){
 const c=p.context()
 if(!opt("webkit")){
   const client=await c.newCDPSession(p)
   const result=p.waitForEvent("crash",{timeout:7500})
   client.send("Page.crash").catch(()=>{})
   await result
 }
 await p.close({runBeforeUnload:false}).catch(()=>{})
 const next=await c.newPage();await next.goto(origin);await next.waitForSelector("#switchClock")
 return next
}
test(async()=>{
 const b=await browser()
 let h=await page(b)
 const second=await h.context().newPage()
 await second.goto(origin);await second.waitForSelector("#weeks")
 await h.click("#openWork");await h.fill("#renameText","Projekt 1");await h.click("#rename button.primary")
 await second.click("#openWork");await second.fill("#renameText","Projekt 2");await second.click("#rename button.primary")
 await wait(second,"#workTitle","lokale Kopie")
 await second.click("#openWork");assert.equal(await second.locator("#allWork article").count(),2)
 await second.locator("article").filter({hasText:"Projekt 1"}).locator("[data-w=open]").click();await second.close()
 await h.click("#switchClock");const at=Date.now()
 await h.click("[data-pane=poker]");await h.click("#writeStory");await h.fill("#line","Bleibt erhalten")
 await h.click("#storyForm .primary")
 const connect=opt("team")
 let guest,code
 if(connect){
   await h.click("#roomBtn");await h.fill("#name","Moderation");await h.check("#alsoVote");await h.click("#startRoom .primary")
   await h.waitForSelector("#inviteUrl",{timeout:16000})
   code=await h.inputValue("#inviteCode")
   guest=await page(opt("mixed")?await browser("webkit"):b,390,new URL(await h.inputValue("#inviteUrl")).hash)
   await h.keyboard.press("Escape")
   await guest.fill("#name","Stimme 92");await guest.click("#startRoom .primary")
   await h.locator("[data-allow]").click({timeout:20000})
   await guest.click('#ownDeck [data-pick="3"]');await wait(guest,"#voted","Karte 3 ist")
 }
 await h.click('#ownDeck [data-pick="4"]')
 await wait(h,"#roundState",connect?"2 von 2":"1 von 1")
 h=await crash(h)
 await wait(h,"#workTitle","Projekt 1")
 await wait(h,"#clockStatus","Läuft")
 const time=await h.innerText("#clockDigits"),[m,s]=time.split(":").map(Number)
 assert.ok(Math.abs((m*60+s)-900+(Date.now()-at)/1000)<2)
 await h.click("[data-pane=poker]");await wait(h,"#voted","Karte 5 ist")
 await wait(h,"#storyTitle","Bleibt erhalten")
 if(connect){
   assert.match(await h.innerText("#seats"),/Offline/)
   await h.click("[data-op=reveal]");await wait(h,"#toast","offline")
   await h.click("#roomBtn");assert.ok(await h.isChecked("#restore"))
   await h.click("#startRoom .primary");await h.waitForSelector("#inviteCode",{timeout:30000})
   assert.ok(code===await h.inputValue("#inviteCode"))
   await h.keyboard.press("Escape")
   await wait(h,"#who","2")
   await wait(guest,"#voted","Karte 3 ist")
 }
 await h.click("[data-op=reveal]");await wait(h,"#roundState","Aufgedeckt")
 await h.click("[data-pane=results]")
 const log=(await download(h,"#saveResult","wiederhergestellt.json")).json()
 assert.deepEqual(log.runden[0].answers.map(a=>a.value),connect?["5","3"]:["5"])
 save("ausfall.json",{unterbrechung:opt("webkit")?"Tab schließen":"Page.crash",time,codeErhalten:connect,stimmen:log.runden[0].answers})
})
