// Render a self-contained link preview using the project's own mark.
const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path")
const root=path.resolve(__dirname,".."),mark=fs.readFileSync(path.join(root,"assets/mark.svg"),"utf8")
const html=`<!doctype html><html lang="de"><meta charset="UTF-8"><title>Timer4Scrum</title>
<style>
*{box-sizing:border-box}
body{width:1200px;height:630px;display:grid;grid-template-columns:610px auto;font:24px/1.36 -apple-system,BlinkMacSystemFont,system-ui;color:white;margin:0;padding:0 40px 0 74px;background:radial-gradient(ellipse at 86% 28%,#5958bf 0%,transparent 49%),#25254e}
section{display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
header{display:flex;align-items:center;gap:15px;letter-spacing:-.04em;font-size:34px;font-weight:650}
header div{display:grid;place-items:center;width:61px;height:61px;background:white;border-radius:17px}
h1{font-size:73px;line-height:1.04;font-weight:735;letter-spacing:-.055em;margin:56px 0 33px}
p{margin:0;color:#ffba84;font-size:27px;font-weight:450;letter-spacing:-.018em;line-height:1.39}
aside{display:grid;place-items:center;position:relative}
.dial{width:410px;aspect-ratio:1;border:10px solid #ffc08b;border-bottom-color:transparent;border-radius:100%;margin:-130px 12px 0 0;background:#16164030;display:grid;place-items:center;position:relative}
.ticks{position:absolute;inset:12px;border-radius:50%;background:repeating-conic-gradient(#ffffffaa 0deg 0.6deg,transparent 0.7deg 6deg);mask:radial-gradient(closest-side, transparent 93.5%,black 94%)}
.timer{margin-top:-62px;color:white;font-size:92px;font-weight:650;font-variant-numeric:tabular-nums;letter-spacing:-.05em;text-align:center}
.timer span{display:block;color:#ffddbe;font-size:26px;font-weight:540;letter-spacing:-.01em}
.cards{position:absolute;display:flex;top:315px;transform:rotate(3deg)}
em{background:#fcbe8d;color:#2a2755;position:relative;display:grid;place-items:center;width:141px;height:199px;border-radius:24px;box-shadow:0 24px 64px #0e0a375c,0 2px 6px #0001;font:730 63px system-ui;transform:rotate(-15deg)}
em:before,em:after{content:"✦";position:absolute;top:14px;left:15px;font-size:24px}
em:after{inset:auto 15px 14px auto}
em:nth-child(2){background:#e8e7ff;z-index:2;transform:translateY(-28px)}
em:nth-child(3){background:#99ebce;transform:rotate(14deg)}
</style>
<section><header><div>${mark}</div>${require("../src/project.json").title}</header>
<h1>Planning Poker<br>mit eigener Uhr.</h1><p>Verdeckt schätzen, gemeinsam aufdecken.<br>Online oder am selben Tisch.</p></section>
<aside><div class="dial"><div class="ticks"></div><div class="timer"><span>Daily</span>15:00</div></div><div class="cards"><em>3</em><em>5</em><em>8</em></div></aside></html>`
;(async()=>{
 const b=await chromium.launch()
 try{
   const p=await b.newPage({viewport:{width:1200,height:630}})
   await p.setContent(html)
   if(!await p.evaluate(()=>document.querySelector("h1").clientHeight<160&&document.body.scrollWidth===1200))throw Error("Textumbruch prüfen")
   await p.screenshot({path:path.join(root,"vorschau.png")})
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
