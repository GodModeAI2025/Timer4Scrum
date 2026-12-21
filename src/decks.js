const suits={
  iris:["Lavendel","#e2e4ff","#222780","✦"],
  peach:["Aprikose","#ffe1c5","#783413","●"],
  mint:["Minze","#c5f5e4","#0b5744","◆"],
  rose:["Rosenholz","#ffdae5","#772645","♥"],
  sand:["Vanille","#ffefbf","#67430f","★"],
  ice:["Eisblau","#d3edff","#164974","■"]
};
const specials={"?":"Informationen fehlen","∞":"Zu groß für einen Sprint","☕":"Ich brauche eine Pause"};
const formats=[
  ["Story Points",["0","1","2","3","5","8","13","20","40","100","?","∞","☕"]],
  ["Fibonacci",["0","1","2","3","5","8","13","21","34","55","89","?","∞","☕"]],
  ["T-Shirt-Größen",["XS","S","M","L","XL","XXL","?","∞","☕"]],
  ["Kleine Reihe",["1","2","3","4","5","?","☕"]]
];
function defaultDeck(i=0){
  const [name,vals]=formats[i];
  return {name,cards:vals.map((v,k)=>({v,info:specials[v]||"",suit:Object.hasOwn(specials,v)?"peach":["iris","mint","ice","rose"][i]}))};
}
function validDeck(d){
  return !!clean(d?.name,55)&&Array.isArray(d.cards)&&d.cards.length>=2&&d.cards.length<=35&&d.cards.every(c=>
    c&&typeof c.v==="string"&&c.v===clean(c.v,12)&&c.v&&typeof c.info==="string"&&c.info.length<=95&&Object.hasOwn(suits,c.suit))&&
    new Set(d.cards.map(c=>c.v.toLocaleLowerCase())).size===d.cards.length;
}
function cardHTML(c,n=-1,select=""){
  const [_,face,ink,sign]=suits[c.suit]||suits.iris,press=n>=0;
  const tag=press?"button":"span",name=c.v+(c.info?" · "+c.info:"");
  return `<${tag} class="card" style="--face:${face};--ink:${ink}" data-mark="${sign}" title="${esc(name)}" data-size="${c.v.length>6?"l":c.v.length>3?"m":"s"}"
    ${press?`type="button" aria-label="Karte ${esc(name)}" aria-pressed="${select===c.v}" data-pick="${n}" data-focus="vote-${n}"`:""}>${esc(c.v)}</${tag}>`;
}
const storedDecks=()=>getLocal("decks",[]).filter(validDeck);
function deckGuide(){
  modal(session.deck.name,`<p>Die Reihenfolge der Karten bestimmt den niedrigen und hohen Wert. Sonderkarten stehen für Gesprächsbedarf.</p>
    <div class="stack tight">${session.deck.cards.map(c=>`<div class="row">${cardHTML(c)}<span class="fill">${esc(c.info||c.v)}</span></div>`).join("")}</div>`);
}
function editDeck(){
  if(!local())return deckGuide();
  const saved=storedDecks();
  let draft=structuredClone(session.deck);
  modal("Karten gestalten",`<div class="two"><label>Vorlage<select id="template">
    ${opts([["current","Aktuelle Karten"],...formats.map(([n],i)=>["f"+i,n]),...saved.map((d,i)=>["s"+i,"Eigene · "+d.name]),["blank","Leere Vorlage"]],"current")}</select></label>
    <label>Name des Sets<input id="deckName" type="text" maxlength="55"></label></div>
    <div id="newDeck"></div>
    <p class="note">Sortiere die Werte von klein nach groß. Wähle je Karte eine Farbe und eine kurze Erklärung. Die Sonderkarten ?, ∞ und ☕ bleiben außerhalb der Spannweite.</p>
    <div id="cardList" class="stack tight"></div>
    <button id="extraCard">+ Karte hinzufügen</button>
    <div class="row"><button id="writeDeck">Vorlage speichern</button><button id="deckOut">Set herunterladen</button>
    <button id="deleteDeck" class="danger" hidden>Vorlage löschen</button></div>
    <label>Set aus einer JSON-Datei lesen<input type="file" id="deckIn" accept=".json,application/json"></label>
    <button id="useDeck" class="primary">Für die nächste Runde übernehmen</button>`,{wide:true,view:"deck"});
  function read(){
    draft.name=clean(textOf("deckName"),55);
    draft.cards=$$("article",$("cardList")).map((e,i)=>({
      v:clean(textOf("val"+i),12),suit:$("color"+i).value,info:clean(textOf("desc"+i),95)
    }));
  }
  function preview(){
    html("newDeck",draft.cards.filter(c=>c.v).map(c=>cardHTML(c)).join(""));
    $("extraCard").disabled=draft.cards.length>=35;
  }
  function fill(){
    $("deckName").value=draft.name;
    html("cardList",draft.cards.map((c,i)=>`<article class="local-card stack tight">
      <div class="deck-edit"><label>Wert ${i+1}<input type="text" id="val${i}" maxlength="12" value="${esc(c.v)}"></label>
      <label>Erklärung ${i+1}<input type="text" id="desc${i}" maxlength="95" value="${esc(c.info)}"></label>
      <button class="icon-btn danger" style="align-self:end" data-remove="${i}" aria-label="Karte ${i+1} entfernen">${icon("trash",19)}</button></div>
      <div class="row"><label class="fill"><span class="sr">Farbe ${i+1}</span><select id="color${i}">${opts(Object.entries(suits).map(([v,d])=>[v,d[0]]),c.suit)}</select></label>
        <button data-move="${i}" data-d="-1" aria-label="Karte ${i+1} nach oben" ${i===0?"disabled":""}>↑</button>
        <button data-move="${i}" data-d="1" aria-label="Karte ${i+1} nach unten" ${i===draft.cards.length-1?"disabled":""}>↓</button>
      </div></article>`).join(""));preview();show("deleteDeck",$("template").value.startsWith("s"));
  }
  fill();
  on("template","change",()=>{
    const v=$("template").value;
    draft=structuredClone(v==="current"?session.deck:v==="blank"?{name:"Eigene Karten",cards:[]}:
      v.startsWith("f")?defaultDeck(+v.slice(1)):saved[+v.slice(1)]);fill();
  });
  on("cardList","input",()=>{read();preview()});
  delegate("cardList","remove",v=>{read();draft.cards.splice(+v,1);fill();($("val"+v)||$("extraCard")).focus()});
  delegate("cardList","move",(v,el)=>{read();const i=+v,j=i+(+el.dataset.d);draft.cards.splice(j,0,...draft.cards.splice(i,1));fill();$("val"+j).focus()});
  click("extraCard",()=>{read();draft.cards.push({v:"",info:"",suit:"mint"});fill();$("val"+(draft.cards.length-1)).focus()});
  function ready(){read();if(validDeck(draft))return true;toast("Set benennen und 2 bis 35 unterschiedliche Werte eingeben.");return false}
  click("deckOut",()=>{if(ready())exportJSON(draft,draft.name)});
  on("deckIn","change",async()=>{
    const f=$("deckIn").files[0];if(!f)return;
    try{if(f.size>100000)throw Error();const v=JSON.parse(await f.text());if(!validDeck(v))throw Error();draft=v;$("template").value="current";fill()}
    catch{toast("Kein gültiges Kartenset.")}
  });
  click("writeDeck",()=>{
    if(!ready())return;
    const decks=storedDecks(),i=decks.findIndex(d=>d.name===draft.name);
    if(i>=0)decks[i]=draft;else decks.unshift(draft);
    if(setLocal("decks",decks))toast("Gespeichert unter „"+draft.name+"“.");
  });
  click("deleteDeck",()=>{
    const d=saved[+$("template").value.slice(1)];if(!d)return;
    confirmAction("Vorlage löschen?",d.name+" wird aus den lokalen Vorlagen gelöscht. Die aktive Runde bleibt erhalten.","Vorlage löschen",()=>{setLocal("decks",storedDecks().filter(s=>s.name!==d.name));editDeck()});
  });
  click("useDeck",()=>{
    if(!ready())return;
    const take=()=>{session.deck=draft;changeRound(session.round.item,session.round.no+1);toast("Neue Karten · "+draft.name)};
    dismiss();protectCards(take);
  });
}
