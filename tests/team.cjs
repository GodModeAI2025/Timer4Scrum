// Separate profiles and actual data channels. Opt in to external test signalling using --live.
"use strict"
const {browser,page,assert,test,layout,download,opt,save,qr}=require("./labor.cjs")
const wait=(p,s,v)=>p.waitForFunction(([s,v])=>document.querySelector(s)?.textContent.includes(v),[s,v],{timeout:17000})
const init=c=>c.addInitScript(()=>{
 window.envelopes=[]
 if(!window.RTCDataChannel)return
 const send=RTCDataChannel.prototype.send
 RTCDataChannel.prototype.send=function(data){
   if(typeof data==="string"){
     const {op,v,salt,token,id,data:state}=JSON.parse(data)
     if(op==="pledge"||op==="show")window.envelopes.push({op,value:v!==undefined,salt:salt!==undefined,token:token?.length,id:!!id})
     if(op==="state"&&state?.round?.stage==="hidden")window.envelopes.push({op,hidden:Object.keys(state.round.pledges).length,visible:Object.keys(state.round.answers).length})
   }
   return send.call(this,data)
 }
})
test(async()=>{
 const b=await browser(),other=opt("mixed")?await browser(opt("webkit")?"chromium":"webkit"):b
 const h=await page(b,1270,"",init)
 await h.click('[data-pane=poker]')
 await h.click("#writeStory");await h.fill("#line","Test-Runde");await h.click("#storyForm .primary")
 await h.click("#roomBtn");await h.fill("#name","Moderation")
 if(opt("relay")){await h.click(".connection summary");await h.check("#useRelay")}
 await layout(h,"starten")
 await h.click("#startRoom .primary");await h.waitForSelector("#inviteCode",{timeout:35000})
 const link=await h.inputValue("#inviteUrl"),fragment=new URL(link).hash
 await qr(h);await h.keyboard.press("Escape")
 await h.click("#roomBtn");await h.click("#inviteAgain")
 assert.ok(link===await h.inputValue("#inviteUrl"));await h.keyboard.press("Escape")
 const come=async(name,role,width,inv=true)=>{
   const p=await page(other,width,inv?fragment:"",init)
   if(!inv){await p.click("#joinBtn");await p.fill("#joinCode","Falsch");await p.fill("#name",name);await p.click("#startRoom .primary");await wait(p,"#entryError","Raumcode");await p.fill("#joinCode",link)}
   else assert.ok(!new URL(p.url()).hash,"Zugang soll aus der Adresszeile verschwinden")
   await p.fill("#name",name);await p.selectOption("#askRole",role)
   await p.click("#startRoom .primary");await h.waitForSelector("[data-allow]",{timeout:38000})
   await wait(h,"#waiting",name)
   assert.doesNotMatch(await p.innerText("body"),/Test-Runde/)
   return p
 }
 const decline=await come("Noch nicht","watch",320,false)
 await h.click("[data-deny]");await wait(decline,"#roomBtn","Team einladen")
 await decline.context().close()
 const admit=async(name,role,width)=>{
   const p=await come(name,role,width)
   await h.click("[data-allow]");await wait(p,"#netIndicator","Verbunden")
   await wait(p,"#storyTitle","Test-Runde");await p.waitForSelector("#pokerView")
   assert.ok(!await p.isVisible("#writeStory")&&!await p.isVisible("#openWork"))
   return p
 }
 const a=await admit("Person 91","dev",390)
 const d=await admit("Stimme 92","dev",1260)
 const po=await admit("Kontext","po",320)
 assert.ok(!await h.isVisible("#ownDeck")&&!await po.isVisible("#ownDeck"))
 await po.fill("#question","Wie wollen wir das prüfen?");await po.click("#ask button")
 await wait(a,"#thread","Wie wollen wir");await wait(h,"#thread","Wie wollen wir")
 await a.click("#cards");await wait(a,"#modalBody","Informationen fehlen");await a.keyboard.press("Escape")
 await h.click("#pokerStart")
 await wait(d,"#clockStatus","Läuft")
 await h.click("#pokerStart");await wait(a,"#clockStatus","Pausiert")
 const times=await Promise.all([h,a,d,po].map(p=>p.getAttribute("#clockReadout","aria-label")))
 assert.equal(new Set(times).size,1)
 await d.click("#changeRole");await d.uncheck("#memberVoter");await d.click("#roleForm .primary")
 await wait(h,"#roundState","0 von 1")
 await d.click("#changeRole");await d.check("#memberVoter");await d.click("#roleForm .primary")
 await wait(h,"#roundState","0 von 2")
 const pick=(p,i)=>p.click('#ownDeck [data-pick="'+i+'"]')
 await pick(a,3);await wait(a,"#voted","Karte 3 ist");await pick(a,4)
 await wait(a,"#voted","Karte 5 ist")
 await pick(d,6)
 await wait(h,"#roundState","2 von 2")
 await layout(a,"gast")
 await layout(h,"moderation")
 for(const p of [h,a,d,po]){
   await wait(p,"#roundState","2 von 2")
   assert.equal(await p.locator("#seats .backcard").count(),2)
   assert.equal(await p.locator("#seats .card").count(),0)
 }
 if(!opt("relay")){
   const e=await a.evaluate(()=>envelopes.filter(x=>x.op==="pledge"))
   assert.equal(e.length,2)
   assert.ok(e.every(x=>!x.value&&!x.salt&&x.token===64))
   const f=await h.evaluate(()=>envelopes.filter(x=>x.op==="state"&&x.hidden))
   assert.ok(f.length>1&&f.every(x=>!x.visible))
   save("wahlen.json",{gast:e,versand:f})
 }
 await h.click("[data-op=reveal]")
 for(const p of [h,a,d,po]){
   await wait(p,"#roundState","Aufgedeckt");assert.deepEqual(await p.locator("#seats .card").allTextContents(),["5","13"])
 }
 await h.click("[data-op=retry]")
 await wait(a,"#roundState","0 von 2")
 await pick(a,4);await pick(d,4);await wait(h,"#roundState","2 von 2")
 await h.click("[data-op=reveal]");await wait(po,"#summary","Einstimmig")
 await h.click("[data-op=decide]");await h.fill("#reason","Nach Rücksprache");await h.click("#decision button")
 await wait(po,"#summary","Konsens")
 const data=[]
 for(const [i,p]of [h,po].entries()){
   await p.click("[data-pane=results]")
   data.push((await download(p,"#saveResult","runden"+i+".json")).json())
 }
 assert.deepEqual(data[0].runden,data[1].runden)
 assert.equal(data[0].runden[0].result,"5")
 assert.equal(data[0].runden[0].answers.length,2)
 await po.click("#roomBtn");await po.click("#modalYes");await wait(po,"#roomBtn","Team einladen")
 await h.click("#roomBtn");await h.click("#gotoTeam")
 await h.locator("#teamRows article").filter({hasText:"Person 91"}).locator("button").click()
 await h.click("#removeSeat");await h.click("#modalYes")
 await wait(a,"#roomBtn","Team einladen")
 await h.click("#roomBtn");await h.click("#closeWire");await h.click("#modalYes")
 await wait(d,"#roomBtn","Team einladen")
 await h.reload();await h.click("[data-pane=results]")
 assert.deepEqual((await download(h,"#saveResult","erneut.json")).json().runden,data[0].runden)
 save("stand.json",{times,geschätzt:data[0].runden[0].answers.length,frage:data[0].fragen.at(0)?.text})
})
