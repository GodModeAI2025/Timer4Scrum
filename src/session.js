function roleOptions(active,all=true){
  return opts(Object.entries(roles).filter(([id])=>all||id!=="mod"),active);
}
function defaultVoter(role){return role==="dev"}
function roomScreen(join=false,code=""){
  if(online()||!local())return roomManager();
  const me=actor(),hasVote=!!session.round.pledges[own];
  modal(join?"Beitreten":"Team einladen",`<form id="startRoom" class="stack">
    ${join?`<label>Code oder Einladungslink<input type="text" id="joinCode" value="${esc(code)}" required spellcheck="false" autocomplete="off"></label>`:""}
    <label>Anzeigename<input id="name" type="text" value="${esc(join?getLocal("name",""):me.name==="Ich"?"":me.name)}" required maxlength="45" autocomplete="nickname" placeholder="Dein Name"></label>
    ${join?'<label>Aufgabe im Team<select id="askRole">'+roleOptions("dev",false)+'</select></label>':
     `<label class="check"><input type="checkbox" id="alsoVote" ${hasVote?"checked":""}> Als Moderation auch schätzen</label>
     <label class="check"><input type="checkbox" id="restore" ${secret.stamp?"checked":""}> Bisherigen direkten Raumcode weiterverwenden</label>
     <p class="note">Du teilst die geöffnete Sitzung mit Storys, Kommentaren, Agenda und offenen Ergebnissen. Über den Warteraum entscheidest du, wer beitreten darf. Das Relay braucht bei jedem Start einen neuen Link.</p>`}
    <div id="routeChoice">${routePanel()}</div>
    <p class="note" id="disclosure"></p>
    <p id="entryError" class="error" role="alert"></p>
    <button class="primary" type="submit">${join?"Anfrage senden":"Raum öffnen"}</button></form>`);
  show("relayLabel",!join);
  const label=()=>{
    if(join)$("useRelay").checked=!!network.parseCode(textOf("joinCode"))?.relayId;
    say("disclosure",$("useRelay").checked?"Online über ein iroh-Relay. Ohne eigene Adresse nutzt ihr das n0-Testnetz.":"Online-Raum über PeerJS und Google STUN. Der Code bleibt vertraulich.");
  };
  if(join)on("joinCode","input",label);
  on("useRelay","change",label);label();
  on("startRoom","submit",e=>{
    e.preventDefault();
    let route;const name=clean(textOf("name"),45);
    if(!name)return say("entryError","Bitte einen Namen eingeben.");
    const reuse=!join&&$("restore").checked;
    try{route=readRoute(!join,join?textOf("joinCode"):reuse?secret.key:network.newCode())}
    catch(e){return say("entryError",safeError(e))}
    const ask=join?$("askRole").value:"mod",also=!join&&$("alsoVote").checked;
    if(!join&&hasVote&&!also)return say("entryError","Du hast eine verdeckte Stimme. Lass das Mitschätzen aktiv oder nimm zuerst die Stimme zurück.");
    activateSound();dismiss();setLocal("name",name);
    if(!join){
      if(!reuse){secret.keys={};secret.key=route.key}
      secret.stamp=Date.now();me.name=name;me.role="mod";me.voter=also;
      roleMode="host";persist();
    }else{
      hosted={session,secret,sessionKey,own,chosen,tab};roleMode="guest";chosen=null;
      session=freshSession("Warteraum");session.members=[];session.stories[0].title="Auf Freigabe warten";session.stories[0].body="";
      own="";secret=null;tab="clock";
    }
    const link=room=new Room({...route,name,ask,limit:10},{
      status:s=>{if(link===room){roomNote=s;say("netIndicator",s)}},
      ready:code=>{
        if(link!==room)return;
        statusRoom();if(!box.open)invite(code);
      },
      request:p=>{
        if(link!==room)return;
        const id=secret.keys[p.token],m=id&&findMember(id);
        if(m&&!m.active&&m.name===p.name)return grant(p,m.role,m.id);
        refreshRequests();if(document.body.classList.contains("zen"))focusTimer(false);
      },
      knock:()=>{roomNote="Die Anfrage ist angekommen. Du wartest auf Freigabe.";say("netIndicator",roomNote)},
      accept:(p,value)=>{
        if(link!==room)return;
        if(!local()){own=p.key;received(value.data,true);if(value.pane==="poker"&&room)goTo("poker")}
        else{publish();refreshRequests()}
        statusRoom();
      },
      retry:()=>{
        if(link!==room)return;
        show("sessionAlert");say("sessionAlertText","Kein Zugang. Bitte prüfe Code und Netz oder frage nach einer Relay-Einladung.");
      },
      data:receiveTeam,
      drop:p=>{
        if(link!==room)return;
        if(local()){
          const m=findMember(p.key);if(m)m.active=false;
          if(session.round.stage==="collect")abortReveal("Eine Person ist offline. Die Runde bleibt verdeckt.");
          publish();statusRoom();
        }else{roomNote="Verbindung unterbrochen. Der sichtbare Stand stammt vom letzten Empfang.";refreshPage()}
      },
      changed:()=>{if(link===room)refreshRequests()},
      ended:reason=>{if(link===room)closeRoom(reason)}
    });
    roomNote="Verbindung wird aufgebaut …";refreshPage();link.start();
  });
}
function refreshRequests(){
  const qs=local()&&online()?[...room.waiting]:[];
  show("waiting",!!qs.length);
  keepFocus("waiting",()=>html("waiting",qs.map((p,i)=>`<div class="row"><strong>${esc(p.name)} wartet</strong>
    <label class="fill"><span class="sr">Rolle für Anfrage ${i+1}</span><select id="r-${p.key}">${roleOptions(p.ask,false)}</select></label>
    <button data-allow="${p.key}" class="primary" aria-label="${esc(p.name)} zulassen · ${i+1}">Zulassen</button>
    <button data-deny="${p.key}" aria-label="${esc(p.name)} ablehnen · ${i+1}">Ablehnen</button></div>`).join("")));
}
function grant(p,role,id){
  if(!local()||!room.waiting.has(p)||role==="mod"||!Object.hasOwn(roles,role))return;
  let m=id?findMember(id):null;
  if(!m){
    if(session.members.length>=30){room.deny(p,"Höchstzahl der Personen erreicht.");return refreshRequests()}
    m={id:uid(),name:p.name,role,voter:defaultVoter(role),active:true};session.members.push(m);
  }
  m.active=true;secret.keys[p.token]=m.id;
  room.accept(p,{data:session,pane:tab},m.id);refreshRequests();
}
function received(value,first=false){
  if(local()||!online())return;
  let next;try{next=parseSession(value)}catch{return closeRoom("Die Sitzung ist ungültig. Deine lokale Arbeit bleibt erhalten.")}
  if(!next.members.some(x=>x.id===own&&x.active))return closeRoom("Dein Platz wurde beendet.");
  const old=session.round;
  if(first||session.id!==next.id||old.id!==next.round.id){
    lastDeck="";chosen=getLocal(ballotKey(next.round,own),null,true);$("question").value="";
    if(box.open)dismiss();
    if(!first||next.round.stage!=="hidden"||Object.keys(next.round.pledges).length)tab="poker";
  }
  if(old.stage!=="shown"&&next.round.stage==="shown")chime();
  session=next;refreshPage();keepAwake();
}
async function receiveTeam(p,x){
  if(!local()){if(x.op==="state")received(x.data);return}
  const m=findMember(p.key);if(!m?.active)return;
  switch(x.op){
    case "pledge":return commitVote(p.key,x);
    case "show":return verifyHand(p.key,x);
    case "missing":if(session.round.id===x.id)abortReveal("Karte zum Prüfwert fehlt. Die Person muss erneut wählen.");break;
    case "retract":if(session.round.id===x.id)retract(p.key);break;
    case "question":if(session.round.id===x.round)addQuestion(p.key,x.text);break;
    case "opt":if(m.role==="dev"&&session.round.stage==="hidden"&&!session.round.pledges[p.key]){m.voter=x.on===true;publish()}break;
  }
}
function statusRoom(){
  show("sessionAlert",false);
  roomNote=online()&&room.ready?(local()?"Leitung · Raum offen":"Verbunden · "+roles[actor()?.role])+" · "+(room.opts.relay?"Relay":"WebRTC"):"";
  say("netIndicator",roomNote||"Lokal auf diesem Gerät");
}
function invite(code){
  shareRoom(code,{title:"Team einladen",intro:session.title+" · Bis zu zehn Gäste können online teilnehmen. Lass den Tab der Leitung geöffnet."});
}
function roomManager(){
  if(!local()){return confirmAction("Raum verlassen?","Die lokale Sitzung wird wieder geöffnet. Du kannst mit derselben Einladung zurückkehren, solange die Leitung aktiv ist.","Raum verlassen",()=>closeRoom())}
  modal("Raum verwalten",`<p>${esc(roomNote)}</p>
    ${room?.code?'<button id="inviteAgain" class="primary">Einladung zeigen</button>':'<p class="note">Die Einladung steht bereit, sobald der Raum verbunden ist.</p>'}
    <button id="gotoTeam">Personen und Rollen</button><button class="danger" id="closeWire">Online-Raum beenden</button>`);
  if($("inviteAgain"))click("inviteAgain",()=>invite(room.code));
  click("gotoTeam",showTeam);
  click("closeWire",()=>confirmAction("Online-Raum beenden?","Alle Gäste werden getrennt. Storys und offene Ergebnisse bleiben hier. Offline-Stimmen müssen vor der nächsten Aufdeckung entfernt oder erneut verbunden werden.","Beenden",()=>closeRoom()));
}
function closeRoom(msg=""){
  dismiss();const was=local();
  clearTimeout(collectTimer);room?.stop(was?"Die Leitung hat den Raum geschlossen.":"");room=null;
  roleMode="local";roomNote="";show("sessionAlert",false);
  if(!was&&hosted){
    ({session,secret,sessionKey,own,chosen,tab}=hosted);hosted=null;
  }else{
    for(const m of session.members)if(m.id!==own&&!m.table)m.active=false;
    if(session.round.stage==="collect"){session.round.stage="hidden";secret.reveals={}}
    persist();
  }
  refreshPage();if(msg)toast(msg,6500);
}
function tableMember(){
  if(!local())return;
  modal("Vor Ort mitspielen",`<form class="stack" id="tableForm">
    <p>Reicht das Gerät weiter. Jede Person wählt ihre Karte allein. Auf einem gemeinsam benutzten Gerät vertrauen sich die Beteiligten.</p>
    <label>Anzeigename<input id="seatName" type="text" required maxlength="45" autofocus></label>
    <button class="primary">Platz hinzufügen</button></form>`);
  on("tableForm","submit",e=>{
    e.preventDefault();const name=clean(textOf("seatName"),45);
    if(!name)return toast("Der Name fehlt.");
    if(session.members.length>=30)return toast("Der Tisch hat bereits 30 Plätze.");
    const m={id:uid(),name,voter:true,active:true,role:"dev",table:true};session.members.push(m);
    dismiss();publish();
  });
}
function showTeam(){
  modal("Team und Rollen",`<p class="note">Die Moderation führt durch die Runde. Der Product Owner klärt die Story. Die Entwicklung schätzt verdeckt. Die Moderation legt fest, wer mitstimmt.</p>
    <div id="teamRows" class="stack tight">
    ${session.members.map((m,i)=>`<article class="local-card line"><div class="fill">
       <strong>${esc(m.name)}${m.id===own?" · du":""}</strong>
       <p class="note">${roles[m.role]}${m.table?" · vor Ort":""} · ${m.active?m.voter?"schätzt":"ohne Stimme":"offline"}</p></div>
       ${local()||m.id===own&&m.role==="dev"?`<button data-edit="${m.id}" aria-label="${esc(m.name)} bearbeiten, Platz ${i+1}">Bearbeiten</button>`:""}
     </article>`).join("")}</div>
    ${local()?'<button id="newPlace" class="soft">Platz vor Ort hinzufügen</button>':""}`);
  if(local())click("newPlace",tableMember);
  delegate("teamRows","edit",id=>editMember(id));
}
function editMember(id){
  const m=findMember(id);if(!m)return;
  const r=session.round,canChange=r.stage==="hidden"&&!r.pledges[id];
  const canName=local()&&(m.table||id===own);
  modal(m.name,`<form id="roleForm" class="stack">
    ${canName?`<label>Name<input type="text" id="newName" required value="${esc(m.name)}" maxlength="45"></label>`:""}
    ${local()?`<label>Rolle<select id="roleNew" ${canChange?"":"disabled"}>${roleOptions(m.role,id===own)}</select></label>`:""}
    <label class="check"><input type="checkbox" id="memberVoter" ${m.voter?"checked":""} ${canChange?"":"disabled"}> Mitschätzen</label>
    ${!canChange?'<p class="note">Die Rolle lässt sich vor der ersten Wahl oder nach Rücknahme der Karte ändern.</p>':""}
    ${canChange||canName?'<button class="primary">Speichern</button>':""}</form>
    ${local()&&m.id!==own?'<button class="danger" id="removeSeat">Platz entfernen</button>':""}`);
  if($("roleNew"))on("roleNew","change",()=>{$("memberVoter").checked=defaultVoter($("roleNew").value)});
  on("roleForm","submit",e=>{
    e.preventDefault();
    if(!findMember(id)||session.round.id!==r.id)return dismiss();
    const voter=$("memberVoter").checked;
    if(!local()){room?.send({op:"opt",on:voter});dismiss();return}
    if(canName){const s=clean(textOf("newName"),45);if(!s)return toast("Name fehlt.");m.name=s}
    if(r.stage==="hidden"&&!r.pledges[id]){m.role=$("roleNew").value;m.voter=voter}
    dismiss();publish();
  });
  if($("removeSeat"))click("removeSeat",()=>confirmAction("Platz entfernen?",m.name+" verliert den Platz und eine gegebenenfalls noch verdeckte Stimme. Frühere Protokolle bleiben erhalten.","Entfernen",()=>{
    if(session.round.stage==="collect")abortReveal("Runde unterbrochen.");
    const p=room&&[...room.peers].find(t=>t.key===id);if(p)room.deny(p,"Die Leitung hat den Platz beendet.");
    delete secret.hands[id];for(const k of Object.keys(secret.keys))if(secret.keys[k]===id)delete secret.keys[k];
    if(session.round.stage!=="shown")delete session.round.pledges[id];
    session.members=session.members.filter(y=>y.id!==id);publish();
  }));
}
function setupSession(){
  click("roomBtn",()=>roomScreen());click("joinBtn",()=>roomScreen(true));click("openWork",openWork);
  click("who",showTeam);click("redoLink",()=>{show("sessionAlert",false);room?.retry()});
  delegate("waiting","allow",id=>{const p=room&&[...room.waiting].find(x=>x.key===id);if(p)grant(p,$("r-"+id).value)});
  delegate("waiting","deny",id=>{const p=room&&[...room.waiting].find(x=>x.key===id);if(p){room.deny(p);refreshRequests()}});
  const readInvitation=()=>{const code=consumeLink();if(code&&local()&&!room)roomScreen(true,code)};
  readInvitation();window.addEventListener("hashchange",readInvitation);
  window.addEventListener("pagehide",()=>room?.stop());
  window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
}
