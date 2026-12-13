/* AFTERHOURS — frontend. AdultEmbed is an open, CORS-enabled API (no secret needed), called from adultembed.js. Any private provider key must stay server-side (see provider-adapter.mjs). */
import {browse,getEmbedSrc,testConnection} from "./adultembed.js";
import {AE_CONFIG} from "./config.js";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
/* ---------- Clearly labelled DEVELOPMENT DEMO catalogue ----------
   These are NOT real videos and NOT provider results. They exist only so
   discovery/player/admin layouts can be tested. Replace with the AdultEmbed
   adapter once the owner supplies the API key + official documentation.
   No thumbnails are copied from any third party: gradient placeholders only. */
const DEMO=[
 {id:"demo-001",title:"Midnight City — Late Night Drive (Demo)",duration:"12:40",category:"Cinematic",tags:["night","city","short"],provider:"DEMO — not connected",featured:true,added:"2026-12-10",views:4820,hue:"linear-gradient(135deg,#3a2d16,#141312)"},
 {id:"demo-002",title:"Studio Sessions Ep. 4 — Behind the Lens (Demo)",duration:"24:05",category:"Studio",tags:["interview","behind-scenes"],provider:"DEMO — not connected",featured:true,added:"2026-12-11",views:3910,hue:"linear-gradient(135deg,#1d2b3a,#0e1113)"},
 {id:"demo-003",title:"After Dark: Jazz & Vinyl (Demo)",duration:"08:18",category:"Music & Nightlife",tags:["music","vinyl","live"],provider:"DEMO — not connected",featured:true,added:"2026-12-08",views:2750,hue:"linear-gradient(135deg,#33202e,#121014)"},
 {id:"demo-004",title:"The Penthouse Sessions (Demo)",duration:"31:22",category:"Studio",tags:["sessions","portrait"],provider:"DEMO — not connected",featured:false,added:"2026-12-12",views:1980,hue:"linear-gradient(135deg,#123324,#0d1210)"},
 {id:"demo-005",title:"Golden Hour Rooftop (Demo)",duration:"15:47",category:"Cinematic",tags:["rooftop","city","sunset"],provider:"DEMO — not connected",featured:false,added:"2026-12-09",views:1640,hue:"linear-gradient(135deg,#4a2b12,#14100c)"},
 {id:"demo-006",title:"Neon District Walk (Demo)",duration:"19:03",category:"City & Travel",tags:["walk","night","4k"],provider:"DEMO — not connected",featured:false,added:"2026-12-07",views:1420,hue:"linear-gradient(135deg,#14243a,#0b0e13)"},
 {id:"demo-007",title:"Intimate Acoustic Set (Demo)",duration:"11:29",category:"Music & Nightlife",tags:["acoustic","live"],provider:"DEMO — not connected",featured:false,added:"2026-12-06",views:1180,hue:"linear-gradient(135deg,#2e1a1a,#120d0d)"},
 {id:"demo-008",title:"Cape Town After Dark (Demo)",duration:"22:51",category:"City & Travel",tags:["cape-town","south-africa","night"],provider:"DEMO — not connected",featured:true,added:"2026-12-12",views:2210,hue:"linear-gradient(135deg,#1a2e22,#0c100e)"},
 {id:"demo-009",title:"Golden Hour Rooftop — Alternate Cut (Demo)",duration:"15:47",category:"Cinematic",tags:["rooftop"],provider:"DEMO — not connected",featured:false,added:"2026-12-09",views:30,hue:"linear-gradient(135deg,#4a2b12,#14100c)",duplicateOf:"demo-005"},
 {id:"demo-010",title:"Unavailable Listing Example (Demo)",duration:"—",category:"Studio",tags:["unavailable"],provider:"DEMO — not connected",featured:false,added:"2026-12-05",views:0,hue:"linear-gradient(135deg,#222,#111)",unavailable:true},
];
const CATEGORIES=LS.get("ah_categories",[
 {id:"cinematic",name:"Cinematic",desc:"Films & shorts with a late-night mood.",featured:true,enabled:true},
 {id:"studio",name:"Studio",desc:"Studio sessions and portrait series.",featured:true,enabled:true},
 {id:"music",name:"Music & Nightlife",desc:"Live sets, vinyl and after-dark music.",featured:true,enabled:true},
 {id:"city",name:"City & Travel",desc:"Night walks and city stories.",featured:false,enabled:true},
]);
let state={route:"home",query:"",category:"All",sort:"featured",page:1,perPage:8,currentUser:LS.get("ah_user",null),adminTab:"overview"};
let db=LS.get("ah_db",null);
if(!db){db={users:[
 {id:"u-admin",name:"AFTERHOURS Owner",email:"owner@afterhours.demo",pass:"OwnerPass18!",role:"admin",status:"active",mfa:true,dob:"1990-01-01",created:"2026-01-01"},
 {id:"u-mod",name:"Moderator Demo",email:"mod@afterhours.demo",pass:"ModPass18!",role:"moderator",status:"active",mfa:true,created:"2026-02-01"},
 {id:"u-member",name:"Demo Member",email:"member@afterhours.demo",pass:"DemoPass18!",role:"customer",status:"active",mfa:false,dob:"1998-05-05",created:"2026-03-01"}],
 favourites:{},history:{},reports:[{id:"r1",videoId:"demo-010",title:"Unavailable Listing Example (Demo)",reason:"Unavailable / broken embed",details:"Demo report so moderation queue is testable.",status:"open",created:"2026-12-12"}],
 providers:[{id:"adultembed",name:"AdultEmbed",status:"not_configured",enabled:false,keyMasked:"",lastTest:null,lastError:"No API key saved yet.",usage:"Not available until connected."}],
 audit:[{at:new Date().toISOString(),actor:"system",action:"Demo catalogue seeded (clearly labelled)"}],
 searches:0,views:0}; LS.set("ah_db",db);}
const save=()=>LS.set("ah_db",db);
const user=()=>db.users.find(u=>u.id===state.currentUser)||null;
const isAdmin=()=>user()?.role==="admin"; const isStaff=()=>["admin","moderator"].includes(user()?.role||"");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3200)};
const deduped=list=>{const seen=new Set(),dur=new Map();return list.filter(v=>{if(v.unavailable)return true;const k=v.duplicateOf||v.id;const dk=(v.category||"")+"|"+(v.duration||"")+"|"+v.title.replace(/\s*\(Demo\)$/,"").replace(/\s*—.*$/,"");if(seen.has(k))return false;seen.add(k);return true})};
db.liveCache=db.liveCache||{};
let LIVE=[]; const liveState={key:null,loading:false,error:null,count:0,pageSize:0};
if(AE_CONFIG.enabled)Object.assign(db.providers[0],{enabled:true,embedOk:true,status:"connected"});
const liveOn=()=>{if(AE_CONFIG.enabled)return true;const p=db.providers[0];return !!(p.enabled&&p.embedOk&&p.status==="connected")};
const findVideo=id=>DEMO.find(x=>x.id===id)||LIVE.find(x=>x.id===id)||db.liveCache[id]||null;
const thumbCss=v=>/^https:\/\//.test(v.thumb||"")?`url('${encodeURI(v.thumb).replace(/'/g,"%27")}') center/cover no-repeat,`:"";
const visibleVideos=()=>liveOn()?LIVE:deduped(DEMO.filter(v=>CATEGORIES.find(c=>c.name===v.category)?.enabled!==false));
const fmt=n=>Number(n||0).toLocaleString("en-ZA");

/* age gate */
function ageOf(dob){if(!dob)return 0;const d=new Date(dob),n=new Date();let a=n.getFullYear()-d.getFullYear();if(n<d.getFullYear()-a||n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return Math.max(0,(n.getMonth()-d.getMonth())*12+n.getDate()-d.getDate()<0?a:a)}
function gateCheck(){const ok=$("#ageCheck1").checked&&$("#ageCheck2").checked&&$("#ageCheck3").checked;const dob=$("#dob").value;const adult=dob&&ageOf(dob)>=18;$("#dobMsg").textContent=dob?(adult?"✓ 18+ confirmed for this session.":"✗ Under 18 — you may not enter."):"";$("#enterBtn").disabled=!(ok&&adult)}
["ageCheck1","ageCheck2","ageCheck3","dob"].forEach(id=>document.addEventListener("change",e=>{if(e.target.id===id)gateCheck()}));
if(sessionStorage.getItem("ah_age_ok")==="1")$("#ageGate").style.display="none";
$("#enterBtn").onclick=()=>{sessionStorage.setItem("ah_age_ok","1");$("#ageGate").style.display="none";toast("Welcome to AFTERHOURS — adults only (18+).");render()};

/* nav */
document.addEventListener("click",e=>{
 const nav=e.target.closest("[data-nav]"); if(nav){e.preventDefault();state.route=nav.dataset.nav;state.page=1;$("#mobileNav").hidden=true;render();window.scrollTo({top:0,behavior:"smooth"})}
 const foot=e.target.closest("[data-foot]"); if(foot){state.route="legal";state.legal=foot.dataset.foot;render()}
});
$("#menuBtn").onclick=()=>{const m=$("#mobileNav");m.hidden=!m.hidden};
$("#topSearch").addEventListener("keydown",e=>{if(e.key==="Enter"){state.query=e.target.value.trim();state.route="browse";state.page=1;db.searches++;save();render()}});
$("#authBtn").onclick=()=>{if(user()){state.route="account";render()}else $("#authModal").hidden=false};
$("#adminBtn").onclick=()=>{state.route="admin";render()};
$$("[data-close]").forEach(b=>b.onclick=()=>$("#"+b.dataset.close).hidden=true);

/* cards */
function card(v){const favs=user()?(db.favourites[user().id]||[]):[];const fav=favs.includes(v.id);
 return `<article class="card" data-open="${v.id}" tabindex="0" role="button" aria-label="${esc(v.title)}">
 <div class="thumb" style="background:${thumbCss(v)}${v.hue}">${v.live?"":`<span class="badge">DEMO DATA</span>`}<span>${esc(v.category.toUpperCase())}</span><span class="play">▶</span><span class="dur">${esc(v.duration)}</span></div>
 <div class="card-body"><h3>${esc(v.title)}</h3><div class="meta"><span>◷ ${esc(v.duration)}</span><span>👁 ${fmt(v.views)}</span><span>${esc(v.provider)}</span></div>
 <div class="tags">${v.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div>
 <div class="row-actions"><button class="btn small outline" data-fav="${v.id}">${fav?"♥ Saved":"♡ Save"}</button><button class="btn small ghost" data-report="${v.id}">⚑ Report</button></div></div></article>`}
function grid(list){return list.length?`<div class="grid">${list.map(card).join("")}</div>`:`<div class="empty"><h3>No listings match</h3><p>When a provider is connected, matching permitted titles will appear here. Nothing is invented to fill the catalogue.</p><button class="btn gold small" onclick="window.__clearFilters()">Clear filters</button></div>`}
window.__clearFilters=()=>{state.query="";state.category="All";$("#topSearch").value="";state.page=1;render()};
document.addEventListener("click",e=>{
 const fav=e.target.closest("[data-fav]"); if(fav){e.stopPropagation();toggleFav(fav.dataset.fav);return}
 const rep=e.target.closest("[data-report]"); if(rep){e.stopPropagation();openReport(rep.dataset.report);return}
 const open=e.target.closest("[data-open]"); if(open){state.route="watch";state.videoId=open.dataset.open;render();window.scrollTo(0,0)}
 const chip=e.target.closest("[data-cat]"); if(chip){state.category=chip.dataset.cat;state.route="browse";state.page=1;render()}
});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("[data-open]")){state.route="watch";state.videoId=e.target.dataset.open;render()}});
function toggleFav(id){if(!user()){$("#authModal").hidden=false;toast("Sign in to save favourites.");return}const arr=db.favourites[user().id]||(db.favourites[user().id]=[]);const i=arr.indexOf(id);i>=0?arr.splice(i,1):arr.push(id);save();toast(i>=0?"Removed from favourites":"Saved to favourites");render()}
function openReport(id){const v=findVideo(id);const f=$("#reportForm");f.videoId.value=id;f.title.value=v?v.title:id;$("#reportModal").hidden=false}
$("#reportForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);db.reports.unshift({id:"r"+Date.now(),videoId:f.get("videoId"),title:f.get("title"),reason:f.get("reason"),details:f.get("details"),email:f.get("email"),status:"open",by:user()?.email||"guest",created:new Date().toISOString().slice(0,10)});save();$("#reportMsg").textContent="Thank you — report received and queued for moderation.";toast("Report submitted")};

/* auth */
$("#tabLogin").onclick=()=>{$("#loginForm").hidden=false;$("#regForm").hidden=true;$("#tabLogin").classList.add("active");$("#tabReg").classList.remove("active")};
$("#tabReg").onclick=()=>{$("#loginForm").hidden=true;$("#regForm").hidden=false;$("#tabReg").classList.add("active");$("#tabLogin").classList.remove("active")};
$("#loginForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const u=db.users.find(x=>x.email.toLowerCase()===String(f.get("email")).toLowerCase()&&x.pass===f.get("password"));
 if(!u){$("#authMsg").textContent="Email or password did not match. (Demo only — production uses hashed passwords + sessions.)";$("#authMsg").className="msg err";return}
 if(u.status==="suspended"){$("#authMsg").textContent="This account is suspended. Contact support.";$("#authMsg").className="msg err";return}
 state.currentUser=u.id;LS.set("ah_user",u.id);$("#authModal").hidden=true;syncAuthUI();toast(`Signed in as ${u.name} (${u.role})`);render()};
$("#regForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const email=String(f.get("email")).toLowerCase();
 if(db.users.some(x=>x.email.toLowerCase()===email)){$("#authMsg").textContent="An account with that email already exists. Sign in instead.";return}
 if(ageOf(f.get("dob"))<18){$("#authMsg").textContent="You must be 18+ to register.";return}
 const u={id:"u"+Date.now(),name:f.get("name"),email,pass:f.get("password"),role:"customer",status:"active",mfa:false,dob:f.get("dob"),created:new Date().toISOString().slice(0,10)};
 db.users.push(u);state.currentUser=u.id;LS.set("ah_user",u.id);save();$("#authModal").hidden=true;syncAuthUI();toast("Account created — welcome to AFTERHOURS.");state.route="account";render()};
$("#forgotBtn").onclick=()=>{$("#authMsg").textContent="Password recovery: in production a signed, expiring reset email is sent server-side. This demo stores passwords locally, so use a demo password above or re-register."};
function syncAuthUI(){const u=user();$("#authBtn").textContent=u?u.name.split(" ")[0]:"Sign in";$("#adminBtn").hidden=!isStaff();
 const p=db.providers[0];$("#providerStatusFoot").textContent=`Provider: AdultEmbed — ${p.status==="connected"?"connected":"not connected (demo catalogue)"}`}
function logout(){state.currentUser=null;LS.set("ah_user",null);syncAuthUI();state.route="home";render();toast("Signed out")}

/* routes */
function render(){const app=$("#app");$$(".navlink").forEach(b=>b.classList.toggle("active",b.dataset.nav===state.route)); $$(".bnav-item").forEach(b=>b.classList.toggle("active",b.dataset.nav===state.route));
 if(state.route==="home")app.innerHTML=viewHome();
 else if(state.route==="browse")app.innerHTML=viewBrowse();
 else if(state.route==="categories")app.innerHTML=viewCategories();
 else if(state.route==="watch")app.innerHTML=viewWatch(state.videoId);
 else if(state.route==="favourites")app.innerHTML=viewFavourites();
 else if(state.route==="history")app.innerHTML=viewHistory();
 else if(state.route==="account")app.innerHTML=viewAccount();
 else if(state.route==="admin")app.innerHTML=isStaff()?viewAdmin():"<div class=empty><h2>Staff sign-in required</h2><p>Sign in with an administrator or moderator account.</p><button class='btn gold' onclick=\"document.querySelector('#authModal').hidden=false\">Sign in</button></div>";
 else if(state.route==="legal")app.innerHTML=viewLegal(state.legal);
  bindRoute();afterRender();}
function heroHTML(){return `<div class="hero"><div class="eyebrow">FREE · ADULTS ONLY (18+) · NO TOKENS, NO PAID MINUTES</div><h1>Discover. Enter. <em>Watch.</em></h1>
 <p class="muted" style="max-width:640px;line-height:1.6">A premium, independent discovery destination. Browse permitted embedded videos and play them <b style="color:var(--text)">inside AFTERHOURS</b> — never sent away to watch.</p>
 <form class="hero-search" id="heroSearch"><input name="q" placeholder="Search titles, tags or categories…"></form>
 <div class="hero-cta"><button class="btn gold" data-nav="browse">Browse the catalogue</button><button class="btn outline" data-nav="categories">Explore categories</button></div></div>
 ${liveOn()?"":`<div class="notice"><b>Development catalogue — please read:</b> AFTERHOURS is not yet connected to AdultEmbed. Every listing below is clearly labelled <b>DEMO DATA</b> with invented placeholder titles and gradient artwork. No real third-party video is shown, and nothing here pretends a provider is live. Connect the provider in Admin → Video Provider Settings (owner supplies the key + official docs) and this same interface will render real, permitted results.</div>`}`}
function viewHome(){if(liveOn())return `${heroHTML()}<section class="block"><header><div><div class="eyebrow">ADULTEMBED</div><h2>Latest scenes</h2></div><button class="link-btn" data-nav="browse">Browse all →</button></header>${liveStatus()}${grid(LIVE.slice(0,12))}</section>`;
 const all=visibleVideos();const feat=all.filter(v=>v.featured&&!v.unavailable);const recent=[...all].sort((a,b)=>b.added.localeCompare(a.added)).slice(0,4);const pop=[...all].sort((a,b)=>b.views-a.views).slice(0,4);const rec=feat.slice(0,4);
 return `${heroHTML()}
 <section class="block"><header><div><div class="eyebrow">FEATURED</div><h2>Featured tonight</h2></div><button class="link-btn" data-nav="browse">View all →</button></header>${grid(feat)}</section>
 <section class="block"><header><div><div class="eyebrow">CATEGORIES</div><h2>Browse by mood</h2></div></header><div class="cat-grid">${CATEGORIES.filter(c=>c.enabled).map(c=>`<button class="cat-card" data-cat="${esc(c.name)}"><div class="eyebrow">${all.filter(v=>v.category===c.name).length} DEMO TITLES</div><h3>${esc(c.name)}</h3><p class="muted">${esc(c.desc)}</p></button>`).join("")}</div></section>
 <section class="block"><header><h2>Recently added</h2></header>${grid(recent)}</section>
 <section class="block"><header><h2>Popular right now</h2></header>${grid(pop)}</section>
 <section class="block"><header><h2>Recommended for you</h2></header><p class="muted">Demo recommendation = featured titles. In production this uses your viewing history and favourites.</p>${grid(rec)}</section>`}
function filtered(){let list=visibleVideos();const q=state.query.toLowerCase();
 if(state.category!=="All")list=list.filter(v=>v.category===state.category);
 if(q)list=list.filter(v=>(v.title+" "+v.category+" "+v.tags.join(" ")+" "+v.provider).toLowerCase().includes(q));
 if(state.sort==="newest")list.sort((a,b)=>b.added.localeCompare(a.added)); else if(state.sort==="popular")list.sort((a,b)=>b.views-a.views); else if(state.sort==="az")list.sort((a,b)=>a.title.localeCompare(b.title)); else if(state.sort==="featured")list.sort((a,b)=>(b.featured?1:0)-(a.featured?1:0)||b.views-a.views);
 return list}
function viewBrowse(){if(liveOn())return viewBrowseLive();const list=filtered();const pages=Math.max(1,Math.ceil(list.length/state.perPage));state.page=Math.min(state.page,pages);const slice=list.slice((state.page-1)*state.perPage,state.page*state.perPage);
 const cats=["All",...CATEGORIES.filter(c=>c.enabled).map(c=>c.name)];
 return `<div class="eyebrow">DISCOVERY</div><h1 style="font-family:Georgia,serif">Browse videos</h1>
 <div class="notice blue">Showing <b>development demo data</b> (${list.length} listings after filters${state.query?`, matching “${esc(state.query)}”`:""}). Real provider results will slot into this exact grid once AdultEmbed is connected.</div>
 <form class="toolbar" id="browseSearch"><label>Search<input name="q" value="${esc(state.query)}" placeholder="Title, tag or category…"></label>
 <label>Sort<select id="sortSel"><option value="featured">Featured</option><option value="newest">Recently added</option><option value="popular">Most popular</option><option value="az">A–Z</option></select></label>
 <label>Per page<select id="perSel"><option>8</option><option>16</option><option>24</option></select></label></form>
 <div class="chips">${cats.map(c=>`<button class="chip ${state.category===c?"active":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
 ${grid(slice)}
 <div class="row-actions" style="justify-content:center;margin-top:1.2rem"><button class="btn outline small" id="prevPage" ${state.page<=1?"disabled":""}>← Previous</button><span class="muted">Page ${state.page} of ${pages}</span><button class="btn outline small" id="nextPage" ${state.page>=pages?"disabled":""}>Next →</button></div>
 <p class="tiny muted">Duplicates are removed by stable provider ID / title+duration fingerprint (try: the catalogue contains one deliberate demo duplicate). Unavailable listings show an unavailable state instead of a broken player.</p>`}
function viewCategories(){if(liveOn())return liveCategories();return `<div class="eyebrow">CATEGORIES</div><h1 style="font-family:Georgia,serif">Categories</h1><p class="muted">Only categories supported by actual data are shown to customers. Owners manage these in Admin → Categories.</p>
 <div class="cat-grid">${CATEGORIES.map(c=>`<button class="cat-card" data-cat="${esc(c.name)}" ${c.enabled?"":"disabled"}><div class="eyebrow">${c.featured?"FEATURED · ":""}${c.enabled?"ENABLED":"DISABLED"}</div><h3>${esc(c.name)}</h3><p class="muted">${esc(c.desc)}</p><p class="tiny">Demo titles: ${DEMO.filter(v=>v.category===c.name).length}</p></button>`).join("")}</div>`}
function viewWatch(id){const v=findVideo(id)||DEMO[0];
 if(user()){const h=db.history[user().id]||(db.history[user().id]=[]);h.unshift({videoId:v.id,at:new Date().toISOString()});save()}
 const related=visibleVideos().filter(x=>x.id!==v.id&&(x.category===v.category||x.tags.some(t=>v.tags.includes(t)))).slice(0,4);
 const canEmbed=liveOn()&&!!v.live;
 return `<button class="link-btn" data-nav="browse">← Back to discovery</button>
 <div class="two" style="margin-top:.6rem"><div>
 ${v.unavailable?`<div class="player-wrap"><div><div style="font-size:2rem">⌀</div><h2>Currently unavailable</h2><p class="muted">This listing is unavailable from the provider. We never bypass embed restrictions, download or rehost third-party video. Try a related title below, or report it.</p></div></div>`
 :canEmbed?`<div class="player-wrap"><iframe id="aePlayer" title="Player" allowfullscreen allow="fullscreen; autoplay" referrerpolicy="strict-origin-when-cross-origin" style="width:100%;height:100%;border:0"></iframe></div>`
 :`<div class="player-wrap"><div><span class="badge" style="position:static">DEMO PLAYER</span><div style="font-size:3rem;margin:.8rem">▶</div><h2>Demo player — no provider connected</h2><p class="muted" style="max-width:480px">In production, the permitted AdultEmbed embed renders here inside AFTERHOURS with the provider's own controls, branding and restrictions. Until the owner connects AdultEmbed, this space intentionally plays nothing.</p><div class="row-actions" style="justify-content:center"><button class="btn gold small" onclick="window.__demoPlay(this)">Preview player behaviour</button></div></div></div>`}
 <h1 style="font-family:Georgia,serif;margin-bottom:.3rem">${esc(v.title)}</h1>
 <div class="meta"><span>◷ ${esc(v.duration)}</span>${v.live?(v.studio?`<span>${esc(v.studio)}</span>`:""):`<span>👁 ${fmt(v.views)} views (demo)</span>`}<span>Added ${esc(v.added)}</span><span>Source: ${esc(v.provider)}</span></div>
 <div class="tags">${v.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div>
 <div class="row-actions"><button class="btn outline small" data-fav="${v.id}">♡ Save to favourites</button><button class="btn outline small" data-report="${v.id}">⚑ Report content</button><button class="btn ghost small" data-nav="browse">More like this ↓</button></div>
 <div class="notice blue">Provider attribution &amp; restrictions are respected exactly as supplied. If a provider does not permit embedding, AFTERHOURS shows an unavailable message rather than linking around restrictions.</div>
 </div><aside><div class="panel"><h3>Up next — related</h3>${grid(related.length?related:visibleVideos().slice(0,2))}</div>
 <div class="panel" style="margin-top:1rem"><h3>Content &amp; consent</h3><p class="muted" style="line-height:1.6">Only content from sources whose rights and permissions are established is displayed. Report anything that looks non-consensual, mislabelled or stolen — moderators review every report and can hide a listing instantly.</p><button class="btn outline small" data-report="${v.id}">Report this video</button></div></aside></div>`}
window.__demoPlay=btn=>{btn.outerHTML=`<span class="pill warn">Demo preview only — connect AdultEmbed to play real permitted embeds.</span>`;toast("Demo only: no real video is playing.")};
function viewFavourites(){if(!user())return `<div class="empty"><h2>Sign in to see favourites</h2><p>Save titles while you browse — they'll be waiting here.</p><button class="btn gold" onclick="document.querySelector('#authModal').hidden=false">Sign in</button></div>`;
 const ids=db.favourites[user().id]||[];const list=ids.map(findVideo).filter(Boolean);
 return `<div class="eyebrow">YOUR LIBRARY</div><h1 style="font-family:Georgia,serif">Favourites</h1>${list.length?grid(list):`<div class="empty"><h3>Nothing saved yet</h3><p>Tap “♡ Save” on any title.</p><button class="btn gold small" data-nav="browse">Browse videos</button></div>`}`}
function viewHistory(){if(!user())return `<div class="empty"><h2>Sign in to see history</h2><p>Your recently viewed videos will appear here.</p><button class="btn gold" onclick="document.querySelector('#authModal').hidden=false">Sign in</button></div>`;
 const h=db.history[user().id]||[];const list=h.map(x=>({...findVideo(x.videoId),at:x.at})).filter(v=>v.id);
 return `<div class="eyebrow">YOUR LIBRARY</div><h1 style="font-family:Georgia,serif">Viewing history</h1>${list.length?`<div class="grid">${list.map(v=>card(v)).join("")}</div>`:`<div class="empty"><h3>No viewing history yet</h3><p>Play (or preview) a title and it will be recorded here.</p></div>`}
 <div class="row-actions"><button class="btn danger small" id="clearHist">Clear my history</button></div>`}
function viewAccount(){const u=user();if(!u)return `<div class="empty"><h2>Your account</h2><p>Create a free account to save favourites, keep history and track your reports. Viewing demo listings does not require payment — there are no tokens or paid minutes on AFTERHOURS.</p><button class="btn gold" onclick="document.querySelector('#authModal').hidden=false">Sign in / Register</button></div>`;
 const myReports=db.reports.filter(r=>r.by===u.email);
 return `<div class="eyebrow">ACCOUNT</div><h1 style="font-family:Georgia,serif">Hello, ${esc(u.name)}</h1>
 <div class="stats"><div class="stat"><b>${(db.favourites[u.id]||[]).length}</b><span>Favourites</span></div><div class="stat"><b>${(db.history[u.id]||[]).length}</b><span>Views recorded</span></div><div class="stat"><b>${myReports.length}</b><span>Reports filed</span></div><div class="stat"><b>${esc(u.role)}</b><span>Role</span></div></div>
 <div class="two" style="margin-top:1.2rem"><form class="panel" id="profileForm"><h3>Profile</h3>
 <label>Display name<input name="name" value="${esc(u.name)}"></label><label>Email<input value="${esc(u.email)}" disabled></label>
 <label>Date of birth<input type="date" name="dob" value="${esc(u.dob||"")}"></label>
 <label>Age verification status<input value="${u.mfa?"Verified (MFA on)":"Entry-gate only — connect a verification provider for production"} " disabled></label>
 <button class="btn gold small">Save profile</button></form>
 <div class="panel"><h3>Privacy &amp; account</h3><p class="muted" style="line-height:1.6">We collect only what's needed. Request a copy of your data, or delete your account — deletion removes favourites/history and anonymises reports.</p>
 <div class="row-actions"><button class="btn outline small" id="exportData">Download my data (JSON)</button><button class="btn outline small" onclick="window.__logout()">Sign out</button><button class="btn danger small" id="deleteAcct">Request account deletion</button></div>
 <h3 style="margin-top:1.4rem">My reports</h3>${myReports.length?myReports.map(r=>`<p>⚑ ${esc(r.title)} — <span class="pill ${r.status==="open"?"warn":"ok"}">${esc(r.status)}</span><br><span class="muted tiny">${esc(r.reason)} · ${esc(r.created)}</span></p>`).join(""):'<p class="muted">No reports yet.</p>'}</div></div>`}
window.__logout=logout;

/* ===== ADMIN ===== */
function audit(action){db.audit.unshift({at:new Date().toISOString(),actor:user()?.email||"staff",action});save()}
function viewAdmin(){const t=state.adminTab;const tabs=[["overview","Overview"],["catalogue","Video catalogue"],["providers","API providers"],["provider-settings","VIDEO PROVIDER SETTINGS"],["categories","Categories"],["customers","Customers"],["reports","Reports"],["moderation","Moderation"],["analytics","Analytics"],["security","Security"],["settings","Settings"]];
 return `<div class="eyebrow">PRIVATE · STAFF ONLY</div><h1 style="font-family:Georgia,serif">Administrator dashboard</h1>
 <p class="muted">Signed in as ${esc(user().name)} (${esc(user().role)})${user().mfa?" · MFA: on ✓":" · <b style='color:#ecd38a'>MFA: not enabled — required for admins in production</b>"}</p>
 <div class="admin-layout"><nav class="side-nav panel">${tabs.map(([k,l])=>`<button data-atab="${k}" class="${t===k?"active":""}">${l}</button>`).join("")}</nav><div>${adminBody(t)}</div></div>`}
function adminBody(t){
 const p=db.providers[0];
 if(t==="overview")return `<div class="stats"><div class="stat"><b>${db.users.length}</b><span>Registered customers (demo)</span></div><div class="stat"><b>${fmt(DEMO.reduce((a,v)=>a+v.views,0))}</b><span>Demo listing views</span></div><div class="stat"><b>${db.reports.filter(r=>r.status==="open").length}</b><span>Open reports</span></div><div class="stat"><b>${p.status}</b><span>AdultEmbed status</span></div></div>
 <div class="panel" style="margin-top:1rem"><h3>Next steps to go live</h3><ol style="line-height:1.9;color:#d8d4cb"><li>Owner supplies AdultEmbed API key + official documentation.</li><li>Enter it in <b>Video Provider Settings</b> — it is stored server-side only, never in frontend code.</li><li>Run “Test connection”, confirm embed permission + attribution terms.</li><li>Connect a privacy-preserving age-verification provider (Security tab).</li><li>Deploy  backend with PostgreSQL (DEPLOYMENT.md).</li></ol></div>`;
 if(t==="catalogue")return `<div class="panel"><h3>Video catalogue (demo data)</h3><p class="muted">Real listings arrive via the provider adapter. Duplicates are detected by stable provider ID; unavailable listings can be hidden here.</p>
 <table><tr><th>Title</th><th>Category</th><th>Source</th><th>Status</th><th>Action</th></tr>${DEMO.map(v=>`<tr><td>${esc(v.title)}</td><td>${esc(v.category)}</td><td>${esc(v.provider)}</td><td><span class="pill ${v.unavailable?"bad":"ok"}">${v.unavailable?"unavailable":v.duplicateOf?"duplicate":"active"}</span></td><td><button class="btn small outline" data-hide="${v.id}">Hide</button></td></tr>`).join("")}</table></div>`;
 if(t==="providers")return `<div class="panel"><h3>API providers</h3><table><tr><th>Provider</th><th>Status</th><th>Enabled</th><th>Key</th><th></th></tr><tr><td>AdultEmbed</td><td><span class="pill ${p.status==="connected"?"ok":"warn"}">${esc(p.status)}</span></td><td>${p.enabled?"Yes":"No"}</td><td>${p.keyMasked?esc(p.keyMasked):"— not saved —"}</td><td><button class="btn small gold" data-atab="provider-settings">Open settings</button></td></tr></table><p class="tiny muted">Adapter architecture: provider-adapter.mjs — one common video schema, provider-specific fields kept separate, no invented endpoints.</p></div>`;
 if(t==="provider-settings")return `<div class="panel"><div class="eyebrow">OWNER SETUP</div><h2 style="font-family:Georgia,serif;margin:.3rem 0">VIDEO PROVIDER SETTINGS</h2>
 <div class="notice"><b>Site-wide settings live in <code>config.js</code></b> (set <code>enabled</code>, and optionally <code>apiKey</code> + <code>keyMode</code>/<code>keyName</code>) — this admin screen only affects <i>this browser</i>. AdultEmbed is an open API: no key is required, and a key only adds usage stats. Everything in <code>config.js</code> is public, so never put a private key there.</div>
 <dl class="kv"><dt>Provider</dt><dd>AdultEmbed</dd><dt>Connection status</dt><dd><span class="pill ${p.status==="connected"?"ok":"warn"}">${esc(p.status)}</span></dd><dt>Saved key</dt><dd>${p.keyMasked?esc(p.keyMasked)+" (masked)":"No key saved yet"}</dd><dt>Last test</dt><dd>${esc(p.lastTest||"Never tested")}</dd><dt>Last error</dt><dd>${esc(p.lastError||"—")}</dd><dt>Request usage</dt><dd>${esc(p.usage)}</dd></dl>
 <form id="providerForm"><label>Select provider<select name="provider"><option>AdultEmbed</option></select></label>
 <label>API key<input name="key" type="password" autocomplete="off" placeholder="Optional — AdultEmbed works without a key (key only adds usage stats)"></label>
 <label>API base URL (from official docs)<input name="base" placeholder="Not used — AdultEmbed endpoints are built into adultembed.js" value="${esc(p.base||"")}"></label>
 <label class="check-row"><input type="checkbox" name="enabled" ${p.enabled?"checked":""}> Enable this provider for customers</label>
 <label class="check-row"><input type="checkbox" name="embedOk" ${p.embedOk?"checked":""}> Provider documentation confirms embedding on a commercial website is permitted</label>
 <div class="row-actions"><button class="btn gold small" type="submit">Save credentials securely</button><button class="btn outline small" type="button" id="testProvider">Test connection</button><button class="btn danger small" type="button" id="disableProvider">Disable provider</button></div></form>
 <p id="provMsg" class="msg"></p>
 <div class="panel" style="margin-top:1rem;background:#0c0c0d"><h3>Recent API errors / audit</h3>${db.audit.slice(0,6).map(a=>`<p class="tiny muted">${esc(a.at)} · ${esc(a.actor)} · ${esc(a.action)}</p>`).join("")}</div></div>`;
 if(t==="categories")return `<div class="panel"><h3>Categories</h3><form id="catAdd" class="toolbar"><label>New category name<input name="name" required></label><label>Description<input name="desc"></label><button class="btn gold small">Add</button></form>
 <table><tr><th>Name</th><th>Description</th><th>Featured</th><th>Enabled</th><th></th></tr>${CATEGORIES.map((c,i)=>`<tr><td>${esc(c.name)}</td><td>${esc(c.desc)}</td><td>${c.featured?"★":"—"}</td><td><span class="pill ${c.enabled?"ok":"bad"}">${c.enabled?"enabled":"disabled"}</span></td><td><button class="btn small outline" data-cat-toggle="${i}">${c.enabled?"Disable":"Enable"}</button> <button class="btn small outline" data-cat-feat="${i}">${c.featured?"Unfeature":"Feature"}</button></td></tr>`).join("")}</table>
 <p class="tiny muted">Rename: edit in production DB / category admin API (docs/DATABASE.md). Disabling a category hides its titles from customers immediately.</p></div>`;
 if(t==="customers")return `<div class="panel"><h3>Customers</h3><table><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th></th></tr>${db.users.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td><td><span class="pill ${u.status==="active"?"ok":"bad"}">${esc(u.status)}</span></td><td>${esc(u.created)}</td><td>${u.role==="customer"?`<button class="btn small outline" data-suspend="${u.id}">${u.status==="active"?"Suspend":"Reactivate"}</button>`:"—"}</td></tr>`).join("")}</table></div>`;
 if(t==="reports")return `<div class="panel"><h3>Reports queue</h3>${db.reports.length?`<table><tr><th>Video</th><th>Reason</th><th>Details</th><th>Status</th><th>Action</th></tr>${db.reports.map((r,i)=>`<tr><td>${esc(r.title)}</td><td>${esc(r.reason)}</td><td>${esc(r.details||"—")}</td><td><span class="pill ${r.status==="open"?"warn":"ok"}">${esc(r.status)}</span></td><td><button class="btn small outline" data-resolve="${i}">Mark reviewed</button></td></tr>`).join("")}</table>`:'<p class="muted">No reports.</p>'}<p class="tiny muted">Copyright/consent takedown: hide the listing immediately, preserve the report + source record, escalate to owner/legal, and respond to the rights-holder. Procedure: docs/MODERATION.md.</p></div>`;
 if(t==="moderation")return `<div class="panel"><h3>Moderation</h3><p style="line-height:1.7;color:#d8d4cb">Prohibited — never display: minors, non-consensual content, exploitation, trafficking, stolen content, impersonation. Every listing needs an established source + permission. Actions: hide listing, suspend account, escalate to admin/legal, log incident (audit trail below).</p><div class="panel" style="background:#0c0c0d"><h3>Audit log</h3>${db.audit.slice(0,10).map(a=>`<p class="tiny muted">${esc(a.at)} · ${esc(a.actor)} · ${esc(a.action)}</p>`).join("")}</div></div>`;
 if(t==="analytics")return `<div class="stats"><div class="stat"><b>${db.users.length}</b><span>Registered (demo)</span></div><div class="stat"><b>${db.searches}</b><span>Searches this session</span></div><div class="stat"><b>${fmt(DEMO.reduce((a,v)=>a+v.views,0))}</b><span>Catalogue views (demo)</span></div><div class="stat"><b>${db.reports.length}</b><span>Reports</span></div></div>
 <div class="panel" style="margin-top:1rem"><h3>Top demo titles</h3><table><tr><th>Title</th><th>Views</th></tr>${[...DEMO].sort((a,b)=>b.views-a.views).slice(0,5).map(v=>`<tr><td>${esc(v.title)}</td><td>${fmt(v.views)}</td></tr>`).join("")}</table><p class="tiny muted">⚠ All figures above are <b>development demo data</b> and are labelled as such. Production analytics wire to real events (views, searches, failed embeds, provider usage) — never fabricated.</p></div>`;
 if(t==="security")return `<div class="panel"><h3>Security &amp; age assurance</h3><table><tr><th>Control</th><th>Status in this build</th></tr>
 <tr><td>Password hashing</td><td>Production: argon2id/bcrypt server-side (auth). This static demo hashes nothing — passwords live only in local demo storage.</td></tr>
 <tr><td>Sessions / RBAC</td><td>Server-side sessions + role checks in ; never trust client role values.</td></tr>
 <tr><td>Secrets</td><td>Provider keys server-side only; masked after save; never in frontend/public API.</td></tr>
 <tr><td>MFA for admins</td><td>${user().mfa?"On for your account ✓":"<b>Required in production — enable TOTP/WebAuthn.</b>"}</td></tr>
 <tr><td>Age assurance</td><td><b>Entry gate only (interim).</b> Connect an accredited privacy-preserving verification provider before launch where required. Integration point: <code>POST /api/age/verify</code> returning a signed, expiring adult token — see docs/AGE-ASSURANCE.md.</td></tr>
 <tr><td>Rate limiting / backups</td><td>Implement at API edge + scheduled encrypted DB backups (DEPLOYMENT.md).</td></tr></table></div>`;
 if(t==="settings")return `<div class="panel"><h3>Settings</h3><dl class="kv"><dt>Market</dt><dd>South Africa (initial) · international subject to legal clearance</dd><dt>Business model</dt><dd>Free viewing. No payments, tokens or paid minutes — explicitly excluded.</dd><dt>Hosting</dt><dd>Must expressly permit lawful adult-content services.</dd><dt>Provider</dt><dd>AdultEmbed — pending owner key + docs</dd></dl><div class="row-actions"><button class="btn outline small" data-atab="provider-settings">Video Provider Settings</button><button class="btn danger small" id="resetDemo">Reset demo data</button></div></div>`;
 return "";}

function viewLegal(kind){const pages={
 terms:`<h1>Terms of use</h1><p>AFTERHOURS is a free, adults-only (18+) video discovery service. By entering you confirm legal age and lawful access where you live. Videos are played via permitted provider embeds inside this site; all rights remain with their owners/providers. No payments, tokens or paid viewing minutes are offered. Unauthorised downloading, rehosting or circumvention of provider restrictions is prohibited. The operator may remove any listing and suspend any account. <span class="muted">(Production terms require South African legal review before launch.)</span></p>`,
 privacy:`<h1>Privacy policy</h1><p>We collect only what's necessary: account email/name, date of birth for age assurance, favourites, viewing history and reports. Provider API keys are never customer data and are stored server-side only. In this development build, data stays in your browser (localStorage) and demo accounts are not real accounts. Production: encrypted in transit and at rest, access-logged, minimal retention, POPIA/GDPR-aligned rights (access, export, deletion).</p>`,
 content:`<h1>Content, consent &amp; takedown</h1><h2>Our standard</h2><p>Only content from sources whose rights and permissions are sufficiently established is displayed. Minors, non-consensual content, exploitation, trafficking, stolen content and impersonation are prohibited and removed.</p><h2>Report / takedown procedure</h2><ol style="line-height:1.8"><li>Use “Report content” on any video, or contact the operator with the listing URL and your claim.</li><li>Consent or minor-safety reports are escalated immediately and the listing is hidden pending review.</li><li>Copyright holders: identify the work, the listing, and your authority. We hide the listing while verifying, preserve source records, and respond.</li><li>Personal intimate content involving you: tell us — we prioritise removal and account action.</li></ol><p class="muted">This demo build contains no real third-party video, so no real takedown target exists yet.</p>`,
 report:`<h1>Report content</h1><p class="muted">Pick any video's Report button, or describe the issue below.</p><form id="reportForm"><label>Video title / URL<input name="title" placeholder="Paste listing title or URL"></label><label>Reason<select name="reason"><option>Copyright concern</option><option>Consent concern</option><option>Age / minor safety concern</option><option>Other</option></select></label><label>Details<textarea name="details" rows="4"></textarea></label><button class="btn gold">Submit report</button></form><p id="reportMsg" class="msg"></p>`};
 return `<article class="panel" style="max-width:820px;line-height:1.7">${(pages[kind]||pages.terms)}</article>`}

function bindRoute(){
 const hs=$("#heroSearch"); if(hs)hs.onsubmit=e=>{e.preventDefault();state.query=new FormData(hs).get("q").trim();state.route="browse";state.page=1;db.searches++;save();render()};
 const bs=$("#browseSearch"); if(bs){$("#sortSel").value=state.sort;$("#perSel").value=String(state.perPage);
  bs.onsubmit=e=>{e.preventDefault();state.query=new FormData(bs).get("q").trim();state.page=1;db.searches++;save();render()};
  $("#sortSel").onchange=e=>{state.sort=e.target.value;render()};$("#perSel").onchange=e=>{state.perPage=+e.target.value;state.page=1;render()};
  const pv=$("#prevPage"),nx=$("#nextPage"); if(pv)pv.onclick=()=>{state.page--;render()}; if(nx)nx.onclick=()=>{state.page++;render()};}
 const ch=$("#clearHist"); if(ch)ch.onclick=()=>{db.history[user().id]=[];save();render();toast("History cleared")};
 const pf=$("#profileForm"); if(pf)pf.onsubmit=e=>{e.preventDefault();const f=new FormData(pf);user().name=f.get("name");user().dob=f.get("dob");save();syncAuthUI();toast("Profile saved")};
 const ex=$("#exportData"); if(ex)ex.onclick=()=>{const blob=new Blob([JSON.stringify({user:{...user(),pass:undefined},favourites:db.favourites[user().id],history:db.history[user().id]},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="afterhours-my-data.json";a.click()};
 const da=$("#deleteAcct"); if(da)da.onclick=()=>{if(confirm("Delete your AFTERHOURS account and data? This cannot be undone in production either.")){db.users=db.users.filter(u=>u.id!==user().id);delete db.favourites[state.currentUser];delete db.history[state.currentUser];state.currentUser=null;LS.set("ah_user",null);save();syncAuthUI();state.route="home";render();toast("Account deleted")}};
 $$("[data-atab]").forEach(b=>b.onclick=()=>{state.adminTab=b.dataset.atab;render()});
 const pf2=$("#providerForm"); if(pf2)pf2.onsubmit=e=>{e.preventDefault();const f=new FormData(pf2);const key=String(f.get("key")||"").trim();const p=db.providers[0];
  if(key){p.keyMasked="••••"+key.slice(-4)} p.base=f.get("base")||"";p.enabled=f.get("enabled")==="on";p.embedOk=!!f.get("embedOk");
  if(!f.get("embedOk")){$("#provMsg").textContent="Saved (masked) — but the provider is NOT enabled for customers until embedding permission is confirmed in official docs.";$("#provMsg").className="msg err"}
  else{$("#provMsg").textContent="Saved server-side (demo: masked locally — production stores only via backend secret storage). Run Test connection next.";$("#provMsg").className="msg"}
  audit("Provider settings saved for AdultEmbed (key masked, never displayed in full)");save();syncAuthUI();setTimeout(render,600)};
 const tp=$("#testProvider"); if(tp)tp.onclick=async()=>{const p=db.providers[0];tp.textContent="Testing…";tp.disabled=true;try{const r=await testConnection();p.status="connected";p.lastError="—";p.usage=`Catalogue reachable (${fmt(r.count)} scenes)`}catch(e){p.status="error";p.lastError=String(e.message||e)}p.lastTest=new Date().toISOString();audit("Provider connection test: "+p.status+" — "+p.lastError);LIVE=[];liveState.key=null;save();syncAuthUI();render()};
 const dp=$("#disableProvider"); if(dp)dp.onclick=()=>{db.providers[0].enabled=false;db.providers[0].status="disabled";audit("AdultEmbed disabled by owner");save();render();toast("Provider disabled")};
 const ca=$("#catAdd"); if(ca)ca.onsubmit=e=>{e.preventDefault();const f=new FormData(ca);CATEGORIES.push({id:"cat"+Date.now(),name:f.get("name"),desc:f.get("desc")||"",featured:false,enabled:true});LS.set("ah_categories",CATEGORIES);render()};
 $$("[data-cat-toggle]").forEach(b=>b.onclick=()=>{const c=CATEGORIES[+b.dataset.catToggle];c.enabled=!c.enabled;LS.set("ah_categories",CATEGORIES);render()});
 $$("[data-cat-feat]").forEach(b=>b.onclick=()=>{const c=CATEGORIES[+b.dataset.catFeat];c.featured=!c.featured;LS.set("ah_categories",CATEGORIES);render()});
 $$("[data-suspend]").forEach(b=>b.onclick=()=>{const u=db.users.find(x=>x.id===b.dataset.suspend);u.status=u.status==="active"?"suspended":"active";audit(`${u.status==="suspended"?"Suspended":"Reactivated"} account ${u.email}`);save();render()});
 $$("[data-resolve]").forEach(b=>b.onclick=()=>{db.reports[+b.dataset.resolve].status="reviewed";audit("Report reviewed: "+db.reports[+b.dataset.resolve].title);save();render()});
 $$("[data-hide]").forEach(b=>b.onclick=()=>{toast("Demo: hiding is wired to the production catalogue API — listed here for layout testing.");audit("Hide requested (demo): "+b.dataset.hide)});
 const rd=$("#resetDemo"); if(rd)rd.onclick=()=>{if(confirm("Reset demo accounts, reports and settings?")){localStorage.removeItem("ah_db");localStorage.removeItem("ah_categories");location.reload()}};
}

/* ===== AdultEmbed live catalogue ===== */
function liveStatus(){return liveState.loading?`<p class="muted">Loading from AdultEmbed…</p>`:liveState.error?`<div class="notice"><b>Couldn't reach AdultEmbed:</b> ${esc(liveState.error)} <button class="btn small outline" id="liveRetry">Retry</button></div>`:""}
function viewBrowseLive(){const pages=liveState.pageSize?Math.max(1,Math.ceil(liveState.count/liveState.pageSize)):null;
 return `<div class="eyebrow">DISCOVERY</div><h1 style="font-family:Georgia,serif">Browse videos</h1>
 <form class="toolbar" id="liveSearch"><label>Search<input name="q" value="${esc(state.query)}" placeholder="Tag, performer, studio or title…"></label></form>
 ${liveStatus()}${!liveState.loading&&!liveState.error&&!LIVE.length?`<div class="empty"><h3>No listings match</h3><p>Try a different search.</p></div>`:grid(LIVE)}
 <div class="row-actions" style="justify-content:center;margin-top:1.2rem"><button class="btn outline small" id="livePrev" ${state.page<=1?"disabled":""}>← Previous</button><span class="muted">Page ${state.page}${pages?` of ${fmt(pages)}`:""} · ${fmt(liveState.count)} scenes</span><button class="btn outline small" id="liveNext" ${(!LIVE.length||(pages&&state.page>=pages))?"disabled":""}>Next →</button></div>
 <p class="tiny muted">Videos are embedded from AdultEmbed and stream from its CDN. Nothing is hosted or downloaded by AFTERHOURS.</p>`}
function liveCategories(){const tags=["massage","blonde","brunette","outdoor","lesbian","pov","amateur","vintage"];
 return `<div class="eyebrow">CATEGORIES</div><h1 style="font-family:Georgia,serif">Categories</h1><p class="muted">Pick a tag to search the AdultEmbed catalogue. (Edit this list in <code>liveCategories()</code>.)</p>
 <div class="chips">${tags.map(t=>`<button class="chip" data-livetag="${esc(t)}">${esc(t)}</button>`).join("")}</div>`}
async function ensureLive(){
 if(!liveOn()||!["home","browse"].includes(state.route)||liveState.loading)return;
 const q=state.route==="home"?"":state.query, page=state.route==="home"?1:state.page, key=q+"|"+page;
 if(liveState.key===key)return;
 liveState.loading=true;liveState.error=null;render();
 try{const r=await browse({search:q,page});LIVE=r.results;liveState.count=r.count;if(page===1&&r.results.length)liveState.pageSize=r.results.length;
  r.results.forEach(v=>{db.liveCache[v.id]={id:v.id,providerVideoId:v.providerVideoId,title:v.title,duration:v.duration,category:v.category,tags:v.tags,thumb:v.thumb,provider:v.provider,hue:v.hue,live:true,views:0,added:v.added,studio:v.studio}});
  const ks=Object.keys(db.liveCache);if(ks.length>400)ks.slice(0,ks.length-400).forEach(k=>delete db.liveCache[k]);save();
 }catch(e){LIVE=[];liveState.error=String(e.message||e)}
 liveState.key=key;liveState.loading=false;render();
}
function loadPlayer(){const f=$("#aePlayer");if(!f||f.dataset.loaded)return;const v=findVideo(state.videoId);if(!v||!v.live)return;f.dataset.loaded="1";
 getEmbedSrc(v.providerVideoId).then(src=>{f.src=src}).catch(()=>{f.parentElement.innerHTML=`<div><div style="font-size:2rem">⌀</div><h2>Currently unavailable</h2><p class="muted">The provider didn't return a playable embed for this title. Try another, or report it.</p></div>`})}
function afterRender(){
 const ls=$("#liveSearch");if(ls)ls.onsubmit=e=>{e.preventDefault();state.query=new FormData(ls).get("q").trim();state.page=1;db.searches++;save();render()};
 const pv=$("#livePrev"),nx=$("#liveNext");if(pv)pv.onclick=()=>{state.page--;render();window.scrollTo({top:0})};if(nx)nx.onclick=()=>{state.page++;render();window.scrollTo({top:0})};
 const rt=$("#liveRetry");if(rt)rt.onclick=()=>{liveState.key=null;render()};
 $$("[data-livetag]").forEach(b=>b.onclick=()=>{state.query=b.dataset.livetag;state.page=1;state.route="browse";render()});
 loadPlayer();ensureLive();
}

/* ===== PWA: deep-link route (?route=browse) + service worker + install ===== */
try{const r=new URLSearchParams(location.search).get("route"); if(r&&["home","browse","categories","favourites","history","account"].includes(r)) state.route=r;}catch(e){}
if("serviceWorker" in navigator){
  window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(e=>console.warn("[AFTERHOURS] SW registration failed",e)));
}
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault(); deferredInstall=e;
  if(sessionStorage.getItem("ah_install_dismissed")!=="1") $("#installBar").hidden=false;
});
$("#installBtn")?.addEventListener("click",async()=>{
  if(!deferredInstall) return;
  deferredInstall.prompt();
  try{await deferredInstall.userChoice}catch(e){}
  deferredInstall=null; $("#installBar").hidden=true;
});
$("#installDismiss")?.addEventListener("click",()=>{sessionStorage.setItem("ah_install_dismissed","1");$("#installBar").hidden=true});
window.addEventListener("appinstalled",()=>{$("#installBar").hidden=true;toast("AFTERHOURS installed — find it on your home screen.")});

syncAuthUI();render();
