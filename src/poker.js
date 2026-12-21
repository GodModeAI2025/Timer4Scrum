let voting=false,handView=false,lastDeck="";
function protectCards(go){
  if(session.round.stage!=="shown"&&Object.keys(session.round.pledges).length)
    return confirmAction("Verdeckte Runde beenden?","Die aktuelle Schätzung wird verworfen. Aufgedeckte Runden bleiben im Protokoll.","Neue Runde",go);
  go();
}
function changeRound(item,no=1){
  if(!local())return;
  clearTimeout(collectTimer);
  const old=session.round;
  setLocal(ballotKey(old,own),null,true);chosen=null;secret.hands={};
  if(session.clock.kind==="poker"&&session.clock.phase!=="ready"){
    logTime();session.clock=timebox("Schätzung",session.roundSecs,"poker");
  }
  session.round=newRound(item,no);$("question").value="";tab="poker";publish();goTo("poker");
}
function saveStory(s){
  if(!local())return;
  modal(s?"Story bearbeiten":"Story hinzufügen",`<form id="storyForm" class="stack">
    <label>Titel<input id="line" type="text" required autofocus maxlength="140" value="${esc(s?.title)}" placeholder="Als Gast möchte ich …"></label>
    <label>Kontext und Akzeptanzkriterien<textarea id="body" maxlength="3000" rows="6">${esc(s?.body)}</textarea></label>
    ${s?"":'<label class="check"><input type="checkbox" id="startStory" checked> Gleich am Tisch besprechen</label>'}
    <button class="primary">${s?"Speichern":"Hinzufügen"}</button></form>
    ${s&&session.stories.length>1?'<button id="removeStory" class="danger">Aus der Liste entfernen</button>':""}`);
  on("storyForm","submit",e=>{
    e.preventDefault();const title=clean(textOf("line"),140),body=clean(textOf("body"),3000),pick=!!$("startStory")?.checked;
    if(!title)return toast("Titel fehlt.");
    if(!s&&session.stories.length>=400)return toast("Die Sitzung enthält bereits 400 Storys.");
    dismiss();
    const update=()=>{
      if(s){Object.assign(s,{title,body,sample:false});if(s.id===session.round.item)return changeRound(s.id,session.round.no+1)}
      else{
        const entry={id:uid(),title,body,done:false,result:""};
        if(session.stories.length===1&&session.stories[0].sample===true&&session.log.length===0&&pick)session.stories=[];
        session.stories.push(entry);
        if(pick)return changeRound(entry.id);
      }
      publish();
    };
    if(pick||s?.id===session.round.item)protectCards(update);else update();
  });
  if($("removeStory"))click("removeStory",()=>confirmAction("Story entfernen?",s.title+" wird aus der Liste entfernt. Verdeckte Stimmen der Story entfallen. Aufgedeckte Ergebnisse bleiben im Protokoll.","Entfernen",()=>{
    if(session.stories.length<=1)return;
    session.stories=session.stories.filter(e=>e.id!==s.id);
    if(session.round.item===s.id)changeRound(session.stories[0].id);else publish();
  }));
}
function storyList(){
  modal("Storys",`<div class="stack tight" id="stories">${session.stories.map((s,i)=>`<article class="local-card stack tight"><h3>${i+1}. ${esc(s.title)}</h3>
    <p class="note">${esc(s.body)}</p><div class="row"><strong>${s.done?"Konsens · "+esc(s.result):s.id===session.round.item?"Am Tisch":"Offen"}</strong>
    ${local()?`${s.id!==session.round.item?'<button data-story="select" data-i="'+i+'">Auswählen</button>':""}
    <button data-story="edit" data-i="${i}">Bearbeiten</button>
    <button data-story="up" data-i="${i}" aria-label="Story ${i+1} höher" ${!i?"disabled":""}>↑</button>
    <button data-story="down" data-i="${i}" aria-label="Story ${i+1} tiefer" ${i===session.stories.length-1?"disabled":""}>↓</button>`:""}</div></article>`).join("")}</div>
    ${local()?'<button id="newStory" class="primary">+ Story</button><details><summary>Mehrere Storys anlegen</summary><div class="stack"><label>Ein Titel je Zeile<textarea id="moreTitles" maxlength="20000"></textarea></label><button id="appendTitles">Anhängen</button></div></details>':""}`);
  if(!local())return;
  click("newStory",()=>saveStory());
  click("appendTitles",()=>{
    const entries=textOf("moreTitles").split(/\r?\n/).map(x=>clean(x,140)).filter(Boolean);
    if(!entries.length||entries.length+session.stories.length>400)return toast("Ergänze Titel bis zur Grenze von 400 Storys.");
    entries.forEach(title=>session.stories.push({id:uid(),title,body:"",done:false,result:""}));publish();storyList();
  });
  delegate("stories","story",(what,b)=>{
    const i=+b.dataset.i,s=session.stories[i];
    if(what==="edit")return saveStory(s);
    if(what==="select"){dismiss();return protectCards(()=>changeRound(s.id))}
    const j=i+(what==="up"?-1:1);session.stories.splice(j,0,...session.stories.splice(i,1));publish();storyList();$("stories").children[j]?.querySelector("button")?.focus();
  });
}
async function commitment(id,round,v,salt){
  const payload=new TextEncoder().encode(JSON.stringify(["Timer4Scrum",round,id,v,salt]));
  const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",payload));
  return [...bytes].map(x=>x.toString(16).padStart(2,"0")).join("");
}
async function chooseCard(n,person=own){
  const round=session.round,c=session.deck.cards[n];
  if(voting||!synced()||!c||round.stage!=="hidden"||!findMember(person)?.voter)return;
  if(!isSecureContext||!crypto.subtle)return toast("Karten brauchen einen geschützten Browserkontext. Öffne die HTTPS-Ansicht.");
  voting=true;
  try{
    const salt=uid(),token=await commitment(person,round.id,c.v,salt);
    if(session.round.id!==round.id||!synced()||session.round.stage!=="hidden")return;
    const hand={id:round.id,v:c.v,salt,token};
    if(person===own){chosen=hand;setLocal(ballotKey(round,own),hand,true)}
    if(local()){
      secret.hands[person]=hand;commitVote(person,{id:round.id,token});
      if(person!==own){dismiss();toast("Verdeckt gewählt. Gerät zurückgeben.")}
    }else{
      if(!room.send({op:"pledge",id:round.id,token}))toast("Verbindung unterbrochen. Versuche es erneut.");
      renderPoker();
    }
  }finally{voting=false}
}
function commitVote(person,x){
  const r=session.round,m=findMember(person);
  if(!m?.active||!m.voter||r.stage!=="hidden"||x.id!==r.id||typeof x.token!=="string"||!/^[a-f0-9]{64}$/.test(x.token))return;
  r.pledges[person]=x.token;publish();
}
function retract(id=own){
  if(!local())return room?.send({op:"retract",id:session.round.id});
  if(session.round.stage!=="hidden")return;
  delete session.round.pledges[id];delete secret.hands[id];
  if(id===own){chosen=null;setLocal(ballotKey(session.round,id),null,true)}
  publish();
}
function reveal(){
  if(!local()||session.round.stage!=="hidden")return;
  const r=session.round,waiting=voters().filter(m=>r.pledges[m.id]);
  if(!waiting.length)return toast("Warte auf die erste Karte.");
  const open=()=>{
    if(r!==session.round||r.stage!=="hidden")return;
    const available=voters().filter(m=>r.pledges[m.id]);
    if(available.some(m=>!m.active))return toast("Eine Karte ist offline. Warte auf die Rückkehr oder entferne die Karte in der Teamliste.");
    r.stage="collect";r.waiting=available.map(m=>m.id);r.answers={};
    secret.reveals={};publish();
    clearTimeout(collectTimer);collectTimer=setTimeout(()=>abortReveal("Eine Antwort fehlt. Alle Karten bleiben verdeckt."),16000);
    for(const id of r.waiting){
      if(secret.hands[id])verifyHand(id,secret.hands[id]);
    }
  };
  if(waiting.length<voters().length)return confirmAction("Mit den vorliegenden Stimmen aufdecken?",(voters().length-waiting.length)+" ausstehend. Die übrigen Personen können in der nächsten Runde mitmachen.","Jetzt aufdecken",open,false);
  open();
}
function releaseMyHand(){
  const s=session.round;
  if(!room||local()||s.stage!=="collect"||!s.waiting.includes(own)||!room.ready)return;
  const hand=chosen||getLocal(ballotKey(s,own),null,true);
  if(hand?.id===s.id&&hand.token===s.pledges[own])room.send({op:"show",...hand});
  else room.send({op:"missing",id:s.id});
}
function abortReveal(text){
  if(!local()||session.round.stage!=="collect")return;
  clearTimeout(collectTimer);session.round.stage="hidden";session.round.waiting=[];secret.reveals={};publish();toast(text);
}
async function verifyHand(person,x){
  const r=session.round;
  if(!local()||r.stage!=="collect"||!r.waiting.includes(person)||r.id!==x.id||!validId(x.salt)||!session.deck.cards.some(c=>c.v===x.v))return;
  const token=await commitment(person,r.id,x.v,x.salt);
  if(session.round!==r||r.stage!=="collect")return;
  if(token!==r.pledges[person])return abortReveal("Eine Karte stimmt nicht mit der verdeckten Wahl überein.");
  secret.reveals[person]=x.v;
  if(!r.waiting.every(id=>secret.reveals[id]!==undefined))return;
  clearTimeout(collectTimer);r.stage="shown";r.answers=secret.reveals;secret.reveals={};
  session.log.unshift({id:r.id,no:r.no,story:r.item,title:current().title,at:Date.now(),set:session.deck.name,
    answers:r.waiting.map(id=>({name:findMember(id)?.name||"Person",value:r.answers[id]})),result:""});
  session.log.length=Math.min(800,session.log.length);
  if(session.clock.kind==="poker"&&session.clock.phase==="running"){
    session.clock.left=clockValue();session.clock.phase="paused";session.clock.deadline=0;
  }
  publish();chime();
}
function openHandOff(m){
  if(!m?.table||session.round.stage!=="hidden")return;
  $("ownDeck").style.visibility="hidden";$("voted").style.visibility="hidden";
  const revealOwn=()=>{$("ownDeck").style.visibility="";$("voted").style.visibility=""};
  modal("Gerät weitergeben",`<p>Jetzt ist ${esc(m.name)} an der Reihe. Alle anderen schauen weg.</p><button id="myTurn" class="primary">Ich bin ${esc(m.name)}</button>`,{leave:revealOwn});
  click("myTurn",()=>{
    modal("Deine Wahl · "+m.name,`<p>${esc(current().title)}</p><div class="row center" id="secretPick">${session.deck.cards.map((c,i)=>cardHTML(c,i)).join("")}</div><p class="note">Beim Antippen wird die Karte verdeckt und das Fenster geschlossen.</p>`,{leave:revealOwn});
    $("ownDeck").style.visibility="hidden";$("voted").style.visibility="hidden";
    delegate("secretPick","pick",n=>chooseCard(+n,m.id));
  });
}
function discuss(){
  const r=session.round,counts=new Map(),values=Object.values(r.answers);
  for(const s of values)counts.set(s,(counts.get(s)||0)+1);
  const keys=session.deck.cards.map(c=>c.v).filter(v=>counts.has(v));
  const order=keys.filter(v=>!Object.hasOwn(specials,v));
  const group=v=>session.members.filter(m=>r.answers[m.id]===v).map(m=>esc(m.name)).join(", ");
  const lines=keys.filter(v=>Object.hasOwn(specials,v)).map(v=>`<p>${esc(v)} · ${specials[v]} · ${group(v)}</p>`);
  return `<div class="row center chip-list">${keys.map(k=>'<span class="tag">'+esc(k)+" × "+counts.get(k)+'</span>').join("")}</div>
    ${order.length>1?`<h3>Was erklärt den Abstand?</h3><p>${group(order[0])} mit ${esc(order[0])} und ${group(order.at(-1))} mit ${esc(order.at(-1))} nennen je eine Annahme oder ein Risiko.</p>`:
      order.length===1?`<h3>${keys.length===1?(values.length===1?"Einzelwert":"Einstimmig"):"Gemeinsamer Zahlen- oder Größenwert"} · ${esc(order[0])}</h3>`:""}
    ${lines.join("")}${current().done?'<p>Konsens festgehalten · '+esc(current().result)+'</p>':""}`;
}
function decide(){
  const r=session.round;if(!local()||r.stage!=="shown")return;
  const candidate=[...new Set(Object.values(r.answers))];
  const options=session.deck.cards.map(c=>c.v).filter(v=>!Object.hasOwn(specials,v));
  if(!options.length)return toast("Dieses Set enthält nur Sonderkarten. Nutze eine neue Runde mit Größen oder Zahlen.");
  modal("Konsens festhalten",`<form id="decision" class="stack"><p>${esc(current().title)}</p>
    <label>Vereinbarter Wert<select id="decisionValue" required>${opts([["","Gemeinsam wählen"],...options],candidate.length===1?candidate[0]:"")}</select></label>
    <label>Begründung oder Restannahme<textarea id="reason" maxlength="500"></textarea></label>
    <button class="primary">Festhalten</button></form>`);
  on("decision","submit",e=>{
    e.preventDefault();if(session.round!==r)return dismiss();
    const result=$("decisionValue").value;if(!options.includes(result))return;
    Object.assign(current(),{result,done:true});
    const rec=session.log.find(h=>h.id===r.id);if(rec){rec.result=result;rec.note=textOf("reason")}
    dismiss();publish();toast("Konsens festgehalten.");
  });
}
function renderPoker(){
  const r=session.round,item=current(),v=voters(),count=v.filter(m=>r.pledges[m.id]).length,me=actor();
  if(!item)return;
  say("storyTitle",item.title);say("storyText",item.body||"");
  say("roundTitle","Story "+(session.stories.indexOf(item)+1)+" von "+session.stories.length+" · Runde "+r.no);
  say("roundState",r.stage==="collect"?"Karten werden geprüft":r.stage==="shown"?"Aufgedeckt":count+" von "+v.length+" gewählt");
  show("writeStory",local());say("cards",session.deck.name);show("deckPanel",r.stage!=="shown");
  const flags=local()?"":"disabled";
  keepFocus("seats",()=>html("seats",session.members.filter(m=>m.active||r.pledges[m.id]||r.answers[m.id]).map((m,i)=>{
    const face=r.stage==="shown"?session.deck.cards.find(c=>c.v===r.answers[m.id]):null;
    const played=!!r.pledges[m.id];
    const action=local()&&m.table&&r.stage==="hidden"&&m.voter?`<button data-seat="${m.id}" class="quiet" style="background:white;color:#23245a" data-focus="seat-${i}">Für ${esc(m.name)} wählen</button>`:"";
    return `<div class="seat" role="listitem">
      ${face?cardHTML(face):played?'<div class="backcard" aria-hidden="true"><span>'+icon("check")+'</span></div>':
        '<div class="empty-card">'+(m.voter?"—":icon("team",24))+'</div>'}
      <strong>${esc(m.name)}${m.id===own?" · du":""}</strong>
      <small>${!m.active?"Offline":!m.voter?esc(roles[m.role]):played?r.stage==="shown"?"Gezeigt":"Verdeckt":"Wählt"}</small>${action}</div>`;
  }).join("")));
  html("summary",r.stage==="shown"?discuss():"");
  const next=session.stories.find(s=>!s.done&&s.id!==r.item);
  let actions="";
  if(local()){
    actions=r.stage==="hidden"?`<button class="primary" data-op="reveal" data-focus="reveal" ${count?"":"disabled"}>Alle aufdecken</button>
      ${count?'<button data-op="retry">Neu wählen</button>':""}<button data-op="local">Vor Ort mitspielen</button>`:r.stage==="collect"?'<button data-op="halt">Aufdecken abbrechen</button>':
      `<button class="primary" data-op="decide">${item.done?"Konsens bearbeiten":"Konsens festhalten"}</button><button data-op="retry">Noch mal schätzen</button>${next?'<button data-op="next">Nächste Story</button>':""}`;
  }else if(r.stage==="hidden")actions="<span>Die Moderation deckt alle Karten zusammen auf.</span>";
  keepFocus("pokerActions",()=>html("pokerActions",actions));
  const can=me?.voter&&synced()&&r.stage==="hidden";
  if(chosen?.id!==r.id)chosen=null;
  say("yourDeck",can?"Deine Karten":me?.voter?"Schätzung":"Du moderierst oder beobachtest");
  say("changeRole",me?.voter?"Rolle ändern":"Mitschätzen");
  show("changeRole",synced()&&r.stage==="hidden"&&(local()||me?.role==="dev"));
  keepFocus("ownDeck",()=>html("ownDeck",can?session.deck.cards.map((c,i)=>cardHTML(c,i,chosen?.v)).join("")+(r.pledges[own]?'<button class="text-btn" data-op="retract">Zurücknehmen</button>':""):""));
  show("ownDeck",can);
  say("voted",!synced()?"Warte auf deine Verbindung.":r.stage==="collect"?"Die Karten werden gemeinsam aufgedeckt.":!me?.voter?"Du siehst die Teilnahme, bis die Karten aufgedeckt werden.":
    chosen?(r.pledges[own]===chosen.token?"Deine Karte "+chosen.v+" ist verdeckt bestätigt.":"Wahl wird übertragen …"):
    r.pledges[own]?"Der Wert liegt auf deinem ursprünglichen Gerät. Wähle hier erneut.":"Eine Karte antippen. Du kannst sie bis zum Aufdecken ändern. Sonderkarten stehen für Unklarheit, zu großen Umfang oder Pause.");
  html("thread",session.posts.filter(p=>p.story===r.item).map(p=>'<div class="answer-line"><b>'+esc(p.name)+'</b> · '+esc(p.text)+'</div>').join(""));
  $("ask").querySelector("button").disabled=!synced();
  if(!local()&&r.stage==="collect"&&lastDeck!==r.id){lastDeck=r.id;releaseMyHand()}
  if(r.stage==="hidden")lastDeck="";
}
function renderLog(){
  const done=session.stories.filter(s=>s.done),numeric=done.filter(s=>/^\d+(?:[.,]\d+)?$/.test(s.result));
  const total=numeric.reduce((s,n)=>s+Number(n.result.replace(",",".")),0);
  html("resultTop",[["Storys mit Konsens",done.length+" / "+session.stories.length],["Aufgedeckte Runden",session.log.length],["Summe der Zahlenwerte",total.toLocaleString("de")]].map(([k,v])=>'<div class="statBox"><span class="dim small">'+k+'</span><b>'+v+'</b></div>').join(""));
  const expanded=new Set($$("#results details[open]").map(d=>d.dataset.id));
  const entries=session.log.map((h,i)=>`<details data-id="${h.id}" class="entryDetail" ${expanded.has(h.id)||i===0&&!expanded.size?"open":""}>
    <summary>${esc(h.title)} · Runde ${Number(h.no)}${h.result?" · "+esc(h.result):""}</summary>
    <div class="stack tight"><p class="note">${dateText(h.at)} · ${esc(h.set)}</p>
    <div class="chip-list">${h.answers.map(a=>'<span class="tag">'+esc(a.name)+" · "+esc(a.value)+'</span>').join("")}</div>
    ${h.note?'<p>'+esc(h.note)+'</p>':""}</div></details>`);
  if(!entries.length)entries.push('<p class="note">Nach dem ersten Aufdecken stehen die Karten und später der Konsens hier.</p>');
  if(session.events.length)entries.push('<h3>Abgeschlossene Zeitfenster</h3>'+session.events.map(ev=>'<p>'+esc(ev.label)+" · "+readableTime(ev.used/1000)+" von "+readableTime(ev.base/1000)+" · "+dateText(ev.ended)+'</p>').join(""));
  html("results",entries.join(""));
}
function publicLog(){
  return {sitzung:session.title,zeit:new Date().toISOString(),stories:session.stories.map(({title,body,done,result})=>({title,body,done,result})),runden:session.log,zeiten:session.events,fragen:session.posts};
}
function addQuestion(person,text){
  const m=findMember(person),body=clean(text,480);if(!body||!m?.active)return;
  session.posts.push({story:session.round.item,name:m.name,text:body,at:Date.now()});session.posts=session.posts.slice(-250);publish();
}
function pokerAction(what){
  if(what==="retract"){chosen=null;setLocal(ballotKey(session.round,own),null,true);return retract()}
  if(!local())return;
  if(what==="reveal")reveal();
  if(what==="halt")abortReveal("Die Karten bleiben verdeckt.");
  if(what==="retry")protectCards(()=>changeRound(session.round.item,session.round.no+1));
  if(what==="next"){const next=session.stories.find(s=>!s.done&&s.id!==session.round.item);if(next)changeRound(next.id)}
  if(what==="decide")decide();
  if(what==="local")tableMember();
}
function setupPoker(){
  click("cards",editDeck);click("chooseStory",storyList);click("writeStory",()=>saveStory());
  delegate("ownDeck","pick",n=>chooseCard(+n));delegate("ownDeck","op",pokerAction);delegate("pokerActions","op",pokerAction);
  delegate("seats","seat",id=>openHandOff(findMember(id)));
  click("changeRole",()=>editMember(own));
  on("ask","submit",e=>{
    e.preventDefault();const text=textOf("question");if(!text||!synced())return;
    if(local())addQuestion(own,text);else room.send({op:"question",text,round:session.round.id});$("question").value="";
  });
  click("saveResult",()=>exportJSON(publicLog(),"Timer4Scrum-Ergebnisse"));
  click("saveCSV",()=>{
    const rows=[["Story","Runde","Set","Person","Karte","Konsens","Notiz","Datum"]];
    for(const h of session.log)for(const a of h.answers)rows.push([h.title,h.no,h.set,a.name,a.value,h.result,h.note||"",dateText(h.at)]);
    for(const s of session.stories)if(!session.log.some(h=>h.story===s.id))rows.push([s.title,"","","","",s.result||"","",""]);
    download(csv(rows),"Timer4Scrum-Ergebnisse.csv","text/csv;charset=utf-8");
  });click("paper",()=>window.print());
}
