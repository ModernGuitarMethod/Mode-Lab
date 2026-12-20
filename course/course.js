/* Mode Lab Lessons: four-year weekly course (Year > Week browser, narration player, practice and study cards,
   Prove it tracker, results record and year certificates). Progress stays in this browser (localStorage). */
(function(){
"use strict";
var D=document, W=window, APP=D.getElementById("app");
var KEY="ml-course-v1", LKEY="ml-lesson-state-v1";
var IDX=null, BLOCKS={}, NARR={}, CUR=null;
function TOTAL(){ return (IDX && IDX.total) || 252; }
function $(id){ return D.getElementById(id); }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function strip(h){ var d=D.createElement("div"); d.innerHTML=h||""; return (d.textContent||"").trim(); }
/* ---------- state ---------- */
function load(){ try{ var o=JSON.parse(localStorage.getItem(KEY)||"null"); if(o&&o.v===1) return o; }catch(e){} return {v:1,cur:0,seen:{},done:{},items:{},hw:{},name:"",pos:{}}; }
var S=load(); if(!Array.isArray(S.styles)) S.styles=[];
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
function today(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function niceDate(iso){ if(!iso) return ""; var p=iso.split("-"); var M=["January","February","March","April","May","June","July","August","September","October","November","December"]; return (+p[2])+" "+M[(+p[1])-1]+" "+p[0]; }
function shortDate(iso){ if(!iso) return ""; var p=iso.split("-"); var M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]; return (+p[2])+" "+M[(+p[1])-1]+" "+p[0]; }
/* Test me results: Study Lab and the labs record a verified check per Mode Lab lesson in ml-lesson-state-v1 */
function testmeSync(){
  if(!IDX) return 0; var L={}, n=0;
  try{ L=(JSON.parse(localStorage.getItem(LKEY)||"{}")||{}).lessons||{}; }catch(e){ L={}; }
  IDX.years.forEach(function(Y){ Y.weeks.forEach(function(w){ w.items.forEach(function(it){
    var lid=it[3]; if(!lid || S.items[it[0]]) return;
    var c=(L[lid]||{}).check; if(c && c.status==="verified"){ var d=new Date(c.at||Date.now());
      S.items[it[0]]={date:d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),src:"testme"}; n++; }
  }); }); });
  if(n) save(); return n;
}
/* ---------- data ---------- */
function getJSON(u){ return fetch(u,{cache:"no-cache"}).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); }); }
function yearOf(w){ for(var i=0;i<IDX.years.length;i++){ var Y=IDX.years[i]; if(w>=Y.first&&w<=Y.last) return Y; } return null; }
function blockOf(w){ var Y=yearOf(w); if(!Y) return null; for(var i=0;i<Y.blocks.length;i++){ var b=Y.blocks[i]; if(w>=b.a&&w<=b.z) return b; } return null; }
function weekData(w){ var b=blockOf(w); if(!b) return Promise.reject(new Error("no week"));
  if(BLOCKS[b.f]) return Promise.resolve(BLOCKS[b.f][w]);
  return getJSON("course/data/w"+b.f+".json?h="+b.h).then(function(j){ var m={}; j.weeks.forEach(function(x){ m[x.w]=x; }); BLOCKS[b.f]=m; return m[w]; }); }
function narrData(w){ var b=blockOf(w); if(!b) return Promise.resolve(null);
  if(NARR[b.f]) return Promise.resolve(NARR[b.f][w]||null);
  return getJSON("course/data/n"+b.f+".json?h="+b.h).then(function(j){ NARR[b.f]=j.weeks; return j.weeks[w]||null; }); }
function idxItems(Y){ var a=[]; Y.weeks.forEach(function(w){ w.items.forEach(function(it){ a.push({id:it[0],name:it[1],where:it[2],lid:it[3],w:w.w}); }); }); return a; }
function yearCount(Y){ var all=idxItems(Y), d=all.filter(function(x){ return S.items[x.id]; }).length; return {all:all.length,done:d}; }
/* ---------- routing: ?w=N week, ?view=results, ?y=N year list. Every view opens at the top. ---------- */
function route(){ var q=new URLSearchParams(location.search); return {w:parseInt(q.get("w")||"0",10)||0, view:q.get("view")||"", y:parseInt(q.get("y")||"0",10)||0}; }
function go(qs, keep){ saveScroll(); narStop(true); gStop(); history.pushState({}, "", location.pathname+(qs?"?"+qs:"")); render(true); }
function saveScroll(){ try{ var st=JSON.parse(sessionStorage.getItem("ml-course-scroll")||"{}"); st[location.search||"home"]=Math.round(W.scrollY); sessionStorage.setItem("ml-course-scroll",JSON.stringify(st)); }catch(e){} }
function restoreScroll(){ try{ var st=JSON.parse(sessionStorage.getItem("ml-course-scroll")||"{}"), y=st[location.search||"home"]; if(y) W.scrollTo(0,y); }catch(e){} }
W.addEventListener("popstate",function(){ narStop(true); render(false); });
W.addEventListener("pagehide",function(){ saveScroll(); narStop(true); try{ gStop(); }catch(e){} });
W.addEventListener("pageshow",function(e){ if(e.persisted && IDX){ if(testmeSync()) render(false); } });
D.addEventListener("visibilitychange",function(){ if(!D.hidden && IDX && testmeSync()) render(false, true); });
D.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest("[data-go]"); if(!a) return;
  if(e.metaKey||e.ctrlKey||e.shiftKey) return;
  e.preventDefault(); go(a.getAttribute("data-go"));
});
D.addEventListener("click",function(e){ var a=e.target.closest&&e.target.closest(".go a, a.lab"); if(a){ saveScroll(); narStop(true); } }, true);
function render(fresh, quiet){
  var r=route(), y=W.scrollY;
  if(r.w) return renderWeek(r.w, fresh, quiet?y:null);
  if(r.view==="results") { renderResults(); return after(fresh, quiet?y:null); }
  renderHome(r.y); after(fresh, quiet?y:null);
}
function after(fresh, keepY){
  if(keepY!=null){ W.scrollTo(0,keepY); return; }
  if(fresh){ W.scrollTo(0,0); return; }
  var nav=(performance.getEntriesByType&&performance.getEntriesByType("navigation")[0])||{};
  if(nav.type==="back_forward"||history.state&&history.state.back) restoreScroll(); else W.scrollTo(0,0);
}
/* ---------- home: resume + Year > Week browser ---------- */
function renderHome(ySel){
  var cur=S.cur||0, Ycur=cur?yearOf(cur):null;
  var y=ySel||(Ycur?Ycur.year:1); var Y=IDX.years[y-1]||IDX.years[0];
  var curT=cur?(function(){ var t=""; IDX.years.forEach(function(Yy){ Yy.weeks.forEach(function(w){ if(w.w===cur) t=w.title; }); }); return t; })():"";
  var h='<section class="hero"><div class="intro"><div class="kicker">Lessons</div><h1>Your '+TOTAL()+'-lesson guitar course</h1>'+
    '<p>Short, guided 5-to-6-step lessons across four stages: tune up, jump straight into the right lab, play a real song in your style, and celebrate each win.</p>'+
    '<p>Every lesson is open. Start at Lesson 1, or jump straight to what you need.</p></div>'+
    '<div class="card resume">'+(cur?'<div class="kicker">Pick up where you left off</div><h2>Lesson '+cur+': '+esc(curT)+'</h2>':'<div class="kicker">Start here</div><h2>Lesson 1: '+esc(IDX.years[0].weeks[0].title)+'</h2>')+
    '<div class="row"><a class="btn fill" href="?w='+(cur||1)+'" data-go="w='+(cur||1)+'">'+(cur?'Continue Lesson '+cur:'Start Lesson 1')+'</a>'+
    '<a class="btn" href="?view=results" data-go="view=results">Results &amp; certificates</a></div></div></section>';
  h+='<div class="ytabs" role="tablist" aria-label="Stages">'+IDX.years.map(function(Yy){ var c=yearCount(Yy);
    return '<button type="button" role="tab" class="ytab'+(Yy.year===Y.year?' on':'')+'" aria-selected="'+(Yy.year===Y.year)+'" data-y="'+Yy.year+'">Stage '+Yy.year+'<small>Lessons '+Yy.first+'–'+Yy.last+' · '+c.done+'/'+c.all+' proved</small></button>'; }).join("")+'</div>';
  var c=yearCount(Y);
  h+='<div class="yhead"><h2>Stage '+Y.year+' · '+esc(Y.cert.title)+'</h2><div class="meter" title="'+c.done+' of '+c.all+' Prove it items dated"><i style="width:'+(c.all?Math.round(100*c.done/c.all):0)+'%"></i></div></div>';
  Y.blocks.forEach(function(b){
    h+='<div class="block">Lessons '+b.a+' to '+b.z+'</div><div class="weeks">';
    Y.weeks.forEach(function(w){ if(w.w<b.a||w.w>b.z) return;
      var n=w.items.length, d=w.items.filter(function(it){ return S.items[it[0]]; }).length, done=!!S.done[w.w];
      var st=done?'&#10003; Done':(n?d+'/'+n+' proved':(S.seen[w.w]?'Opened':''));
      h+='<a class="wk'+(w.w===cur?' cur':'')+(done?' done':'')+'" href="?w='+w.w+'" data-go="w='+w.w+'"><span class="n">'+w.w+'</span><span class="t">'+esc(w.title)+'<span class="s">'+esc(w.song||"")+'</span></span><span class="st">'+st+'</span></a>';
    });
    h+='</div>';
  });
  h+='<div class="links" style="margin-top:22px"><a class="btn sm" href="Study-Lab-v'+VER()+'.html#hubGrid">Study Lab subjects</a><a class="btn sm" href="?view=results" data-go="view=results">Results record</a></div>';
  APP.innerHTML=h;
  [].forEach.call(APP.querySelectorAll(".ytab"),function(b){ b.addEventListener("click",function(){ var yy=+b.getAttribute("data-y"); history.replaceState({}, "", location.pathname+"?y="+yy); renderHome(yy); }); });
}
function VER(){ return (D.querySelector('header .rail-right a[href*="Mode-Lab-v"]')||{getAttribute:function(){return "Mode-Lab-v1.93.html";}}).getAttribute("href").replace(/^.*-v([\d.]+)\.html.*$/,"$1"); }
/* ---------- week ---------- */
var KLABEL={check:"Check-in",skill:"New skill",song:"Song study",create:"Create",practice:"Practice and study",prove:"Prove it"};
function blocksHTML(bl){ return (bl||[]).map(function(b){
  if(b[0]==="p") return "<p>"+b[1]+"</p>";
  if(b[0]==="code") return "<pre>"+esc(b[1])+"</pre>";
  if(b[0]==="ul") return "<ul>"+b[1].map(function(x){ return "<li>"+x+"</li>"; }).join("")+"</ul>";
  if(b[0]==="ol") return "<ol>"+(b[2]||b[1]).map(function(x){ return "<li>"+x+"</li>"; }).join("")+"</ol>";
  if(b[0]==="quote") return '<p class="note">'+b[1]+"</p>";
  if(b[0]==="table") return '<div style="overflow-x:auto"><table class="rtable">'+b[1].map(function(r,i){ return "<tr>"+r.map(function(c){ return (i?"<td>":"<th>")+c+(i?"</td>":"</th>"); }).join("")+"</tr>"; }).join("")+"</table></div>";
  return ""; }).join(""); }
function linksHTML(ls, ctx){ if(!ls||!ls.length) return ""; var g=ctx&&/Genre(<\/b>|<\/strong>|\*\*)?\s/i.test(ctx); return '<div class="go">'+ls.map(function(l){ var j=/[?&]lab=jam\b/.test(l.href); return '<a href="'+esc(j?jamHref(l.href,ctx):l.href)+'"'+(j?' data-jbase="'+esc(l.href)+'"'+(g?' data-jctx="1"':''):'')+' target="_top">'+esc(l.label)+'</a>'; }).join("")+'</div>'; }
function stepsHTML(st, k){ if(!st||!st.length) return ""; return '<ol class="steps" data-list="'+k+'">'+st.map(function(s){ return "<li>"+s.h+linksHTML(s.links, s.h)+"</li>"; }).join("")+"</ol>"; }
var ASIDE_ICON={"Story corner":"&#128214;","Where this music comes from":"&#127759;","Practice and rehearsal":"&#127928;"};
function asidesHTML(as){ if(!as||!as.length) return ""; return as.map(function(a){
  var t=a.title?a.title.charAt(0).toUpperCase()+a.title.slice(1):"";
  return '<aside class="story" data-t="'+esc(a.type)+'"><div class="st-top"><span class="st-ic" aria-hidden="true">'+(ASIDE_ICON[a.type]||"&#9733;")+'</span><span class="st-kind">'+esc(a.type)+'</span>'+(a.tag?'<span class="st-tag">'+a.tag+'</span>':'')+'</div>'+
    (t?'<h3>'+t+'</h3>':'')+(a.why?'<p><span class="lbl">Why this matters: </span>'+a.why+'</p>':'')+blocksHTML(a.body)+(a.sources?'<p class="st-src">Sources: '+a.sources+'</p>':'')+'</aside>'; }).join(""); }
function withAsides(html,s){ return s.asides&&s.asides.length?html.replace(/<\/section>$/, asidesHTML(s.asides)+"</section>"):html; }
function taskHTML(s){
  var h='<section class="sec" data-k="'+s.kind+'" id="sec-'+s.kind+'"><div class="tag">'+KLABEL[s.kind]+(s.time?'<span class="time">'+esc(s.time)+'</span>':'')+'</div>';
  h+='<h2>'+(s.sub||KLABEL[s.kind])+'</h2>';
  if(s.why) h+='<p><span class="lbl">Why this matters: </span>'+s.why+'</p>';
  if(s.outcome) h+='<p class="outcome"><span class="lbl">By the end of this you\'ll be able to: </span>'+s.outcome+'</p>';
  if(s.kind==="check"){ h+=stepsHTML(s.steps,"check"); }
  if(s.explain&&s.explain.length) h+='<h3>What it is</h3>'+blocksHTML(s.explain);
  if((s.show&&s.show.length)||(s.showx&&s.showx.length)) h+='<h3>Show steps: watch and listen</h3>'+stepsHTML(s.show,"show")+blocksHTML(s.showx)+linksHTML(s.showx_links);
  if((s.try&&s.try.length)||(s.tryx&&s.tryx.length)) h+='<h3>Try steps: your turn</h3>'+stepsHTML(s.try,"try")+blocksHTML(s.tryx);
  if(s.fixes&&s.fixes.length) h+='<details class="fx"><summary>Quick tips for a clean sound</summary><ul class="fixes">'+s.fixes.map(function(x){ return "<li>"+x+"</li>"; }).join("")+"</ul></details>";
  if(s.note) h+='<div class="note">'+blocksHTML(s.note)+'</div>';
  if(s.more) h+=blocksHTML(s.more);
  if(s.menu) h+='<div class="smenu" data-sec="'+s.kind+'">'+menuHTML(s.menu)+'</div>';
  return h+'</section>';
}
function hwHTML(s, w){
  var days=S.hw[w]||[], n=days.filter(Boolean).length;
  var h='<section class="sec" data-k="practice" id="sec-practice"><div class="tag">Practice and study</div><h2>'+(s.sub||"This week")+'</h2>';
  if(s.why) h+='<p><span class="lbl">Why this order: </span>'+s.why+'</p>';
  h+='<div class="hwdays" role="group" aria-label="Practice days"><b style="margin-right:4px">Practice days</b>';
  for(var i=0;i<5;i++) h+='<button type="button" class="day'+(days[i]?' on':'')+'" data-day="'+i+'" aria-pressed="'+!!days[i]+'" aria-label="Day '+(i+1)+'">'+(i+1)+'</button>';
  h+='<span class="muted" id="hwn">'+n+' of 3 to 5 days</span></div><div class="hwgrid">';
  (s.rows||[]).forEach(function(r){
    h+='<div class="hw"><div class="top"><span class="part">'+r.part+'</span><span class="min">'+r.min+' min</span></div><p class="what">'+r.what+'</p>'+linksHTML(r.links)+
      (r.done?'<p class="done"><b>Done when: </b>'+r.done+'</p>':'')+(r.why?'<details><summary>Why</summary><p>'+r.why+'</p></details>':'')+'</div>';
  });
  h+='</div>';
  if(s.more) h+=blocksHTML(s.more);
  if(s.bring) h+='<div class="bring"><span class="lbl">Bring to your next check-in: </span>'+s.bring+'</div>';
  return h+'</section>';
}
function itemStatus(it){
  var r=S.items[it.id];
  if(r) return '<span class="ok">&#10003; Passed '+esc(shortDate(r.date))+'</span><span class="src">'+(r.src==="testme"?"Test me":"Self-marked")+'</span>'+
    '<label class="muted" style="font-size:14px">Date <input type="date" data-date="'+esc(it.id)+'" value="'+esc(r.date)+'" max="'+today()+'"/></label><button type="button" class="btn sm" data-undo="'+esc(it.id)+'">Undo</button>';
  return '<button type="button" class="btn sm fill" data-pass="'+esc(it.id)+'">I passed this today</button>'+(it.lid?'<span class="muted" style="font-size:14px">A pass in Test me is recorded here automatically.</span>':'');
}
function proveHTML(s){
  var h='<section class="sec" data-k="prove" id="sec-prove"><div class="tag">Prove it</div><h2>Show you\'ve got it</h2>';
  if(s.why) h+='<p><span class="lbl">Why this matters: </span>'+s.why+'</p>';
  if(s.intro) h+=blocksHTML(s.intro);
  if(s.items.length){ h+='<div class="items">'+s.items.map(function(it){
    return '<div class="item'+(S.items[it.id]?' ok':'')+'" id="it-'+esc(it.id)+'"><h4>'+it.n+'. '+esc(it.name)+'</h4>'+(it.where?'<p class="where">'+esc(it.where)+'</p>':'')+
      (it.why?'<p><span class="lbl">Why this matters: </span>'+it.why+'</p>':'')+stepsHTML(it.steps,"item")+(it.more?blocksHTML(it.more):'')+
      (it.pass?'<p class="pass"><span class="lbl">You pass when: </span>'+it.pass+'</p>':'')+'<div class="status" data-st="'+esc(it.id)+'">'+itemStatus(it)+'</div></div>'; }).join("")+'</div>'; }
  return h+'</section>';
}
function renderWeek(w, fresh, keepY){
  var Y=yearOf(w); if(!Y){ history.replaceState({}, "", location.pathname); return render(true); }
  return weekData(w).then(function(W0){
    CUR=W0; S.cur=w; S.seen[w]=S.seen[w]||Date.now(); save();
    var tot=TOTAL(), prev=w>1?w-1:0, next=w<tot?w+1:0;
    var h='<nav class="crumbs" aria-label="Course"><a class="btn sm" href="?y='+Y.year+'" data-go="y='+Y.year+'">&#8592; Stage '+Y.year+' lessons</a>'+
      (prev?'<a class="btn sm" href="?w='+prev+'" data-go="w='+prev+'">Lesson '+prev+'</a>':'')+(next?'<a class="btn sm" href="?w='+next+'" data-go="w='+next+'">Lesson '+next+' &#8594;</a>':'')+'</nav>';
    h+='<div class="whead"><div class="kicker">Stage '+Y.year+' · Lesson '+w+' of '+tot+(W0.unit?' · '+esc(W0.unit):'')+'</div><h1>'+esc(W0.title)+'</h1></div>';
    h+='<section class="guide" id="guide" aria-label="Guided lesson" aria-live="polite"><p class="muted">Loading lesson…</p></section>';
    APP.innerHTML=h; D.title="Lesson "+w+" · Lessons · Mode Lab";
    wireWeek(w);
    after(fresh, keepY);
  }).catch(function(e){ APP.innerHTML='<div class="card"><h2>That lesson didn\'t load</h2><p class="muted">Check your connection, then try again.</p><a class="btn" href="Lessons.html">Back to lessons</a></div>'; after(true); });
}
function wireWeek(w){
  guideInit(w);
  APP.addEventListener("click",itemClick);
  APP.addEventListener("change",itemChange);
}
function findItem(id){ var it=null; if(!CUR) return null; CUR.sections.forEach(function(s){ (s.items||[]).forEach(function(x){ if(x.id===id) it=x; }); }); return it; }
function refreshItem(id){ var it=findItem(id), st=D.querySelector('[data-st="'+id+'"]'); if(!it||!st) return; st.innerHTML=itemStatus(it); var card=$("it-"+id); if(card) card.classList.toggle("ok",!!S.items[id]); }
function itemClick(e){
  var p=e.target.closest&&e.target.closest("[data-pass]"), u=e.target.closest&&e.target.closest("[data-undo]");
  if(p){ var id=p.getAttribute("data-pass"); S.items[id]={date:today(),src:"self"}; save(); refreshItem(id); toast("Saved in your results record"); checkCert(); }
  if(u){ var id2=u.getAttribute("data-undo"); delete S.items[id2]; save(); refreshItem(id2); }
}
function itemChange(e){ var d=e.target.getAttribute&&e.target.getAttribute("data-date"); if(!d) return; var v=e.target.value; if(/^\d{4}-\d{2}-\d{2}$/.test(v) && S.items[d]){ S.items[d].date=v; save(); refreshItem(d); } }
function checkCert(){ if(!CUR) return; var Y=yearOf(CUR.w), c=yearCount(Y); if(c.all && c.done===c.all) toast("Every Year "+Y.year+" item is proved. Your certificate is ready in Results."); }
var toastT=0; function toast(t){ var el=$("mlToast"); if(!el){ el=D.createElement("div"); el.id="mlToast"; el.className="toast"; el.setAttribute("role","status"); D.body.appendChild(el); } el.textContent=t; el.hidden=false; clearTimeout(toastT); toastT=setTimeout(function(){ el.hidden=true; },2600); }
/* ---------- results record + certificates ---------- */
function renderResults(){
  testmeSync();
  var h='<nav class="crumbs"><a class="btn sm" href="Lessons.html" data-go="">&#8592; All lessons</a></nav><div class="whead"><div class="kicker">Results record</div><h1>Results and certificates</h1>'+
    '<p class="meta">Each Prove it item gets the date you passed it. When every item in a year has a date, that year\'s certificate is yours. Songs, improvising and composing are never tested.</p></div>';
  h+='<div class="tools"><button type="button" class="btn sm" id="exCsv">Download results (CSV)</button><button type="button" class="btn sm" id="exJson">Back up progress (file)</button><label class="btn sm" for="imJson">Restore from a backup</label><input type="file" id="imJson" accept="application/json,.json" hidden/></div>';
  IDX.years.forEach(function(Y){
    var items=idxItems(Y), c=yearCount(Y), ready=c.all&&c.done===c.all;
    h+='<section class="rsec card" id="year-'+Y.year+'"><h2>Year '+Y.year+' · '+esc(Y.cert.title)+'</h2><p class="muted" style="margin:0 0 10px">'+c.done+' of '+c.all+' items proved</p>'+
      '<div class="meter" style="max-width:none;margin-bottom:14px"><i style="width:'+(c.all?Math.round(100*c.done/c.all):0)+'%"></i></div>';
    h+='<div class="cert"><img src="course/cert/assets/flask-logo.png" alt=""/><div><b>'+esc(Y.cert.title)+' certificate</b><div class="muted" style="font-size:15px">'+(ready?'Every item is proved. Type your name the way you want it printed.':'Ready when all '+c.all+' items have a date. '+(c.all-c.done)+' to go.')+'</div>'+
      (ready?'<div class="f"><input type="text" maxlength="40" placeholder="Your name" aria-label="Your name for the certificate" data-name="'+Y.year+'" value="'+esc(S.name||"")+'"/><button type="button" class="btn fill" data-cert="'+Y.year+'">Get my certificate</button></div>':'')+'</div></div>';
    h+='<details'+(ready?'':' open')+'><summary>Items ('+c.all+')</summary><div style="overflow-x:auto"><table class="rtable"><tr><th>Week</th><th>Item</th><th class="wcol">Where</th><th>Passed</th></tr>'+
      items.map(function(it){ var r=S.items[it.id]; return '<tr><td><a href="?w='+it.w+'" data-go="w='+it.w+'">'+it.w+'</a></td><td>'+esc(it.name)+'</td><td class="wcol muted">'+esc(it.where)+'</td><td class="d">'+(r?esc(shortDate(r.date))+(r.src==="testme"?' <span class="src">Test me</span>':''):'<span class="open">Not yet</span>')+'</td></tr>'; }).join("")+'</table></div></details></section>';
  });
  APP.innerHTML=h; D.title="Results · Lessons · Mode Lab";
  $("exCsv").addEventListener("click",exportCSV); $("exJson").addEventListener("click",exportJSON);
  $("imJson").addEventListener("change",importJSON);
  [].forEach.call(APP.querySelectorAll("[data-cert]"),function(b){ b.addEventListener("click",function(){ var y=+b.getAttribute("data-cert"), inp=APP.querySelector('[data-name="'+y+'"]'), nm=(inp&&inp.value||"").trim();
    if(!nm){ toast("Type your name first"); if(inp) inp.focus(); return; }
    S.name=nm; save(); openCert(y,nm); }); });
}
function lastDate(Y){ var m=""; idxItems(Y).forEach(function(it){ var r=S.items[it.id]; if(r&&r.date>m) m=r.date; }); return m||today(); }
function openCert(y,nm){
  var Y=IDX.years[y-1], d=lastDate(Y), code=["Y1","Y2","Y3","GR"][y-1];
  var num="ML-"+code+"-"+d.slice(0,4)+"-"+(S.certNo&&S.certNo[y]||(function(){ var n=String(Math.floor(1000+Math.random()*9000)); S.certNo=S.certNo||{}; S.certNo[y]=n; save(); return n; })());
  location.href="course/cert/certificate.html?stage="+encodeURIComponent(Y.cert.id)+"&name="+encodeURIComponent(nm)+"&date="+encodeURIComponent(niceDate(d))+"&number="+encodeURIComponent(num);
}
function dl(name,type,text){ var b=new Blob([text],{type:type}), u=URL.createObjectURL(b), a=D.createElement("a"); a.href=u; a.download=name; D.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); },1500); }
function csvq(s){ s=String(s==null?"":s); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; }
function exportCSV(){
  var rows=[["student","year","week","item_id","item","where","date_passed","source"]];
  IDX.years.forEach(function(Y){ idxItems(Y).forEach(function(it){ var r=S.items[it.id]; rows.push([S.name||"",Y.year,it.w,it.id,it.name,it.where,r?r.date:"",r?(r.src==="testme"?"Test me":"self-marked"):""]); }); });
  dl("mode-lab-results.csv","text/csv",rows.map(function(r){ return r.map(csvq).join(","); }).join("\n")+"\n");
}
function exportJSON(){ dl("mode-lab-lessons-progress.json","application/json",JSON.stringify(S,null,1)); }
function importJSON(e){ var f=e.target.files&&e.target.files[0]; if(!f) return; var rd=new FileReader(); rd.onload=function(){ try{ var o=JSON.parse(rd.result); if(!o||o.v!==1||typeof o.items!=="object") throw 0;
  Object.keys(o.items).forEach(function(k){ var a=o.items[k], b=S.items[k]; if(a&&/^\d{4}-\d{2}-\d{2}$/.test(a.date)&&(!b||a.date<b.date)) S.items[k]={date:a.date,src:a.src==="testme"?"testme":"self"}; });
  ["done","seen","hw"].forEach(function(k){ if(o[k]&&typeof o[k]==="object") Object.keys(o[k]).forEach(function(x){ if(!S[k][x]) S[k][x]=o[k][x]; }); });
  if(!S.name&&typeof o.name==="string") S.name=o.name.slice(0,40);
  if(!(S.styles&&S.styles.length)&&Array.isArray(o.styles)) S.styles=o.styles.filter(function(x){ return STYLE_OK[x]; }).slice(0,12); save(); renderResults(); toast("Progress restored"); }catch(err){ toast("That file isn't a Mode Lab progress backup"); } }; rd.readAsText(f); }

/* ---------- song menus and "Your styles" (Dale, 12 Dec 2026): saved in ml-course-v1 as S.styles, so backup and restore carry it ---------- */
var STYLES=[["rock","Rock"],["metal","Metal"],["punk","Punk"],["indie","Indie"],["pop","Pop"],["funk","Funk"],["blues","Blues"],["folk","Folk"],["country","Country"],["jazz","Jazz"],["rnb","R&B and soul"],["latin","Latin"]];
var STYLE_OK={}; STYLES.forEach(function(x){ STYLE_OK[x[0]]=1; });
var JAMG={rock:"rock",metal:"metal",punk:"rock",indie:"rock",pop:"folk",funk:"funk",blues:"blues",folk:"folk",country:"country",jazz:"jazz",rnb:"funk",latin:"explore"};
function myStyles(){ return (S.styles||[]).filter(function(x){ return STYLE_OK[x]; }); }
function styleName(k){ for(var i=0;i<STYLES.length;i++) if(STYLES[i][0]===k) return STYLES[i][1]; return k; }
function jamHref(base, ctx){
  if(!/[?&]lab=jam\b/.test(base) || /[?&]genre=/.test(base)) return base;
  if(ctx && /Genre(<\/b>|<\/strong>|\*\*)?\s/i.test(ctx)) return base; /* the step already names a Jam Lab genre */
  var st=myStyles(); if(!st.length) return base;
  return base+"&genre="+encodeURIComponent(JAMG[st[0]]||"explore");
}
function jamRefresh(){ [].forEach.call(D.querySelectorAll("a[data-jbase]"),function(a){ a.setAttribute("href", jamHref(a.getAttribute("data-jbase"), a.getAttribute("data-jctx")==="1"?"Genre ":"")); }); }
function menuItem(it){
  return '<li class="sm-it"><div class="sm-t"><b>'+esc(it.t)+'</b><span class="sm-a">'+esc(it.a)+'</span></div>'+
    '<div class="sm-meta"><span class="sm-g">'+esc(it.g)+'</span>'+(it.later?'<span class="sm-later">Ready from week '+it.later+'</span>':'')+'</div>'+
    (it.note&&!it.later?'<p class="sm-note">'+esc(it.note)+'</p>':'')+
    (it.href?'<a class="sm-link" href="'+esc(it.href)+'" target="_blank" rel="noopener">Find a licensed tab &#8599;</a>':'')+'</li>';
}
function menuHTML(m){
  var st=myStyles(), mine=[], other=[];
  m.items.forEach(function(it,i){ var best=99; (it.s||[]).forEach(function(x){ var k=st.indexOf(x); if(k>=0&&k<best) best=k; }); (st.length&&best<99?mine:other).push({it:it,b:best,i:i}); });
  mine.sort(function(a,b){ return (a.it.later?1:0)-(b.it.later?1:0)||a.b-b.b||a.i-b.i; });
  var h='<div class="sm-head"><h3>Song menu</h3><button type="button" class="btn sm sm-stbtn" data-styles-toggle aria-expanded="false">'+(st.length?'Your styles: '+esc(st.map(styleName).join(", ")):'Choose your styles')+'</button></div>';
  h+='<div class="sm-styles" hidden><p class="muted">Tap the styles you like. Songs in your styles come first, and Jam Lab links start in your first style. You can change this any time.</p><div class="sm-chips">'+
    STYLES.map(function(x){ var on=st.indexOf(x[0])>=0; return '<button type="button" class="chip sm-chip'+(on?' on':'')+'" data-style="'+x[0]+'" aria-pressed="'+on+'">'+esc(x[1])+'</button>'; }).join("")+
    '</div><button type="button" class="btn sm" data-styles-clear>Clear my styles</button></div>';
  h+='<p class="muted sm-lead">Pick one song, bring your own, or use the Mode Lab option. The skill is the same whichever you choose.</p>';
  if(!m.items.length) h+='<p class="sm-none">No set songs for this one. Bring your own, or use the Mode Lab option below.</p>';
  if(mine.length) h+='<p class="sm-sub">Your styles</p><ul class="sm-list">'+mine.map(function(x){ return menuItem(x.it); }).join("")+'</ul>';
  if(other.length) h+=(mine.length?'<p class="sm-sub">Other styles</p>':'')+'<ul class="sm-list">'+other.map(function(x){ return menuItem(x.it); }).join("")+'</ul>';
  h+='<details class="sm-byo"'+(m.first?' open':'')+'><summary>Bring your own song</summary><p class="muted">'+esc(m.byo.name)+'</p><ol>'+m.byo.steps.map(function(x){ return "<li>"+esc(x)+"</li>"; }).join("")+'</ol></details>';
  h+='<p class="sm-fb"><span class="lbl">Mode Lab option (no song needed): </span>'+esc(m.fallback)+'</p>';
  h+='<p class="sm-legal">Song names and links only. Mode Lab never shows the tab of a real song, so get it from a licensed site.</p>';
  return h;
}
function menusRefresh(){ if(!CUR) return; var sm=null; (CUR.sections||[]).forEach(function(x){ if(x.menu && !sm) sm=x.menu; }); [].forEach.call(D.querySelectorAll(".smenu"),function(el){ if(!sm) return; var stBox=el.querySelector(".sm-styles"), open=stBox?!stBox.hidden:false; el.innerHTML=menuHTML(sm); if(open){ var nb=el.querySelector(".sm-styles"), tb=el.querySelector("[data-styles-toggle]"); if(nb) nb.hidden=false; if(tb) tb.setAttribute("aria-expanded","true"); } }); jamRefresh(); }
D.addEventListener("click",function(e){
  var t=e.target.closest&&e.target.closest("[data-styles-toggle],[data-style],[data-styles-clear]"); if(!t) return;
  e.preventDefault();
  if(t.hasAttribute("data-styles-toggle")){ var box=t.closest(".smenu").querySelector(".sm-styles"); box.hidden=!box.hidden; t.setAttribute("aria-expanded",String(!box.hidden)); return; }
  if(t.hasAttribute("data-styles-clear")){ S.styles=[]; save(); menusRefresh(); toast("Styles cleared"); return; }
  var k=t.getAttribute("data-style"), a=myStyles(), i=a.indexOf(k); if(i>=0) a.splice(i,1); else a.push(k); S.styles=a; save(); menusRefresh();
});

/* ---------- streamlined 5-6 step guided lesson (v2) ---------- */
var GUIDE={}, GW=0, GI=0, GS=[], GNAR=null, gTalking=false;
var GV="2.0";
var GLAB={study:"Study Lab",fret:"Fret Lab",jam:"Jam Lab",chord:"Chord Lab",tab:"Tab Lab",song:"Songwriter Lab",mode:"Mode Lab","3d":"3D Lab"};
function guideData(w){ var b=blockOf(w); if(!b) return Promise.resolve(null);
  if(GUIDE[b.f]) return Promise.resolve(GUIDE[b.f][w]||null);
  return getJSON("course/data/g"+b.f+".json?v="+GV+"&h="+b.h).then(function(j){ GUIDE[b.f]=j.weeks; return j.weeks[w]||null; }).catch(function(){ GUIDE[b.f]={}; return null; }); }
function gState(w){ S.guide=S.guide||{}; var g=S.guide[w]; if(!g||typeof g!=="object") g=S.guide[w]={s:0,seen:{}}; g.seen=g.seen||{}; return g; }
function gSay(t){ return String(t||"").replace(/\{T\}/g, teacherName()); }
function gSpeech(t){ return gSay(t).replace(/\bBri\b/g,"Bree"); }
function gHref(href, cue){
  var h=href||""; if(!h) return "";
  if(/[?&]lab=jam\b/.test(h)) h=jamHref(h,"");
  var sep=h.indexOf("?")>=0?"&":"?";
  var qs="mlw="+GW+"&mls="+(GI+1)+"&mln="+GS.length;
  if(cue) qs+="&mlc="+encodeURIComponent(cue.slice(0,140));
  return h+sep+qs;
}
function gNarr(){ if(GNAR||!W.MLNarrator) return GNAR; GNAR=W.MLNarrator.create({ talking:function(on){ gTalking=!!on; var b=$("gVoice"); if(b) b.classList.toggle("talking",!!on); }, isTalking:function(){ return gTalking; } }); return GNAR; }
function gSpeak(){ var N=gNarr(), st=GS[GI]; if(!st) return; if(N && N.hasTTS && voiceOn()){ try{ N.stop(); }catch(e){} N.speak(gSpeech((st.title?st.title+". ":"")+st.say)); } }
function gStop(){ if(GNAR) try{ GNAR.stop(); }catch(e){} gTalking=false; }

function gFindMenu(){ if(!CUR) return null; for(var i=0;i<(CUR.sections||[]).length;i++){ if(CUR.sections[i].menu) return CUR.sections[i].menu; } return null; }
function gFindSec(kind){ if(!CUR) return null; for(var i=0;i<(CUR.sections||[]).length;i++){ if(CUR.sections[i].kind===kind) return CUR.sections[i]; } return null; }

function gDaysHTML(w){
  var days=S.hw[w]||[0,0,0,0,0], n=days.filter(Boolean).length;
  var h='<div class="hwdays g-days" role="group" aria-label="Practice days"><b style="margin-right:4px">Practice days</b>';
  for(var i=0;i<5;i++) h+='<button type="button" class="day'+(days[i]?' on':'')+'" data-day="'+i+'" aria-pressed="'+!!days[i]+'" aria-label="Day '+(i+1)+'">'+(i+1)+'</button>';
  h+='<span class="muted" id="hwn">'+n+' of 3 to 5 days</span></div>';
  return h;
}

function gCheckHTML(w){
  var prove=gFindSec("prove"), prac=gFindSec("practice"), h='<div class="g-in-check">';
  if(prove && prove.items && prove.items.length){
    h+='<div class="g-sub">Prove it</div><div class="g-items">';
    prove.items.forEach(function(it){
      h+='<div class="item'+(S.items[it.id]?' ok':'')+'" id="it-'+esc(it.id)+'">'+
        '<div class="g-it-name"><b>'+esc(it.name)+'</b>'+(it.where?' <span class="muted">· '+esc(it.where)+'</span>':'')+'</div>'+
        (it.pass?'<p class="pass"><span class="lbl">Pass when: </span>'+it.pass+'</p>':'')+
        '<div class="status" data-st="'+esc(it.id)+'">'+itemStatus(it)+'</div></div>';
    });
    h+='</div>';
  }
  h+='<div class="g-sub" style="margin-top:14px">Practice and study</div>';
  h+=gDaysHTML(w);
  if(prac && prac.rows && prac.rows.length){
    h+='<ul class="g-prac-list">'+prac.rows.slice(0,4).map(function(r){
      return '<li><b>'+esc(strip(r.part))+'</b> <span class="muted">('+esc(r.min)+' min)</span> — '+strip(r.what)+'</li>';
    }).join("")+'</ul>';
  }
  h+='</div>';
  return h;
}

function guideRender(speak){
  var el=$("guide"); if(!el) return; var st=GS[GI]; if(!st){ el.hidden=true; return; }
  var g=gState(GW), seen=!!g.seen[GI], n=GS.length, tg=teacherGender(), tot=TOTAL();

  // Auto-mark lesson done on reaching the Done card
  if(st.k==="done" && !S.done[GW]){ S.done[GW]=Date.now(); g.seen[GI]=1; save(); }

  var h='<div class="g-top">'+
    '<span class="g-count">Step '+(GI+1)+' of '+n+'</span>'+
    '<span class="g-teacher" role="group" aria-label="Your guide"><button type="button" data-gt="f" aria-pressed="'+(tg==="f")+'">Bri</button><button type="button" data-gt="m" aria-pressed="'+(tg==="m")+'">Jules</button></span>'+
    '<button type="button" class="g-ico" id="gVoice" aria-label="'+(voiceOn()?"Hear this step again":"Voice is off")+'">'+(voiceOn()?"&#128266;":"&#128263;")+'</button>'+
  '</div>';

  // Named clickable step pills with instant ✓ ticks
  h+='<div class="g-pills" role="tablist" aria-label="Lesson steps">'+GS.map(function(x,i){
    var isDone=!!g.seen[i] || i<GI;
    var cls="g-pill"+(i===GI?" on":(isDone?" done":""));
    var lbl=x.pill || (x.k?x.k.charAt(0).toUpperCase()+x.k.slice(1):"Step "+(i+1));
    return '<button type="button" class="'+cls+'" data-gstep="'+i+'" aria-selected="'+(i===GI)+'">'+(isDone && i!==GI?'<span class="g-tick" aria-hidden="true">&#10003;</span> ':'')+esc(lbl)+'</button>';
  }).join("")+'</div>';

  if(st.k==="done"){
    var nextW=GW<tot?GW+1:0;
    h+='<div class="g-done-card">'+
      '<div class="g-win-badge" aria-hidden="true">&#10003;</div>'+
      '<h2 class="g-title">'+esc(st.title||("Lesson "+GW+" complete!"))+'</h2>'+
      '<p class="g-say">'+esc(gSay(st.say))+'</p>'+
      (st.unlock?'<div class="g-unlock"><span class="g-unlock-lbl">Unlocked</span> '+esc(st.unlock)+'</div>':'')+
      gDaysHTML(GW)+
      '<div class="g-acts g-done-acts">'+
        '<button type="button" class="btn g-back" id="gBack">&#8592; Back</button>'+
        (nextW?'<a class="btn fill g-start-next" href="?w='+nextW+'" data-go="w='+nextW+'">Start Lesson '+nextW+' &#8594;</a>':
               '<a class="btn fill g-start-next" href="?view=results" data-go="view=results">View Results &amp; Certificate &#8594;</a>')+
      '</div></div>';
  } else {
    h+='<h2 class="g-title">'+esc(st.title||"")+'</h2>';
    h+='<p class="g-say">'+esc(gSay(st.say))+'</p>';

    if(st.tips && st.tips.length){
      h+='<details class="g-tips"><summary>Tips ('+st.tips.length+')</summary><ul>'+st.tips.map(function(p){ return '<li>'+esc(p)+'</li>'; }).join("")+'</ul></details>';
    }

    var primary="";
    if(st.href){
      var lab=GLAB[st.lab]||"the lab";
      var btnTxt=seen?(st.btn||"Open "+lab)+" again":(st.btn||"Open "+lab);
      primary='<a class="btn '+(seen?'':'fill ')+'g-open" id="gOpen" href="'+esc(gHref(st.href, st.cue))+'" data-jbase="'+esc(st.href)+'" target="_top">'+esc(btnTxt)+' &#8599;</a>';
    }
    var secondary="";
    if(st.altHref){
      secondary='<a class="btn g-alt" id="gOpenAlt" href="'+esc(gHref(st.altHref, st.altCue||st.cue))+'" target="_top">'+esc(st.altBtn||"Open lab")+' &#8599;</a>';
    }

    if(primary || secondary){
      h+='<div class="g-launch">'+primary+secondary+'</div>';
    }

    if(st.showMenu){
      var sm=gFindMenu();
      if(sm) h+='<div class="smenu g-in-menu" data-sec="song">'+menuHTML(sm)+'</div>';
    }

    if(st.showCheck){
      h+=gCheckHTML(GW);
    }

    var nextCls=(!st.href || seen)?"btn fill g-next":"btn g-next";
    h+='<div class="g-acts">'+
      '<button type="button" class="btn g-back" id="gBack"'+(GI?'':' disabled')+'>&#8592; Back</button>'+
      '<button type="button" class="'+nextCls+'" id="gNext">'+(GI<n-1?'Next &#8594;':'Finish')+'</button>'+
    '</div>';
  }

  el.innerHTML=h; el.hidden=false;
  if(speak) gSpeak();
}

function guideGo(i, speak){
  gStop();
  var g=gState(GW);
  if(i>GI) g.seen[GI]=1;
  GI=Math.max(0,Math.min(GS.length-1,i));
  g.s=GI; save();
  guideRender(speak);
  var el=$("guide"); if(el){ var r=el.getBoundingClientRect(); if(r.top<0) el.scrollIntoView({behavior:"smooth",block:"start"}); }
}

function guideInit(w){
  var el=$("guide"); if(!el) return;
  guideData(w).then(function(steps){
    if(!steps||!steps.length){ el.innerHTML='<p class="muted">Lesson steps are loading…</p>'; return; }
    GW=w; GS=steps; var g=gState(w), q=new URLSearchParams(location.search);
    var sp=parseInt(q.get("step")||"0",10), dn=parseInt(q.get("done")||"0",10);
    if(dn>0 && dn<=steps.length){ g.seen[dn-1]=1; }
    if(sp>0){ GI=Math.min(steps.length-1,sp-1); g.s=GI; save(); history.replaceState(history.state,"",location.pathname+"?w="+w); }
    else GI=Math.min(steps.length-1, g.s||0);
    guideRender(false);
  });
  if(el.dataset.wired) return;
  el.dataset.wired="1";
  el.addEventListener("click",function(e){
    var dayBtn=e.target.closest&&e.target.closest(".day");
    if(dayBtn && el.contains(dayBtn)){
      var di=+dayBtn.getAttribute("data-day"), a=S.hw[GW]||[0,0,0,0,0];
      a[di]=a[di]?0:1; S.hw[GW]=a; save();
      dayBtn.classList.toggle("on",!!a[di]); dayBtn.setAttribute("aria-pressed",!!a[di]);
      var hwn=$("hwn"); if(hwn) hwn.textContent=a.filter(Boolean).length+" of 3 to 5 days";
      return;
    }
    var pill=e.target.closest&&e.target.closest("[data-gstep]");
    if(pill && el.contains(pill)){ guideGo(+pill.getAttribute("data-gstep"), false); return; }
    var t=e.target.closest&&e.target.closest("button,a"); if(!t||!el.contains(t)) return;
    if(t.id==="gNext"){ if(GI<GS.length-1) guideGo(GI+1,true); else { gStop(); toast("Lesson complete! Nice work."); } return; }
    if(t.id==="gBack"){ guideGo(GI-1,true); return; }
    if(t.id==="gVoice"){ if(!voiceOn()){ try{ localStorage.setItem("anat-voice","on"); }catch(_){} guideRender(true); return; } if(gTalking) gStop(); else gSpeak(); return; }
    if(t.hasAttribute("data-gt")){ var x=t.getAttribute("data-gt"); try{ localStorage.setItem("kl-instructor",x); }catch(_){} teacherSync(); guideRender(true); return; }
    if(t.id==="gOpen" || t.id==="gOpenAlt"){ var g=gState(GW); g.seen[GI]=1; g.s=GI; save(); gStop(); saveScroll(); return; }
  });
}

/* ---------- narration player: reads the week like a teacher, pausing at each [wait] until Ready ---------- */
var NAR=null, NQ=[], NI=0, NST="idle", NW=0, talking=false, spokeAt=0, helpCue=null, narGen=0;
function narr(){ if(NAR||!W.MLNarrator) return NAR; NAR=W.MLNarrator.create({ talking:function(on){ var was=talking; talking=!!on; if(was&&!on) narSpoken(); }, isTalking:function(){ return talking; } }); return NAR; }
/* Week 1 welcome: the teacher is named for the chosen narrator. Female narrator (the default) = Bri (said "Bree"), male narrator = Jules.
   The choice is the same kl-instructor setting Study Lab uses. */
function teacherGender(){ try{ var s=localStorage.getItem("kl-instructor"); if(s==="f"||s==="m") return s; }catch(e){} return "f"; }
function teacherName(){ return teacherGender()==="m"?"Jules":"Bri"; }
function withTeacher(t){ return NW===1 && typeof t==="string" ? t.replace(/\bmy name is (Brie|Bri|Dale|Jules)\b/, "my name is "+teacherName()) : t; }
function teacherSync(){ var g=teacherGender(); ["f","m"].forEach(function(x){ var b=$("narT_"+x); if(b) b.setAttribute("aria-pressed", x===g?"true":"false"); }); }
function teacherSet(g){
  if(g===teacherGender()) return;
  try{ localStorage.setItem("kl-instructor",g); }catch(e){}
  teacherSync();
  if(NST!=="idle" && NQ[NI]){
    var was=NST; if(NAR) NAR.stop(); talking=false;
    if(was==="paused"){ $("narText").textContent=withTeacher(NQ[NI].t); return; }
    narSay();
  }
}
function voiceOn(){ try{ return localStorage.getItem("anat-voice")!=="off"; }catch(e){ return true; } }
function narPrefetch(w){ narrData(w).catch(function(){}); }
function narBuild(cues){
  var q=[]; (cues||[]).forEach(function(c){ if(c.cond) return; c.segs.forEach(function(s,k){ q.push({id:c.id,part:c.part,sec:c.sec,k:k,n:c.segs.length,t:s.t,wait:s.wait}); }); }); return q; }
function narStart(w){
  narrData(w).then(function(cues){ if(!cues||!cues.length){ toast("Narration isn't available for this week yet"); return; }
    NW=w; NQ=narBuild(cues); NI=0; W.__mlCues=cues; $("nar").hidden=false; D.body.classList.add("nar-on"); narSay(); });
}
function narSay(){
  var it=NQ[NI]; if(!it){ narFinish(); return; }
  narGen++; var gen=narGen; helpCue=null;
  NST="speaking"; $("narText").textContent=withTeacher(it.t); teacherSync(); $("narCount").textContent=(NI+1)+" of "+NQ.length;
  $("narWhere").textContent=({why:"Why this week matters",check:"Check-in",skill:"New skill",song:"Song study",create:"Create",prove:"Prove it",practice:"Practice and study"})[it.sec]||"Lesson";
  $("narProg").style.width=Math.round(100*(NI+1)/NQ.length)+"%";
  narHighlight(it); narButtons();
  var N=narr();
  if(N && N.hasTTS && voiceOn()){ spokeAt=Date.now(); talking=false; N.speak(withTeacher(it.t)); if(!talking){ /* the engine did not start (no voices yet): fall back to reading */ setTimeout(function(){ if(gen===narGen && NST==="speaking" && !talking) narSpoken(); },1200); } }
  else { narSpoken(true); }
}
function narSpoken(silent){
  if(NST!=="speaking") return; var it=NQ[NI]; if(!it) return;
  if(it.wait||silent){ NST="waiting"; narButtons(); return; }
  NI++; narSay();
}
function narReady(){ if(NST==="idle") return; if(NAR) NAR.stop(); talking=false; NST="next"; NI++; narSay(); }
function narBack(){ if(NAR) NAR.stop(); talking=false; NI=Math.max(0,NI-1); while(NI>0 && NQ[NI].k>0 && NQ[NI-1].id===NQ[NI].id && false){ NI--; } narSay(); }
function narPause(){
  if(NST==="paused"){ narSay(); return; }
  if(NAR) NAR.stop(); talking=false; NST="paused"; narButtons();
}
function narHelp(){
  var it=NQ[NI]; if(!it) return; var base=it.part.split("-")[0], cues=W.__mlCues||[];
  var c=cues.filter(function(x){ return x.cond==="retry" && x.part.split("-")[0]===base; })[0]; if(!c) return;
  var t=c.segs.map(function(s){ return s.t; }).join(" ");
  if(NAR) NAR.stop(); talking=false; NST="help"; $("narText").textContent=t; narButtons();
  var N=narr(); if(N&&N.hasTTS&&voiceOn()) N.speak(t);
}
function narStop(quiet){ narGen++; if(NAR) NAR.stop(); talking=false; NST="idle"; NQ=[]; NI=0; var n=$("nar"); if(n) n.hidden=true; D.body.classList.remove("nar-on"); [].forEach.call(D.querySelectorAll(".narr"),function(x){ x.classList.remove("narr"); }); }
function narFinish(){ NST="idle"; narStop(); toast("That's the lesson. Your practice and study is below."); var h=$("sec-practice"); if(h) h.scrollIntoView({behavior:"smooth",block:"start"}); }
function narButtons(){
  var r=$("narReady"), p=$("narPlay"), hp=$("narHelp"), it=NQ[NI]||{}, v=$("narVoice");
  r.classList.toggle("wait",NST==="waiting");
  r.innerHTML=NST==="help"?"<b>Back to step</b>":(NST==="waiting"&&it.wait==="play"?"<b>Ready</b><span>after playing</span>":"<b>"+(NST==="waiting"?"Ready":"Next")+"</b>");
  p.innerHTML=NST==="paused"?"&#9654;<span>Resume</span>":"&#10074;&#10074;<span>Pause</span>";
  var base=(it.part||"").split("-")[0]; hp.disabled=!((W.__mlCues||[]).some(function(x){ return x.cond==="retry"&&x.part.split("-")[0]===base; }));
  $("narBack").disabled=NI===0;
  v.classList.toggle("off",!voiceOn()); v.innerHTML=(voiceOn()?"&#128266;":"&#128263;")+"<span>"+(voiceOn()?"Voice on":"Voice off")+"</span>";
}
function narHighlight(it){
  [].forEach.call(D.querySelectorAll(".narr"),function(x){ x.classList.remove("narr"); });
  var el=$(it.sec==="why"?"sec-why":"sec-"+it.sec); if(!el) return; el.classList.add("narr");
  var part=it.part.split("-").slice(1).join("-"), list=null;
  if(part==="try") list=el.querySelector('ol[data-list="try"]'); else if(part==="show") list=el.querySelector('ol[data-list="show"]'); else if(it.sec==="check") list=el.querySelector('ol[data-list="check"]');
  var target=el;
  if(list){ var lis=list.children; if(part==="try"&&lis.length){ var li=lis[Math.min(it.k,lis.length-1)]; if(li){ li.classList.add("narr"); target=li; } } else { list.classList.add("narr"); } }
  var r=target.getBoundingClientRect(), bottom=W.innerHeight-(($("nar").offsetHeight)||0)-10;
  if(r.top<0||r.top>bottom-60) target.scrollIntoView({behavior:"smooth",block:"start"});
}
$("narReady").addEventListener("click",function(){ if(NST==="help"){ narSay(); return; } narReady(); });
$("narBack").addEventListener("click",narBack);
$("narPlay").addEventListener("click",narPause);
$("narHelp").addEventListener("click",narHelp);
$("narClose").addEventListener("click",function(){ narStop(); });
["f","m"].forEach(function(x){ var b=$("narT_"+x); if(b) b.addEventListener("click",function(){ teacherSet(x); }); });
W.addEventListener("storage",function(e){ if(e.key==="kl-instructor"){ teacherSync(); if(NST!=="idle"&&NQ[NI]) $("narText").textContent=withTeacher(NQ[NI].t); } });
$("narVoice").addEventListener("click",function(){ var on=!voiceOn(); try{ localStorage.setItem("anat-voice",on?"on":"off"); }catch(e){} if(!on){ if(NAR) NAR.stop(); talking=false; if(NST==="speaking"){ NST="waiting"; } } narButtons(); });
/* header: theme toggle and light/dark logos, like the labs */
(function(){ var root=D.documentElement, t=$("theme");
  function logos(){ var l=root.dataset.theme==="light"; [].forEach.call(D.querySelectorAll("img[data-src-light]"),function(i){ if(!i.getAttribute("data-src-dark")) i.setAttribute("data-src-dark",i.getAttribute("src")); var w=i.getAttribute(l?"data-src-light":"data-src-dark"); if(w&&i.getAttribute("src")!==w) i.setAttribute("src",w); }); }
  if(t) t.addEventListener("click",function(){ var dark=root.dataset.theme?root.dataset.theme==="dark":true; root.dataset.theme=dark?"light":"dark"; try{ localStorage.setItem("ml-theme",root.dataset.theme); }catch(e){} logos(); });
  logos(); })();
/* ---------- boot ---------- */
getJSON("course/data/index.json").then(function(j){ IDX=j; testmeSync(); render(false); })
  .catch(function(){ APP.innerHTML='<div class="card"><h2>Lessons didn\'t load</h2><p class="muted">Check your connection, then reload this page.</p></div>'; });
W.MLCourse={state:function(){ return S; }, sync:testmeSync, nar:function(){ return {st:NST,i:NI,n:NQ.length,item:NQ[NI]||null}; }};
})();
