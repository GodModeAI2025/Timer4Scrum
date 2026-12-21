let toneEnabled=getLocal("alarm",true),beeper,prevAlert=null,writeLock=null,screenLock=null,gesture=null;
const presets=[
  ["daily","Daily",15,"M7 6h10M4 10h16M8 14h8m-5 4h2"],["planning","Planning",120,"M5 4h14v16H5ZM8 9h8m-8 4h5"],
  ["review","Review",60,"M4 18V7m5 11v-6m5 6V3m5 15V8"],["retro","Retro",60,"M5 5v6h6M5 11a8 8 0 1 1 1 6"]
];
const clockNow=()=>room&&!local()?room.now():Date.now();
const timebox=(label,seconds,kind="custom")=>({id:uid(),label,base:seconds*1000,left:seconds*1000,phase:"ready",deadline:0,kind});
const clockValue=(c=session.clock,at=clockNow())=>c.phase==="running"?c.deadline-at:c.left;
function interval(seconds){
  const n=Math.floor(seconds),h=Math.floor(n/3600),m=Math.floor(n/60)%60,s=n%60;
  return [h?h+" Std.":"",m?m+" Min.":"",s?s+" Sek.":""].filter(Boolean).join(" ")||"0 Sek.";
}
function activateSound(){
  if(!toneEnabled)return;
  try{
    if(!beeper)beeper=new (window.AudioContext||window.webkitAudioContext)();
    beeper.resume().catch(()=>{});
  }catch{toneEnabled=false;toast("Kein Web Audio. Nutze das sichtbare Ablaufzeichen.")}
}
function chime(){
  if(!toneEnabled||!beeper)return;
  const now=beeper.currentTime;
  [440,554.36,659.25,880].forEach((hz,i)=>{
    const t=now+i*.14;
    for(const [multiple,amp] of [[1,.14],[2,.033],[3,.012]]){
      const o=beeper.createOscillator(),gain=beeper.createGain();o.frequency.value=hz*multiple;
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(amp,t+.015);gain.gain.exponentialRampToValueAtTime(.0001,t+1.25);
      o.connect(gain).connect(beeper.destination);o.start(t);o.stop(t+1.27);
      o.onended=()=>{o.disconnect();gain.disconnect()};
    }
  });
}
function updateSound(){
  for(const id of ["alarm","stageSound"]){
    html(id,icon(toneEnabled?"bell":"silent"));$(id).setAttribute("aria-pressed",toneEnabled);
    $(id).title=toneEnabled?"Signalton ausschalten":"Signalton einschalten";$(id).setAttribute("aria-label",$(id).title);
  }
}
function toggleSound(){
  toneEnabled=!toneEnabled;activateSound();if(toneEnabled)chime();setLocal("alarm",toneEnabled);updateSound();
}
function renderPresets(){
  const c=session.clock;
  keepFocus("presets",()=>html("presets",presets.map(([k,label,minutes,path])=>
    `<button data-event="${k}" data-focus="event-${k}" ${local()?"":"disabled"} aria-pressed="${c.kind===k}"><b>${symbol(path,21)}${label}</b><span>${interval(minutes*(k==="daily"?1:session.weeks)*60)}</span></button>`
  ).join("")));
  html("weeks",`<span class="weekdots" aria-hidden="true">${"<i></i>".repeat(session.weeks)}</span>${session.weeks} ${session.weeks===1?"Woche":"Wochen"}`);
  say("explainPreset",local()?"Daily bleibt bei 15 Minuten. Planning, Review und Retro richten sich nach deiner Sprintlänge. Alle Zeiten sind anpassbar.":"Die Leitung steuert die gemeinsame Uhr. Ton und Fokus stellst du für dich ein.");
  for(const id of ["weeks","customTime","restart","switchClock","addMinute","pokerTime","pokerStart"])$(id).disabled=!local();
  $("clockReadout").classList.toggle("fixed",!local()||c.phase==="running");
  say("gesture",!local()?"Gemeinsame Uhr · Steuerung durch die Leitung":c.phase==="running"?"Die Uhr zählt nach dem Ablauf weiter.":"Wische auf der Zeit nach oben oder unten für mehr oder weniger Minuten.");
  $("clockReadout").title=local()?"Minuten durch vertikales Wischen ändern":"Gemeinsame Zeit";
  say("switchClock",c.phase==="running"?"Pause":c.phase==="paused"?"Fortsetzen":"Starten");
  say("pokerStart",c.kind==="poker"&&c.phase!=="ready"?c.phase==="running"?"Pause":"Fortsetzen":interval(session.roundSecs)+" starten");
  $("pokerStart").setAttribute("aria-label","Schätzuhr · "+$("pokerStart").textContent);
  renderNow();
}
function renderNow(){
  if(!session)return;
  const c=session.clock,v=clockValue(),over=v<0,run=c.phase==="running";
  const sec=over?Math.floor(-v/1000):Math.ceil(v/1000);
  const ts=readableTime(sec,c.base>=3600000);
  const [big,small]=ts.length>5?[ts.slice(0,-3),ts.slice(-2)]:[ts,""];
  say("clockDigits",(over?"+":"")+big);say("clockSeconds",small);
  $("clockReadout").setAttribute("aria-label",(over?"Überzogen um ":"Verbleibend ")+interval(sec));
  say("stageLabel",session.title);say("eventTitle",c.label);
  say("clockStatus",over?(run?"Überzogen":"Überzogen · Pause"):run?"Läuft":c.phase==="paused"?"Pausiert":"Bereit");
  $("clockStage").classList.toggle("over",over);
  $("progressArc").style.strokeDashoffset=over?0:String(num(100*(1-v/c.base),0,100));
  $("addMinute").disabled=!local()||v>=86400000;
  if(c.kind==="poker"&&c.phase!=="ready")say("pokerTime",(over?"+":"")+ts+" · Zeit");
  else say("pokerTime",c.phase!=="ready"?c.label+" · "+(over?"+":"")+ts:"Zeit ändern");
  if(run&&v<=0&&prevAlert!==c.id){
    prevAlert=c.id;chime();say("endNotice",c.label+" ist abgelaufen.");toast(c.label+" ist abgelaufen.");
    if(local()&&c.kind==="agenda"&&session.auto){
      const i=session.agenda.findIndex(e=>e.id===c.item),next=session.agenda[i+1];
      if(i>=0&&next)startItem(next,true,c.deadline);
    }
  }
  if(!over&&v>0)prevAlert=null;
  const title=run?((over?"+":"")+ts+" · "+c.label+" · Timer4Scrum"):"Timer4Scrum · Zeit und Planning Poker";
  if(document.title!==title)document.title=title;
}
function logTime(){
  const c=session.clock;if(c.phase==="ready")return;
  session.events.unshift({id:uid(),label:c.label,ended:Date.now(),base:c.base,used:Math.max(0,c.base-clockValue(c))});
  session.events.length=Math.min(300,session.events.length);
}
function changeClock(c,run=false,start=Date.now()){
  if(!local())return;
  logTime();prevAlert=null;session.clock=c;
  if(run){c.phase="running";c.deadline=start+c.left;activateSound()}
  publish();keepAwake();
}
function replaceClock(cb){
  if(!local())return;
  if(session.clock.phase==="running")confirmAction("Laufenden Timer ersetzen?",session.clock.label+" wird beendet und im Protokoll vermerkt.","Ersetzen",cb,false);else cb();
}
function playPause(){
  if(!local())return;
  const c=session.clock;
  activateSound();
  if(c.phase==="running"){c.left=clockValue(c);c.phase="paused";c.deadline=0}
  else {c.phase="running";c.deadline=Date.now()+c.left}
  publish();keepAwake();
}
function adjustMinutes(n,save=true){
  if(!local())return;
  const c=session.clock,delta=num(n*60000,-Math.min(c.base-1000,clockValue()+-1000),86400000-clockValue());
  if(n>0&&clockValue()<0){
    c.base=Math.min(86400000,c.base+n*60000);
    if(c.phase==="running")c.deadline+=n*60000;else c.left+=n*60000;
  }else{
    c.base=num(c.base+delta,1000,86400000);
    if(c.phase==="running")c.deadline+=delta;else c.left+=delta;
  }
  if(save)publish();else renderNow();
}
function chooseWeeks(){
  if(!local())return;
  modal("Sprintlänge",`<p>Die Auswahl passt die Zeitvorschläge für Planning, Review und Retro an. Eine laufende Uhr läuft unverändert weiter.</p><div class="grid" id="weekChoices">
    ${[1,2,3,4,5,6].map(n=>'<button class="checkstate" aria-pressed="'+(n===session.weeks)+'" data-duration="'+n+'">'+n+(n===1?" Woche":" Wochen")+'</button>').join("")}</div>`);
  delegate("weekChoices","duration",n=>{
    session.weeks=+n;dismiss();
    const p=presets.find(x=>x[0]===session.clock.kind);
    if(session.clock.phase==="ready"&&p&&p[0]!=="daily")session.clock=timebox(p[1],p[2]*60*session.weeks,p[0]);
    publish();
  });
}
function timerDialog(mode="time",item=null){
  if(!local())return;
  const poker=mode==="poker",list=mode==="item";
  const t=poker?session.roundSecs:list?item?.seconds||300:Math.floor(session.clock.base/1000);
  modal(poker?"Zeit je Schätzrunde":list?item?"Abschnitt bearbeiten":"Abschnitt hinzufügen":"Eigene Zeit einstellen",`<form id="timeForm" class="stack">
    ${poker?"":`<label>Bezeichnung<input id="timeTitle" type="text" maxlength="60" required value="${esc(list?item?.title:session.clock.label)}" placeholder="z. B. Austausch"></label>`}
    <div class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
    <label>Std.<input type="number" id="hours" value="${Math.floor(t/3600)}" required min="0" max="24" inputmode="numeric"></label>
    <label>Min.<input type="number" id="minutes" value="${Math.floor(t%3600/60)}" required min="0" max="59" inputmode="numeric"></label>
    <label>Sek.<input type="number" id="seconds" value="${t%60}" required min="0" max="59" inputmode="numeric"></label></div>
    ${poker?'<p class="note">Die Vorgabe gilt ab der nächsten Schätzuhr. Nach dem Signal bleiben die Karten verdeckt, bis die Moderation aufdeckt.</p>':""}
    <p class="error" role="alert" id="timeError"></p>
    <button class="primary">Übernehmen</button></form>
    ${item?'<div class="row"><button id="up">Früher</button><button id="down">Später</button><button id="del" class="danger">Entfernen</button></div>':""}`);
  on("timeForm","submit",e=>{
    e.preventDefault();const n=3600*+$("hours").value+60*+$("minutes").value+ +$("seconds").value,title=poker?"Schätzung":clean(textOf("timeTitle"),60);
    if(!n||n>86400||!title)return say("timeError","Nutze eine Bezeichnung und eine Dauer zwischen einer Sekunde und 24 Stunden.");
    dismiss();
    if(list){
      const it=item||{id:uid()};
      if(!item&&session.agenda.length>=100)return toast("Maximal 100 Abschnitte.");
      Object.assign(it,{title,seconds:n});if(!item)session.agenda.push(it);publish();
    }else if(poker){session.roundSecs=n;publish();toast("Nächste Runde · "+interval(n))}
    else replaceClock(()=>changeClock(timebox(title,n)));
  });
  if(item){
    const list=session.agenda,i=list.indexOf(item);
    $("up").disabled=i<=0;$("down").disabled=i===list.length-1;
    const shift=d=>{list.splice(i,1);list.splice(i+d,0,item);dismiss();publish()};
    click("up",()=>shift(-1));click("down",()=>shift(1));
    click("del",()=>confirmAction("Abschnitt entfernen?",item.title+" aus der Agenda entfernen? Eine bereits gestartete Uhr läuft weiter.","Entfernen",()=>{list.splice(i,1);publish()}));
  }
}
function startItem(item,run,from){
  const c=timebox(item.title,item.seconds,"agenda");c.item=item.id;changeClock(c,run,from);
}
function renderAgenda(){
  show("addBox",local());show("autoWrap",local()&&session.agenda.length>1);$("autoRun").checked=session.auto;
  keepFocus("agendaList",()=>html("agendaList",session.agenda.length?session.agenda.map((item,i)=>`<div class="ag-item">
    <button class="go-item ${session.clock.item===item.id?"soft":"quiet"}" ${local()?"":"disabled"} data-choose="${i}" data-focus="pick-${i}"><b>${i+1}. ${esc(item.title)}</b><span class="small">${interval(item.seconds)}</span><span class="sr"> starten</span></button>
    ${local()?'<button class="icon-btn filled" data-edit="'+i+'" data-focus="edit-'+i+'" aria-label="Abschnitt '+(i+1)+' bearbeiten">'+icon("edit",18)+'</button>':""}
  </div>`).join(""):'<p class="note">Füge Zeitfenster für einzelne Themen hinzu. Tippe später auf einen Abschnitt, um ihn zu starten.</p>'));
}
async function keepAwake(){
  const wanted=session?.clock.phase==="running"||document.body.classList.contains("zen");
  if(!wanted||document.hidden){if(screenLock)await screenLock.release().catch(()=>{});screenLock=null;return}
  if(!screenLock&&navigator.wakeLock)try{const p=await navigator.wakeLock.request("screen");screenLock=p;p.onrelease=()=>{if(screenLock===p)screenLock=null}}catch{}
}
function focusTimer(v){
  goTo("clock");document.body.classList.toggle("zen",v);keepAwake();
  if(!v&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  if(v)$("exitFocus").focus();else $("focusBtn").focus();
}
function setupTimer(){
  html("ticks",Array.from({length:61},(_,i)=>`<path transform="rotate(${-135+i*4.5} 300 214)" stroke="${i%5?"#868bb5":"#e6e9ff"}" stroke-width="${i%5?1.6:2.9}" stroke-linecap="round" d="M300 10v${i%5?5:12}"/>`).join(""));
  html("focusBtn",icon("expand"));html("stageFull",icon("expand"));html("restart",icon("reset",24));
  click("weeks",chooseWeeks);click("alarm",toggleSound);click("stageSound",toggleSound);
  click("focusBtn",()=>focusTimer(true));click("exitFocus",()=>focusTimer(false));
  click("stageFull",()=>{focusTimer(true);toggleFull(document.documentElement)});
  document.addEventListener("fullscreenchange",()=>{const s=document.fullscreenElement?"Vollbild beenden":"Vollbild";$("stageFull").title=s;$("stageFull").setAttribute("aria-label",s)});
  click("customTime",()=>timerDialog());click("switchClock",playPause);
  click("restart",()=>replaceClock(()=>{const c=session.clock;changeClock({...timebox(c.label,c.base/1000,c.kind),item:c.item})}));
  click("addMinute",()=>adjustMinutes(1));
  delegate("presets","event",key=>{const [k,label,minutes]=presets.find(p=>p[0]===key);replaceClock(()=>changeClock(timebox(label,minutes*(k==="daily"?1:session.weeks)*60,k)))});
  on("autoRun","change",()=>{session.auto=$("autoRun").checked;publish()});
  click("addBox",()=>timerDialog("item"));
  delegate("agendaList","choose",i=>replaceClock(()=>startItem(session.agenda[i],true)));
  delegate("agendaList","edit",i=>timerDialog("item",session.agenda[i]));
  on("clockReadout","pointerdown",e=>{
    if(!local()||session.clock.phase==="running"||!e.isPrimary||e.button!==0)return;
    const el=$("clockReadout");el.setPointerCapture(e.pointerId);
    gesture={id:e.pointerId,y:e.clientY,last:0,old:{...session.clock}};
  });
  on("clockReadout","pointermove",e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const diff=Math.trunc((gesture.y-e.clientY)/11);
    if(diff===gesture.last)return;
    gesture.last=diff;const n=num(gesture.old.left+diff*60000,1000,86400000);
    session.clock=timebox("Freie Zeit",n/1000);renderNow();
  });
  on("clockReadout","pointerup",e=>{if(gesture?.id!==e.pointerId)return;const changed=session.clock!==gesture.old&&session.clock.id!==gesture.old.id;gesture=null;if(changed)publish();else timerDialog()});
  on("clockReadout","pointercancel",()=>{if(gesture){session.clock=gesture.old;gesture=null;renderNow()}});
  click("pokerTime",()=>timerDialog("poker"));click("pokerStart",()=>{
    if(session.clock.kind==="poker"&&session.clock.phase!=="ready")playPause();
    else replaceClock(()=>changeClock(timebox("Schätzung",session.roundSecs,"poker"),true));
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!box.open&&document.body.classList.contains("zen"))focusTimer(false);
    if(!local()||tab!=="clock"||box.open||e.target.closest("button,input,textarea,select,a,summary,[contenteditable]"))return;
    if(e.code==="Space"){e.preventDefault();if(!e.repeat)playPause()}
  });
  document.addEventListener("visibilitychange",()=>{renderNow();keepAwake()});
  setInterval(renderNow,170);
}
