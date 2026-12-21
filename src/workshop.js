// One independent local document per workshop. A remote guest never inherits the host's document.
const roles={mod:"Moderation",po:"Product Owner",dev:"Entwicklung",watch:"Beobachtung"};
const examples=()=>({id:uid(),sample:true,title:"Erste Story",body:"Nennt Ziel, Nutzen und offene Fragen. Unter „+ Story“ legt ihr die nächste Aufgabe an.",done:false,result:""});
const newRound=(item,no=1)=>({id:uid(),item,no,stage:"hidden",pledges:{},answers:{},at:Date.now(),waiting:[]});
function freshSession(title="Mein Workshop"){
  const host={id:uid(),name:"Ich",role:"dev",voter:true,active:true};
  const item=examples();
  return {version:1,id:uid(),rev:0,title,at:Date.now(),members:[host],stories:[item],round:newRound(item.id),log:[],events:[],posts:[],
    weeks:2,clock:timebox("Daily",900,"daily"),agenda:[],auto:false,deck:defaultDeck(),roundSecs:180};
}
const newVault=s=>({key:network.newCode(),host:s.members[0].id,keys:{},hands:{},manual:[],away:[],stamp:0});
let session,secret,sessionKey,own,room=null,roleMode="local",tab="clock",notice="",chosen=null,ownDraft=null,collectTimer,hosted=null,roomNote="",tabFlag=uid(),opening=null;
const local=()=>roleMode!=="guest";
const online=()=>room&&!room.disabled;
const synced=()=>local()||!!room?.ready;
const current=()=>session.stories.find(y=>y.id===session.round.item);
const findMember=id=>session.members.find(x=>x.id===id);
const actor=()=>findMember(own);
const voters=()=>session.members.filter(x=>x.voter&&(x.active||session.round.pledges[x.id]));
const ballotKey=(round,id)=>"hand:"+round.id+":"+id;
function sessionIds(){
  const keys=[],prefix=APP.slug+":work:";
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(prefix))keys.push(k.slice(prefix.length))}}catch{}
  return keys;
}
function listWork(){
  return sessionIds().map(k=>getLocal("work:"+k)).filter(w=>w?.session?.version===1).sort((a,b)=>b.session.at-a.session.at);
}
function restoreWorkshop(w){
  if(w?.session?.version===1){
    session=w.session;secret=w.secret;
    for(const m of session.members)m.active=m.id===secret.host||m.table===true;
    if(session.round.stage==="collect"){
      session.round.stage="hidden";session.round.waiting=[];session.round.answers={};
    }
  }else{session=freshSession();secret=newVault(session)}
  own=secret.host;sessionKey=session.id;roleMode="local";
  chosen=getLocal(ballotKey(session.round,own),null,true)||secret.hands[own]||null;
  roomNote="";setLocal("current",session.id);
}
function persist(){
  if(!local())return;
  const previous=getLocal("work:"+session.id);
  if(previous&&previous.session.rev>session.rev&&previous.tab!==tabFlag){
    session.id=uid();sessionKey=session.id;session.title=clean(session.title,61)+" · lokale Kopie";
    setLocal("current",session.id);
    toast("Ein anderer Tab hat den Workshop geändert. Deine Arbeit liegt in einer eigenen Kopie.",6000);
  }
  session.rev++;session.at=Date.now();
  const ok=setLocal("work:"+session.id,{session,secret,tab:tabFlag});
  show("saveIssue",!ok);if(!ok)say("saveIssue","Kein Platz zum Sichern. Protokoll herunterladen und Speicher prüfen.");
}
function publish(draw=true){
  if(!local())return;
  persist();
  if(online())room.broadcast({op:"state",data:session});
  if(draw)refreshPage();
}
function updateTabs(pane=tab){
  tab=pane;
  for(const [id,x] of [["timerView","clock"],["pokerView","poker"],["resultView","results"]])show(id,pane===x);
  $$("#sections button").forEach(b=>b.setAttribute("aria-current",b.dataset.pane===pane?"page":"false"));
  renderNow();
}
function refreshPage(){
  say("workTitle",session.title);
  say("netIndicator",roomNote||(online()?"Verbindung wird aufgebaut …":"Lokal auf diesem Gerät"));
  say("who",(local()&&roleMode==="local"?"Team":local()?"Leitung":"Gruppe")+" · "+session.members.filter(m=>m.active).length);
  say("roomBtn",roleMode==="guest"?"Verlassen":online()?"Raum verwalten":"Team einladen");
  show("joinBtn",!online()&&local());show("openWork",local());
  renderPresets();renderAgenda();renderPoker();renderLog();updateTabs();updateSound();refreshRequests();
}
function goTo(pane){updateTabs(pane);window.scrollTo({top:0,behavior:"instant"})}
function openWork(){
  if(!local())return;
  const all=listWork();
  modal("Sitzungen",`<form id="rename" class="stack tight">
    <label>Name dieser Sitzung<input type="text" maxlength="70" id="renameText" value="${esc(session.title)}" required></label>
    <div class="row"><button class="primary">Umbenennen</button>${online()?"":'<button type="button" class="soft" id="makeWork">Neue Sitzung</button>'}</div>
    </form>
    ${online()?'<p class="notice">Beende den Online-Raum vor einem Wechsel.</p>':""}
    <div id="allWork" class="stack tight">${all.map(({session:s})=>`<article class="local-card stack tight"><h3>${esc(s.title)}</h3>
      <p class="note">${dateText(s.at)} · ${s.stories.length} ${s.stories.length===1?"Story":"Storys"} · ${s.log.length} ${s.log.length===1?"Runde":"Runden"}</p>
      ${s.id===session.id?'<div class="line"><strong>Aktiv</strong><button data-w="copy" data-key="'+s.id+'">Sicherung herunterladen</button></div>':online()?"":'<div class="row"><button data-w="open" data-key="'+s.id+'">Öffnen</button><button data-w="delete" data-key="'+s.id+'" class="danger">Löschen</button></div>'}
      </article>`).join("")}</div>
    <p class="note">Eine Sicherung enthält nur bereits offene Schätzungen. Verdeckte Karten und Zugangsdaten bleiben auf diesem Gerät.</p>
    ${online()?"":'<label>Gesicherte Sitzung als neue Kopie öffnen<input type="file" id="workFile" accept=".json,application/json"></label>'}`);
  on("rename","submit",e=>{e.preventDefault();const title=clean(textOf("renameText"),70);if(!title)return toast("Gib der Sitzung einen Namen.");session.title=title;dismiss();publish()});
  delegate("allWork","w",(a,b)=>{
    const rec=all.find(w=>w.session.id===b.dataset.key);if(!rec)return;
    if(a==="copy")return exportJSON(publicBackup(),"Timer4Scrum-Sicherung");
    if(online())return;
    if(a==="delete")return confirmAction("Sitzung löschen?",rec.session.title+" wird einschließlich der lokalen Runden und Kommentare gelöscht.","Löschen",()=>{setLocal("work:"+rec.session.id,null);openWork()});
    if(a==="open"){dismiss();restoreWorkshop(rec);publish();goTo("clock")}
  });
  if($("makeWork"))click("makeWork",()=>{
    modal("Neue Sitzung",'<form id="newWorkForm" class="stack"><label>Name<input id="newWorkTitle" type="text" required maxlength="70" autofocus placeholder="Sprint 12"></label><button class="primary">Erstellen</button></form>');
    on("newWorkForm","submit",e=>{e.preventDefault();const t=clean(textOf("newWorkTitle"),70);if(!t)return toast("Name fehlt.");dismiss();restoreWorkshop();session.title=t;publish();goTo("clock")});
  });
  if($("workFile"))on("workFile","change",async()=>{
    const f=$("workFile").files[0];if(!f||f.size>3000000)return toast("Ungültige Sicherung.");
    try{
      const data=JSON.parse(await f.text());
      if(data.format!=="timer4scrum-1")throw Error();
      const s=parseSession(data.data);
      s.id=uid();s.rev=0;s.title=clean(s.title,56)+" · Import";s.clock.deadline=0;s.clock.phase="paused";
      s.round=newRound(s.round.item,s.round.no);
      s.members=[{...s.members[0],id:uid(),table:false,active:true}];s.members[0].name="Ich";
      dismiss();restoreWorkshop({session:s,secret:newVault(s)});publish();goTo("poker");
    }catch{toast("Die Datei ist keine gültige Timer4Scrum-Sicherung. Dein Workshop bleibt unverändert.")}
  });
}
function publicBackup(){
  const clone=structuredClone(session);
  clone.round=newRound(clone.round.item,clone.round.no);clone.clock.left=Math.max(0,clockValue());clone.clock.deadline=0;clone.clock.phase="paused";
  return {format:"timer4scrum-1",data:clone};
}
function parseSession(data){
  const valid=(v)=>{if(!v)throw Error("Ungültige Raumdaten.")};
  valid(data&&data.version===1&&validId(data.id)&&clean(data.title)&&Array.isArray(data.members)&&data.members.length>0&&data.members.length<=30);
  valid(data.members.every(m=>validId(m.id)&&clean(m.name)&&Object.hasOwn(roles,m.role)));
  valid(Array.isArray(data.stories)&&data.stories.length>0&&data.stories.length<=400&&data.stories.every(s=>validId(s.id)&&clean(s.title)));
  valid(data.round&&validId(data.round.id)&&data.stories.some(x=>x.id===data.round.item));
  valid(["hidden","collect","shown"].includes(data.round.stage)&&Object.keys(data.round.answers).every(validId)&&Object.keys(data.round.pledges).every(validId)&&Array.isArray(data.round.waiting));
  valid(data.deck&&validDeck(data.deck)&&Number.isInteger(data.weeks)&&data.weeks>=1&&data.weeks<=6);
  valid(data.clock&&Number.isFinite(data.clock.left)&&Number.isFinite(data.clock.deadline)&&Number.isFinite(data.clock.base)&&clean(data.clock.label)&&Number.isInteger(data.roundSecs)&&data.roundSecs>0&&data.roundSecs<=86400&&Number.isInteger(data.round.no));
  valid(Array.isArray(data.agenda)&&data.agenda.length<101&&data.agenda.every(a=>validId(a.id)&&clean(a.title)&&Number.isInteger(a.seconds)&&a.seconds>0&&a.seconds<=86400));
  valid(Array.isArray(data.log)&&data.log.length<=800&&data.log.every(h=>validId(h.id)&&Number.isInteger(h.no)&&clean(h.title)&&Array.isArray(h.answers)&&h.answers.every(a=>clean(a.name)&&clean(a.value))));
  valid(Array.isArray(data.posts)&&data.posts.every(x=>validId(x.story)&&clean(x.name)&&clean(x.text,480)));
  valid(Array.isArray(data.events)&&data.events.every(x=>clean(x.label)));
  return data;
}
