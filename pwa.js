/* ModeLab app shell: install + share screen, service worker, automatic updates, persistent storage.
   Progress and settings live in this browser's localStorage and are never cleared here. */
(function(){
  "use strict";
  var SITE="https://modelab.app";
  var SHARE_TEXT="Share to 5 of your friends. ModeLab is free. It does not store any of your data or track you. We\u2019re just trying to share the love of music.";
  var SAY="";
  var standalone=false;
  try{ standalone=(matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true; }catch(e){}
  function ls(k,v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } }
  function ss(k,v){ try{ if(v===undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k,v); }catch(e){ return null; } }
  if(standalone) ls("modelab.installed","1");

  /* ---------- keep saved progress: ask the browser not to evict this site's storage ---------- */
  try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persisted().then(function(p){ if(!p) navigator.storage.persist().catch(function(){}); }).catch(function(){}); }catch(e){}

  /* ---------- always the newest build ---------- */
  var m=location.pathname.match(/\/(Study|Mode|Fret|Jam|Chord|Tab|Songwriter|Know)-Lab-v(\d+\.\d+)(\.html)?$/);
  function checkVersion(){
    if(!m) return;
    fetch("version.json?t="+Date.now(),{cache:"no-store"}).then(function(r){ return r.ok?r.json():null; }).then(function(j){
      if(!j||!j.version||j.version===m[2]) return;
      var target=m[1]+"-Lab-v"+j.version+".html";
      if(ss("ml-vjump")===target) return;                 /* never loop */
      ss("ml-vjump",target);
      location.replace(target+location.search+location.hash);
    }).catch(function(){});
  }
  if("serviceWorker" in navigator && location.protocol!=="file:"){
    var reloaded=false;
    navigator.serviceWorker.register("sw.js",{scope:"./",updateViaCache:"none"}).then(function(reg){
      function upd(){ try{ reg.update().catch(function(){}); }catch(e){} }
      upd(); document.addEventListener("visibilitychange",function(){ if(!document.hidden){ upd(); checkVersion(); } });
    }).catch(function(){});
    var hadController=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange",function(){
      if(!hadController){ hadController=true; return; }      /* first install: nothing to refresh */
      if(reloaded) return; var last=+ss("ml-swreload")||0; if(Date.now()-last<15000) return;
      reloaded=true; ss("ml-swreload",String(Date.now())); location.reload();
    });
  }
  checkVersion();

  /* ---------- lab header: Lessons + 3D (ml-nav-extra) ----------
     Lessons opens the weekly course (Lessons page); Study Lab's subject list stays on the Study pill.
     3D opens 3D Lab with this lab's current settings when it has a Play in 3D link. */
  function lessonsUrl(){
    var useHtml=/\.html$/i.test(location.pathname)||!!location.port;
    return useHtml?"Lessons.html":"Lessons";
  }
  function studyHubUrl(ver){
    var base="Study-Lab-v"+ver;
    var useHtml=/\.html$/i.test(location.pathname)||!!location.port;
    return (useHtml?base+".html":base)+"#hubGrid";
  }
  function navExtra(){
    if(m) ss("ml-last-lab", location.href);          /* 3D Lab's Back button returns here */
    if(document.getElementById("lessonsSwap")||document.getElementById("lessonsSwapLeft")||document.getElementById("lessonsSwapRow")||document.getElementById("mlNxRow")) return;
    var rail=document.querySelector("header .rail-right");
    var header=document.querySelector("header");
    if(!header) return;
    var ver=(m&&m[2])||"1.93", here=(m&&m[1])||"";
    if(!here && /3D-Lab/i.test(location.pathname)) here="3D";
    if(!here && /\/Lessons(\.html)?$/i.test(location.pathname)) here="Lessons";
    var st=document.createElement("style");
    st.textContent="header .rail-right .ml-nx{border-color:#e6b422!important;color:#e6b422!important;background:rgba(230,180,34,.10)!important}"+
      "header .rail-right .ml-nx.on{background:#e6b422!important;color:#111!important}"+
      "#mlNxRow{display:none;justify-content:center;gap:10px;margin:6px auto 4px;padding:0 10px}"+
      "#mlNxRow a{display:inline-flex;align-items:center;padding:.34rem 1.1rem;border:1px solid #e6b422;border-radius:999px;color:#e6b422;background:rgba(230,180,34,.10);font:800 .78rem/1.1 system-ui,sans-serif;text-decoration:none}"+
      "#mlNxRow a{box-sizing:border-box}"+
      "header .rail-left a#lessonsSwapLeft.swap{display:inline-flex;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;min-height:40px!important;line-height:1!important;flex:0 0 auto;cursor:pointer;text-decoration:none}"+
      "header .rail-left a#lessonsSwapLeft{margin-left:10px!important}header.suite .rail-left a#lessonsSwapLeft{margin-left:4px!important}"+
      "html body header .rail-right a#lessonsSwap{display:none!important}html body #mlNxRow{display:none!important}"+
      "html body header .rail-right a#lab3dSwap.swap{display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important}"+
      "@media (min-width:1101px) and (max-width:1320px){html body header .rail-right{gap:4px!important;column-gap:4px!important}html body header .rail-right .swap{padding-left:.45rem!important;padding-right:.45rem!important;min-width:0!important}}"+
      "@media (min-width:701px) and (max-width:1100px){html body header .rail-right{gap:3px!important;column-gap:3px!important}html body header .rail-right .swap{padding-left:.28rem!important;padding-right:.28rem!important;min-width:0!important}header .rail-left a#lessonsSwapLeft{margin-left:8px!important}header.suite .rail-left a#lessonsSwapLeft{margin-left:4px!important}header .rail-left{gap:6px!important}}"+
      "@media (min-width:701px) and (max-width:900px) and (orientation:portrait){header .rail-left{gap:4px!important}header .rail-left .logo-dale-full{max-width:64px!important;height:18px!important}header .rail-left .ml-by{margin-left:-6px!important}header .rail-left a#lessonsSwapLeft{margin-left:6px!important;padding-left:.45rem!important;padding-right:.45rem!important}header.suite .rail-left a#lessonsSwapLeft{margin-left:4px!important}html body header .rail-right{max-width:none!important;gap:2px!important;column-gap:2px!important;flex-wrap:nowrap!important}html body header .rail-right .swap{min-width:28px!important;padding-left:.22rem!important;padding-right:.22rem!important;font-size:.58rem!important}html body header.suite .rail-right .swap{min-width:28px!important;width:auto!important;padding-left:.22rem!important;padding-right:.22rem!important;font-size:.58rem!important}}"+
      "@media (max-width:700px) and (orientation:portrait){html body header{grid-template-rows:44px 40px 40px!important}html body header .rail-right{gap:2px!important;column-gap:2px!important;flex-wrap:nowrap!important}html body header .rail-right .swap{min-width:0!important;padding-left:.26rem!important;padding-right:.26rem!important;font-size:.6rem!important}header .rail-left a#lessonsSwapLeft{display:inline-flex!important;grid-row:3!important;grid-column:1 / -1!important;justify-self:center!important;align-self:center!important;min-height:34px!important;height:34px!important;margin:0!important;padding:0 .9rem!important;font-size:.7rem!important}}"+
      "#lessonsSwapRow{display:none!important}"+
      (rail?"":"#mlNxRow{display:flex!important;margin:4px auto}");
    document.head.appendChild(st);
    var les=document.createElement("a"); les.className="swap ml-nx"; les.id="lessonsSwap"; les.target="_top"; les.textContent="Lessons";
    les.href=lessonsUrl();
    if(here==="Lessons"){ les.className+=" on"; les.setAttribute("aria-current","page"); }
    les.addEventListener("click",function(e){
      e.preventDefault();
      location.href=lessonsUrl();
    });
    if(here==="Study" && location.hash==="#hubGrid") setTimeout(function(){ var g=document.getElementById("hubGrid"); if(g) g.scrollIntoView({block:"start"}); }, 400);
    var d3=document.createElement("a"); d3.className="swap"; d3.id="lab3dSwap"; d3.target="_top"; d3.textContent="3D"; d3.title="Play in 3D";
    d3.href="3D-Lab.html";
    if(here==="3D"){ d3.className+=" on"; d3.setAttribute("aria-current","page"); d3.removeAttribute("href"); d3.href="#"; }
    d3.addEventListener("click",function(e){
      if(here==="3D"){ e.preventDefault(); return; }
      var p=document.getElementById("play3d")||document.getElementById("play3dDock");
      if(p){ e.preventDefault(); p.click(); }
    });
    var left=document.querySelector("header .rail-left");
    if(left){
      var ll=document.createElement("a"); ll.className="swap"; ll.id="lessonsSwapLeft"; ll.target="_top"; ll.textContent="Lessons"; ll.href=lessonsUrl();
      if(here==="Lessons"){ ll.className="swap on"; ll.setAttribute("aria-current","page"); }
      ll.addEventListener("click",function(e){ e.preventDefault(); location.href=lessonsUrl(); });
      left.appendChild(ll);
    }

    if(rail){
      var first=rail.querySelector(".swap");
      rail.insertBefore(les, first);
      rail.appendChild(d3);
    }
    /* phones: the 7 lab pills already fill the row, so Lessons and 3D sit on their own row under the header.
       The row links navigate themselves (location.href) — do not click a display:none header <a> (iPad Safari drops that). */
    var row=document.createElement("div"); row.id="mlNxRow";
    [les,d3].forEach(function(a){
      var c=a.cloneNode(true); c.id=a.id+"Row"; c.className=(a.className||"").trim();
      c.addEventListener("click",function(e){
        e.preventDefault();
        if(a.id==="lessonsSwap"){ location.href=lessonsUrl(); return; }
        if(here==="3D") return;
        var p=document.getElementById("play3d")||document.getElementById("play3dDock");
        if(p){ p.click(); return; }
        location.href=c.getAttribute("href")||"3D-Lab.html";
      });
      row.appendChild(c);
    });
    if(header.parentNode) header.parentNode.insertBefore(row, header.nextSibling);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",navExtra); else navExtra();

  /* ---------- clean two-tier top: logo + MODE LAB header, lab pills + How to use in the bar below the gold line ---------- */
  function labBar(){
    try{
      if(document.getElementById("mlLabBar")) return;
      var qEmbed=/[?&]embed=1(?:&|$)/i.test(location.search||"");
      var inFrame=false; try{ inFrame=(window.self!==window.top); }catch(e){ inFrame=true; }
      var path=location.pathname, is3d=/3D-Lab/i.test(path);
      var header=document.querySelector("header");
      if(!header) return;
      if(qEmbed || (inFrame && is3d)){
        header.style.display="none";
        return;
      }
      var rail=header.querySelector(".rail-right");
      if(!rail && !is3d) return;
      var useHtml=/\.html$/i.test(path)||!!location.port;
      var ext=useHtml?".html":"";
      var here="";
      var mm=path.match(/\/(Study|Mode|Fret|Jam|Chord|Tab|Songwriter)-Lab/i);
      if(mm) here=mm[1].charAt(0).toUpperCase()+mm[1].slice(1).toLowerCase();
      if(is3d) here="3D";
      if(/\/Lessons(\.html)?$/i.test(path)) here="Lessons";
      var css=[
        /* Unified top header across all 9 labs: exact height, gold divider, logo left, MODE LAB dead centre */
        "html body header.ml-clean{position:relative!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;grid-template-columns:none!important;grid-template-rows:none!important;grid-template-areas:none!important;height:70px!important;min-height:70px!important;max-height:70px!important;padding:6px 12px!important;margin:0!important;row-gap:0!important;column-gap:8px!important;overflow:visible!important;box-sizing:border-box!important;border-bottom:2px solid #d4a017!important;width:100%!important}",
        "html body header.ml-clean .rail-left{display:flex!important;align-items:center!important;gap:8px!important;flex:0 1 auto!important;min-width:0!important;position:relative!important;z-index:2!important;padding:0!important;margin:0!important}",
        "html body header.ml-clean .rail-left>*{grid-column:auto!important;grid-row:auto!important}",
        "html body header.ml-clean .rail-left #themeBtn,html body header.ml-clean .rail-left #theme{width:28px!important;height:28px!important;min-width:28px!important;min-height:28px!important;padding:0!important;margin:0!important;border-radius:50%!important;border:1.6px solid #d4a017!important;background:transparent!important;color:#d4a017!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:0 0 auto!important;cursor:pointer!important}",
        "html body header.ml-clean .rail-left #themeBtn svg,html body header.ml-clean .rail-left #theme svg{width:14px!important;height:14px!important}",
        "html body header.ml-clean .rail-left .logo-gl,html body header.ml-clean .rail-left .logo-gl-guitar,html body header.ml-clean .rail-left .logo-gl-bass{height:56px!important;max-height:56px!important;width:auto!important;object-fit:contain!important;flex:0 0 auto!important;margin:0!important}",
        "html body header.ml-clean .rail-left .ml-by{display:inline-block!important;margin:0 0 0 -22px!important;padding:0!important;font-size:.58rem!important;font-weight:600!important;color:#9ca3af!important;line-height:1!important;align-self:center!important}",
        "html body header.ml-clean .rail-left .logo-dale-full{height:28px!important;max-height:28px!important;width:auto!important;max-width:96px!important;margin:0 0 0 9px!important;display:block!important;object-fit:contain!important;flex:0 0 auto!important}",
        "html body header.ml-clean .rail-center{position:absolute!important;left:var(--ml-tc,50%)!important;top:50%!important;transform:translate(-50%,-50%)!important;margin:0!important;padding:0!important;max-width:none!important;z-index:1!important;grid-column:auto!important;grid-row:auto!important;display:flex!important;align-items:center!important;justify-content:center!important}",
        "html body header.ml-clean .ml-title{font-weight:900!important;letter-spacing:-.055em!important;font-size:3.05rem!important;line-height:.95!important;font-family:'Arial Black','Helvetica Neue Black',Impact,Arial,sans-serif!important;text-transform:uppercase!important;white-space:nowrap!important;-webkit-text-stroke:1.1px currentColor!important;paint-order:stroke fill!important;transform:scaleY(1.05)!important;margin:0!important;padding:0!important}",
        "html body header.ml-clean .ml-title span{font-size:inherit!important;flex:0 0 auto!important;overflow:visible!important;text-overflow:clip!important;line-height:inherit!important}",
        "html body header.ml-clean .ml-title .m{color:#22c55e!important;-webkit-text-stroke-color:#22c55e!important}",
        "html body header.ml-clean .ml-title .l{color:#ffffff!important;-webkit-text-stroke-color:#e5e5e5!important}",
        "html body.light header.ml-clean .ml-title .l,html[data-theme='light'] body header.ml-clean .ml-title .l{color:#1c1812!important;-webkit-text-stroke-color:#1c1812!important}",
        "html body header.ml-clean #lessonsSwapLeft{display:none!important}",
        "html body header.ml-clean .rail-right{display:none!important}",
        /* Tablet & small-desktop adjustments */
        "@media (max-width:900px){html body header.ml-clean .ml-title{font-size:2.45rem!important}}",
        "@media (max-width:700px){html body header.ml-clean{height:54px!important;min-height:54px!important;max-height:54px!important;padding:6px 10px!important}html body header.ml-clean .rail-left{gap:6px!important}html body header.ml-clean .rail-left .logo-gl,html body header.ml-clean .rail-left .logo-gl-guitar,html body header.ml-clean .rail-left .logo-gl-bass{height:34px!important;max-height:34px!important}html body header.ml-clean .rail-left .ml-by{display:none!important}html body header.ml-clean .rail-left .logo-dale-full{display:block!important;height:18px!important;max-height:18px!important;max-width:58px!important;margin:0 0 0 2px!important}html body header.ml-clean .ml-title{font-size:1.65rem!important;-webkit-text-stroke-width:.75px!important}}",
        /* Phones (iPhone 390px & 375px): compact left branding so MODE LAB sits dead centre at 50% with clean breathing room */
        "@media (max-width:480px){html body header.ml-clean{height:52px!important;min-height:52px!important;max-height:52px!important;padding:5px 8px!important}html body header.ml-clean .rail-left{gap:4px!important}html body header.ml-clean .rail-left #themeBtn,html body header.ml-clean .rail-left #theme{width:24px!important;height:24px!important;min-width:24px!important;min-height:24px!important}html body header.ml-clean .rail-left #themeBtn svg,html body header.ml-clean .rail-left #theme svg{width:12px!important;height:12px!important}html body header.ml-clean .rail-left .logo-gl,html body header.ml-clean .rail-left .logo-gl-guitar,html body header.ml-clean .rail-left .logo-gl-bass{height:26px!important;max-height:26px!important}html body header.ml-clean .rail-left .ml-by{display:none!important}html body header.ml-clean .rail-left .logo-dale-full{height:13px!important;max-height:13px!important;max-width:40px!important;margin:0!important}html body header.ml-clean .ml-title{font-size:1.25rem!important;-webkit-text-stroke-width:.55px!important}}",
        /* Second bar: 9 lab pills in exact order + How to use tucked on the right behind a subtle vertical divider */
        "#mlLabBar{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;padding:7px 12px 8px;margin:0;min-width:0;position:relative;z-index:5}",
        "#mlLabBar .ml-lab-pills{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:2px 1px;scroll-padding:0 8px}",
        "#mlLabBar .ml-lab-pills::-webkit-scrollbar{display:none}",
        "#mlLabBar .rail-right{display:flex!important;align-items:center!important;gap:6px!important;flex-wrap:nowrap!important;width:max-content!important;max-width:none!important;margin:0 auto!important;padding:0!important;grid-column:auto!important;grid-row:auto!important;justify-content:flex-start!important;position:static!important}",
        "html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;min-width:44px!important;min-height:40px!important;height:40px!important;padding:0 .9rem!important;margin:0!important;font-size:.78rem!important;font-weight:800!important;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif!important;line-height:1!important;border-radius:999px!important;border:1.6px solid #e6b422!important;color:#e6b422!important;background:transparent!important;text-decoration:none!important;white-space:nowrap!important;flex:0 0 auto!important;cursor:pointer}",
        "html body #mlLabBar .rail-right .swap:hover,html body #mlLabBar .ml-lab-pills>a.swap:hover{background:rgba(230,180,34,.12)!important}",
        "html body #mlLabBar .rail-right .swap.on,html body #mlLabBar .ml-lab-pills>a.swap.on,html body #mlLabBar.ml-built .swap.on,html body #mlLabBar .rail-right .ml-nx.on,html body #mlLabBar .ml-lab-pills>a.ml-nx.on{background:#e6b422!important;color:#111!important;border-color:#e6b422!important;cursor:default!important}",
        "html body.light #mlLabBar .rail-right .swap,html[data-theme='light'] body #mlLabBar .rail-right .swap{border-color:#b8891f!important;color:#8a6410!important}",
        "html body.light #mlLabBar .rail-right .swap.on,html[data-theme='light'] body #mlLabBar .rail-right .swap.on{background:#d4a017!important;color:#111!important;border-color:#d4a017!important}",
        "#mlLabBar .ml-lab-how{flex:0 0 auto;display:flex;align-items:center;padding-left:10px;margin-left:2px;border-left:1px solid rgba(184,137,31,.45)}",
        "html body #mlLabBar .ml-lab-how #howBtn{display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;min-height:40px!important;height:40px!important;padding:0 .9rem!important;margin:0!important;font-size:.76rem!important;font-weight:800!important;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif!important;line-height:1!important;border-radius:999px!important;border:1.5px solid rgba(230,180,34,.55)!important;background:transparent!important;color:#e6b422!important;white-space:nowrap!important;cursor:pointer;grid-column:auto!important}",
        "html body.light #mlLabBar .ml-lab-how #howBtn,html[data-theme='light'] body #mlLabBar .ml-lab-how #howBtn{border-color:rgba(184,137,31,.65)!important;color:#8a6410!important}",
        ".ml-how-empty{display:none!important}",
        "@media (max-width:600px){#mlLabBar{padding:6px 8px 7px;gap:6px}#mlLabBar .rail-right{gap:5px!important;margin:0!important}html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{min-width:40px!important;min-height:38px!important;height:38px!important;padding:0 .7rem!important;font-size:.74rem!important}#mlLabBar .ml-lab-how{padding-left:7px}html body #mlLabBar .ml-lab-how #howBtn{min-height:38px!important;height:38px!important;padding:0 .7rem!important;font-size:.72rem!important}}",
        "@media (max-width:680px){#mlLabBar{align-items:center}#mlLabBar .ml-lab-pills{overflow:visible;flex-wrap:wrap}html body #mlLabBar .rail-right{flex-wrap:wrap!important;width:100%!important;margin:0!important;justify-content:center!important;row-gap:6px!important;column-gap:5px!important;gap:6px 5px!important;display:grid!important;grid-template-columns:repeat(5,max-content)!important;justify-content:center!important}html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{flex:0 0 auto!important;min-width:0!important;padding:0 .55rem!important}}",
        "@media (max-width:359px){html body #mlLabBar .rail-right{grid-template-columns:repeat(3,max-content)!important}}",
        "@media (max-width:420px){#mlLabBar{padding-left:4px!important;padding-right:4px!important;gap:4px!important}html body #mlLabBar .rail-right{column-gap:3px!important}html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{padding:0 .3rem!important;font-size:.7rem!important}#mlLabBar .ml-lab-how{padding-left:5px!important}html body #mlLabBar .ml-lab-how #howBtn{padding:0 .5rem!important;font-size:.68rem!important}}",
        "@media (orientation:landscape) and (max-height:500px){html body header.ml-clean{height:48px!important;min-height:48px!important;max-height:48px!important;padding:4px 10px!important}html body header.ml-clean .rail-left .logo-gl,html body header.ml-clean .rail-left .logo-gl-guitar,html body header.ml-clean .rail-left .logo-gl-bass{height:34px!important;max-height:34px!important}html body header.ml-clean .ml-title{font-size:1.6rem!important}#mlLabBar{padding:4px 10px 5px}html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap,html body #mlLabBar .ml-lab-how #howBtn{min-height:34px!important;height:34px!important}}"
      ].join("");
      var st=document.createElement("style"); st.id="mlLabBarCss"; st.textContent=css; document.head.appendChild(st);
      /* one-row second bar on narrow screens: all 9 pills + How to use on a single line, shrunk only as needed */
      var st1=document.createElement("style"); st1.id="mlLabBarOneRowCss"; st1.textContent=[
        "@media (max-width:760px){#mlLabBar{flex-wrap:nowrap!important;align-items:center!important;justify-content:center!important}#mlLabBar .ml-lab-pills{overflow:visible!important;flex-wrap:nowrap!important;flex:0 0 auto!important;min-width:0!important;justify-content:center!important}html body #mlLabBar .rail-right{display:flex!important;flex-wrap:nowrap!important;width:max-content!important;margin:0!important;justify-content:flex-start!important;gap:3px!important;column-gap:3px!important;grid-template-columns:none!important}html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{min-width:0!important;min-height:34px!important;height:34px!important;padding:0 .5rem!important;font-size:.7rem!important}#mlLabBar .ml-lab-how{padding-left:6px!important;margin-left:0!important}html body #mlLabBar .ml-lab-how #howBtn{min-height:34px!important;height:34px!important;padding:0 .55rem!important;font-size:.68rem!important}}",
        "@media (max-width:480px){#mlLabBar{padding:5px 3px 6px!important;gap:3px!important}html body #mlLabBar .rail-right{gap:2px!important;column-gap:2px!important}html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{min-height:32px!important;height:32px!important;padding:0 .16rem!important;font-size:.6rem!important;letter-spacing:0!important}#mlLabBar .ml-lab-how{padding-left:3px!important}html body #mlLabBar .ml-lab-how #howBtn{min-height:32px!important;height:32px!important;padding:0 .26rem!important;font-size:.58rem!important}}",
        "@media (max-width:359px){html body #mlLabBar .rail-right{grid-template-columns:none!important}html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{padding:0 .22rem!important;font-size:.56rem!important}}"
      ].join(""); document.head.appendChild(st1);
      var st2=document.createElement("style"); st2.id="mlLabBarOneRowCss2"; st2.textContent=[
        "@media (min-width:481px) and (max-width:600px){html body #mlLabBar .rail-right{gap:2px!important;column-gap:2px!important}html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{padding:0 .34rem!important;font-size:.66rem!important}html body #mlLabBar .ml-lab-how #howBtn{padding:0 .4rem!important;font-size:.64rem!important}}",
        "@media (max-width:370px){html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{padding:0 .12rem!important;font-size:.58rem!important}html body #mlLabBar .ml-lab-how #howBtn{padding:0 .2rem!important;font-size:.56rem!important}}",
        "@media (max-width:344px){#mlLabBar{padding-left:2px!important;padding-right:2px!important;gap:2px!important}html body #mlLabBar .rail-right{gap:1px!important;column-gap:1px!important}html body #mlLabBar .rail-right .swap,html body #mlLabBar .ml-lab-pills>a.swap{padding:0 .08rem!important;font-size:.54rem!important}#mlLabBar .ml-lab-how{padding-left:2px!important}html body #mlLabBar .ml-lab-how #howBtn{padding:0 .16rem!important;font-size:.52rem!important}}"
      ].join(""); document.head.appendChild(st2);
      var st3=document.createElement("style"); st3.id="mlTitleNarrowCss"; st3.textContent="@media (max-width:370px){html body header.ml-clean .ml-title{font-size:1.05rem!important}}"; document.head.appendChild(st3);

      var bar=document.createElement("nav"); bar.id="mlLabBar"; bar.setAttribute("aria-label","Mode Lab labs");
      var pills=document.createElement("div"); pills.className="ml-lab-pills";
      bar.appendChild(pills);

      if(rail){
        header.classList.add("ml-clean");
        pills.appendChild(rail);
        var left=header.querySelector(".rail-left");
        var les=document.getElementById("lessonsSwapLeft");
        var byText={};
        Array.prototype.forEach.call(rail.querySelectorAll(".swap"),function(a){ byText[a.textContent.trim()]=a; });
        if(les){ les.id="lessonsSwapLeft"; byText["Lessons"]=les; }
        var order=["Lessons","Study","Mode","Jam","Chord","Fret","Tab","Song","3D"];
        order.forEach(function(k){ var el=byText[k]; if(el) rail.appendChild(el); });
        var hid=rail.querySelector("#lessonsSwap")||document.getElementById("lessonsSwap"); if(hid && hid.parentNode) hid.parentNode.removeChild(hid);
        header.parentNode.insertBefore(bar, header.nextSibling);
      } else {
        /* Fallback: build the same 9-pill row in exact order */
        header.classList.add("ml-clean");
        header.parentNode.insertBefore(bar, header.nextSibling);
        var labs=[["Lessons","Lessons"],["Study","Study-Lab-v1.93"],["Mode","Mode-Lab-v1.93"],["Jam","Jam-Lab-v1.93?lab=jam&genre=rock"],["Chord","Chord-Lab-v1.93"],["Fret","Fret-Lab-v1.93"],["Tab","Tab-Lab-v1.93"],["Song","Songwriter-Lab-v1.93"],["3D","3D-Lab"]];
        bar.classList.add("ml-built"); var grp=document.createElement("div"); grp.className="rail-right"; pills.appendChild(grp);
        labs.forEach(function(L){
          var a=document.createElement("a"); a.className="swap"; a.textContent=L[0]; a.target="_top";
          if(L[0]==="Lessons"||L[0]==="3D") a.className+=" ml-nx";
          if(L[0]===here){ a.className+=" on"; a.setAttribute("aria-current","page"); a.href="#"; a.addEventListener("click",function(e){e.preventDefault();}); }
          else a.href=(L[0]==="Lessons"?(useHtml?"Lessons.html":"Lessons"):L[1].replace(/^(.*?)(\?|$)/,function(_,b,q){return b+ext+q;}));
          grp.appendChild(a);
        });
      }

      /* How to use: move the lab's own button (same element, same handlers) to the right end of the bar */
      var how=document.getElementById("howBtn");
      if(how){
        var slot=document.createElement("div"); slot.className="ml-lab-how";
        var row=how.parentElement;
        slot.appendChild(how);
        bar.appendChild(slot);
        if(row && row!==bar && !row.querySelector("button,select,a,input,label")) row.classList.add("ml-how-empty");
      }
      function placeHow(){
        var h=document.getElementById("howBtn"); if(!h) return;
        var slot=bar.querySelector(".ml-lab-how");
        if(!slot){ slot=document.createElement("div"); slot.className="ml-lab-how"; bar.appendChild(slot); }
        if(h.parentElement===slot) return;
        var row=h.parentElement;
        slot.appendChild(h);
        if(row && row!==slot && !row.querySelector("button,select,a,input,label")) row.classList.add("ml-how-empty");
      }
      placeHow();
      [300,900,2000].forEach(function(t){ setTimeout(placeHow,t); });
      window.addEventListener("load",function(){ placeHow(); setTimeout(placeHow,500); });
      try{ new MutationObserver(function(){ placeHow(); }).observe(document.body,{childList:true,subtree:true}); }catch(e){}
      /* MODE LAB: dead centre at 50%; only nudge if left rail would actually collide on an ultra-narrow screen */
      function placeTitle(){
        var hd=document.querySelector("header.ml-clean"); if(!hd) return;
        var t=hd.querySelector(".rail-center"); if(!t) return;
        hd.style.removeProperty("--ml-tc");
        var left=hd.querySelector(".rail-left"); if(!left) return;
        var hb=hd.getBoundingClientRect(), lr=left.getBoundingClientRect(), tb=t.getBoundingClientRect();
        var logoRight=lr.left;
        Array.prototype.forEach.call(left.children,function(c){ var r=c.getBoundingClientRect(); if(r.width>0 && getComputedStyle(c).display!=="none") logoRight=Math.max(logoRight,r.right); });
        var cx=hb.left+hb.width/2, half=tb.width/2;
        if(logoRight+4 > cx-half){
          var safeLeft=logoRight+4, safeRight=hb.right-6;
          var target=(safeLeft+safeRight)/2;
          if(target-half<safeLeft) target=safeLeft+half;
          if(target+half>safeRight) target=safeRight-half;
          hd.style.setProperty("--ml-tc",(target-hb.left)+"px");
        }
      }
      placeTitle();
      [200,800,1800].forEach(function(t){ setTimeout(placeTitle,t); });
      window.addEventListener("load",placeTitle); window.addEventListener("resize",placeTitle);
      try{ if(document.fonts&&document.fonts.ready) document.fonts.ready.then(placeTitle); }catch(e){}
      /* phones: keep the current lab's pill in view */
      try{ var on=bar.querySelector(".swap.on"); if(on && pills.scrollWidth>pills.clientWidth+2){ var ob=on.getBoundingClientRect(), pb=pills.getBoundingClientRect(); if(ob.right>pb.right-4) pills.scrollLeft+=ob.right-pb.right+12; } }catch(e){}
    }catch(e){}
  }
  function labBarLater(){ labBar(); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",labBarLater); else labBarLater();

  /* ---------- install + share screen ---------- */
  var deferred=null;
  window.addEventListener("beforeinstallprompt",function(e){ e.preventDefault(); deferred=e; });
  window.addEventListener("appinstalled",function(){ ls("modelab.installed","1"); close(); });
  var ua=navigator.userAgent||"";
  var iOS=/iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  var device=(function(){
    var tp=navigator.maxTouchPoints||0;
    if(/iPad/.test(ua)||(/Macintosh/.test(ua)&&tp>1&&!/iPhone/.test(ua))) return "iPad";
    if(/iPhone|iPod/.test(ua)) return "iPhone";
    if(/Android/.test(ua)) return /Mobile/.test(ua)?"Android phone":"tablet";
    if(/Tablet|Silk|Kindle|PlayBook/.test(ua)) return "tablet";
    if(/Windows|Macintosh|Linux|CrOS|X11/.test(ua)&&tp<=1) return "computer";
    if(/Windows|Macintosh|CrOS/.test(ua)) return "computer";
    return "device";
  })();
  var desktopLike=device==="computer";
  SAY=desktopLike?"Install Mode Lab on this computer so your practice stays here.":"Add Mode Lab to your Home Screen so your practice stays on this "+device+".";

  var CSS='\
#mlx{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom));background:rgba(0,0,0,.62);-webkit-backdrop-filter:blur(10px) saturate(1.1);backdrop-filter:blur(10px) saturate(1.1);opacity:0;transition:opacity .28s ease;font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Helvetica,Arial,sans-serif}\
#mlx.in{opacity:1}\
#mlx [hidden]{display:none!important}\
#mlx.lt .by img{filter:brightness(0) saturate(100%);opacity:.85}\
@media (min-width:700px){#mlx .c{width:min(520px,100%);padding:26px 26px 22px}#mlx .wm{font-size:34px}}\
#mlx .c{position:relative;width:min(460px,100%);max-height:calc(100dvh - 28px);overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(180deg,#17150f 0%,#0d0c0a 100%);color:#f4efe4;border:1px solid rgba(212,160,23,.45);border-radius:22px;padding:22px 20px 18px;box-shadow:0 30px 80px rgba(0,0,0,.55),0 2px 0 rgba(255,255,255,.04) inset;transform:translateY(18px) scale(.97);transition:transform .38s cubic-bezier(.2,.9,.25,1.15)}\
#mlx.in .c{transform:none}\
#mlx .x{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:inherit;font-size:18px;line-height:1;cursor:pointer}\
#mlx .hd{display:flex;align-items:center;gap:14px;margin:0 0 12px}\
#mlx .ic{width:64px;height:64px;border-radius:15px;box-shadow:0 8px 22px rgba(0,0,0,.45),0 0 0 1px rgba(212,160,23,.35);flex:0 0 auto;background:#000}\
#mlx .wm{font-family:"Arial Black","Helvetica Neue Black",Impact,Arial,sans-serif;font-weight:900;letter-spacing:-.055em;font-size:30px;line-height:.95;text-transform:uppercase;-webkit-text-stroke:1px currentColor;paint-order:stroke fill;white-space:nowrap}\
#mlx .wm .m{color:#22c55e}#mlx .wm .l{color:#fff}\
#mlx .by{display:flex;align-items:center;gap:6px;margin-top:5px;font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#d4a017;font-weight:700}\
#mlx .by img{height:16px;width:auto}\
#mlx h2{margin:4px 0 6px;font-size:19px;line-height:1.25;font-weight:800;color:#fff}\
#mlx p{margin:0 0 12px;font-size:15px;line-height:1.5;color:#d9d1c1}\
#mlx .steps{margin:0 0 14px;padding:12px 14px 12px 34px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:14px;font-size:14.5px;line-height:1.5;color:#e9e2d4}\
#mlx .steps li{margin:3px 0}\
#mlx .sh{display:inline-block;vertical-align:-3px;width:16px;height:16px}\
#mlx .b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;border-radius:999px;border:1px solid #d4a017;background:linear-gradient(180deg,#e2b12a,#c99512);color:#16120a;font-weight:800;font-size:16px;cursor:pointer;box-shadow:0 6px 18px rgba(212,160,23,.28);transition:transform .12s ease,box-shadow .12s ease,filter .12s ease;text-decoration:none}\
#mlx .b:active{transform:scale(.97);box-shadow:0 2px 8px rgba(212,160,23,.25)}\
#mlx .b.big{min-height:56px;font-size:17.5px}#mlx .b.big .sh{width:20px;height:20px}\
#mlx .b.g{background:transparent;color:#f4efe4;border-color:rgba(255,255,255,.22);box-shadow:none;font-weight:700}\
#mlx .sep{height:1px;background:linear-gradient(90deg,transparent,rgba(212,160,23,.5),transparent);margin:16px 0 14px}\
#mlx .love{font-size:15px;color:#f4efe4}\
#mlx .row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 4px}\
#mlx .p{display:flex;align-items:center;justify-content:center;min-height:40px;padding:0 8px;border-radius:999px;border:1px solid rgba(212,160,23,.55);background:rgba(212,160,23,.08);color:#f1d27a;font-weight:700;font-size:13px;text-decoration:none;cursor:pointer;transition:transform .12s ease,background .12s ease;white-space:nowrap}\
#mlx .p:active{transform:scale(.95);background:rgba(212,160,23,.2)}\
#mlx .ok{min-height:18px;margin:6px 0 0;text-align:center;font-size:13px;color:#22c55e;font-weight:700}\
#mlx .ft{margin-top:12px}\
#mlx :focus-visible{outline:2px solid #d4a017;outline-offset:2px}\
#mlx.lt{background:rgba(40,32,20,.35)}\
#mlx.lt .c{background:linear-gradient(180deg,#fffdf8 0%,#f6f0e3 100%);color:#2a2118;border-color:rgba(176,128,10,.45);box-shadow:0 30px 70px rgba(60,40,10,.25)}\
#mlx.lt h2,#mlx.lt .love{color:#1c1812}#mlx.lt p{color:#4a3f2e}#mlx.lt .wm .l{color:#1c1812}\
#mlx.lt .steps{background:rgba(0,0,0,.035);border-color:rgba(0,0,0,.1);color:#2a2118}\
#mlx.lt .x{background:rgba(0,0,0,.05);border-color:rgba(0,0,0,.12)}\
#mlx.lt .b.g{color:#2a2118;border-color:rgba(0,0,0,.2)}\
#mlx.lt .p{color:#7a5806;background:rgba(212,160,23,.1);border-color:rgba(176,128,10,.5)}\
#mlx.lt .ok{color:#15803d}\
@media (max-width:380px){#mlx .row{grid-template-columns:repeat(2,1fr)}#mlx .wm{font-size:26px}}\
@media (prefers-reduced-motion:reduce){#mlx,#mlx .c,#mlx .b,#mlx .p{transition:none!important}#mlx .c{transform:none}}';
  var SHARE_SVG='<svg class="sh" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
  function light(){ return document.body.classList.contains("light")||document.documentElement.getAttribute("data-theme")==="light"; }
  var box=null;
  function close(){ if(!box) return; var b=box; box=null; b.classList.remove("in"); setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); },300); document.removeEventListener("keydown",onKey,true); }
  function onKey(e){ if(e.key==="Escape"){ ss("ml-pwa-later","1"); close(); } }
  function speak(){ try{ if(!window.speechSynthesis) return; if(navigator.userActivation&&!navigator.userActivation.hasBeenActive) return; var u=new SpeechSynthesisUtterance(SAY); u.lang="en-AU"; var vs=speechSynthesis.getVoices().filter(function(v){ return /^en[-_]AU/i.test(v.lang); }); var R=[/Matilda.*(Premium|Enhanced)/i,/Matilda/i,/Natasha.*(Natural|Online)/i,/^Google/i,/Karen/i,/Catherine/i]; for(var i=0;i<R.length;i++){ var f=vs.filter(function(v){ return R[i].test(v.name); })[0]; if(f){ u.voice=f; break; } } u.pitch=1.05; speechSynthesis.speak(u); }catch(e){} }
  function open(force){
    if(box) return;
    if(!force&&(standalone||ls("modelab.installed")==="1"||ss("ml-pwa-later")==="1")) return;
    if(!document.getElementById("mlxCss")){ var st=document.createElement("style"); st.id="mlxCss"; st.textContent=CSS; document.head.appendChild(st); }
    var dale=document.querySelector(".logo-dale-full"); var daleSrc=dale&&dale.getAttribute("src");
    var enc=encodeURIComponent, msg=SHARE_TEXT+" "+SITE;
    box=document.createElement("div"); box.id="mlx"; box.setAttribute("role","dialog"); box.setAttribute("aria-modal","true"); box.setAttribute("aria-labelledby","mlxT");
    if(light()) box.classList.add("lt");
    var install=(standalone||ls("modelab.installed")==="1")?'':'<h2 id="mlxT">'+(desktopLike?'Install ModeLab on this computer':'Add ModeLab to your Home Screen')+'</h2><p>'+esc(SAY)+'</p>'+
      '<button class="b big" id="mlxAdd" type="button"><svg class="sh" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg> '+(desktopLike?'Install ModeLab':'Add to Home Screen')+'</button>';
    box.innerHTML='<div class="c"><button class="x" type="button" aria-label="Close" id="mlxX">\u2715</button>'+
      '<div class="hd"><img class="ic" src="icon-192.png" alt="" width="64" height="64"><div><div class="wm" aria-label="Mode Lab"><span class="m">MODE</span><span class="l">LAB</span></div>'+
      '<div class="by">'+(daleSrc?'<img src="'+esc(daleSrc).replace(/"/g,"&quot;")+'" alt="Dale Taylor">':'Dale Taylor')+'</div></div></div>'+
      install+(standalone?'':'<div class="sep"></div>')+
      '<p class="love" id="mlxShareText">'+esc(SHARE_TEXT)+'</p>'+
      '<button class="b" id="mlxShare" type="button">'+SHARE_SVG+' Share ModeLab</button>'+
      '<div class="row">'+
        '<a class="p" href="sms:?&body='+enc(msg)+'" target="_blank" rel="noopener">Messages</a>'+
        '<a class="p" href="https://wa.me/?text='+enc(msg)+'" target="_blank" rel="noopener">WhatsApp</a>'+
        '<a class="p" href="https://www.facebook.com/sharer/sharer.php?u='+enc(SITE)+'" target="_blank" rel="noopener">Facebook</a>'+
        '<a class="p" href="https://twitter.com/intent/tweet?text='+enc(SHARE_TEXT)+'&url='+enc(SITE)+'" target="_blank" rel="noopener">X</a>'+
        '<a class="p" href="mailto:?subject='+enc("ModeLab")+'&body='+enc(msg)+'" target="_blank" rel="noopener">Email</a>'+
        '<button class="p" type="button" id="mlxCopy">Copy link</button>'+
      '</div><div class="ok" id="mlxOk" aria-live="polite"></div>'+
      '<div class="ft"><button class="b g" type="button" id="mlxLater">'+(standalone?'Close':'Continue in browser')+'</button></div></div>';
    document.body.appendChild(box);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if(box) box.classList.add("in"); }); });
    var later=function(){ ss("ml-pwa-later","1"); close(); };
    box.addEventListener("click",function(e){ if(e.target===box) later(); });
    document.getElementById("mlxX").onclick=later; document.getElementById("mlxLater").onclick=later;
    document.addEventListener("keydown",onKey,true);
    var ib=document.getElementById("mlxAdd"); if(ib) ib.onclick=function(){ if(deferred){ var d=deferred; d.prompt(); d.userChoice.then(function(c){ if(c&&c.outcome==="accepted"){ ls("modelab.installed","1"); close(); } }).catch(function(){}); deferred=null; return; } guide(); };
    var ok=document.getElementById("mlxOk");
    function copy(){ var done=function(){ ok.textContent="Link copied"; setTimeout(function(){ if(ok) ok.textContent=""; },2500); };
      try{ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(SITE).then(done,function(){ fallback(); done(); }); return; } }catch(e){}
      fallback(); done(); }
    function fallback(){ try{ var t=document.createElement("textarea"); t.value=SITE; t.setAttribute("readonly",""); t.style.position="fixed"; t.style.opacity="0"; document.body.appendChild(t); t.select(); document.execCommand("copy"); document.body.removeChild(t); }catch(e){} }
    document.getElementById("mlxCopy").onclick=copy;
    document.getElementById("mlxShare").onclick=function(){ if(navigator.share){ navigator.share({title:"ModeLab",text:SHARE_TEXT,url:SITE}).catch(function(){}); } else copy(); };
    speak();
    var f=box.querySelector(ib?"#mlxAdd":"#mlxShare"); try{ f.focus({preventScroll:true}); }catch(e){}
  }

  /* ---------- guided Add to Home Screen walkthrough ---------- */
  var iosVer=(function(){ var m=ua.match(/OS (\d+)_(\d+)/); return m?(+m[1])+(+m[2])/100:(iOS?17:0); })();
  var iosBrowser=/CriOS/.test(ua)?"chrome":/FxiOS/.test(ua)?"firefox":/EdgiOS/.test(ua)?"edge":/OPiOS|OPT\//.test(ua)?"opera":"safari";
  var isAndroid=/Android/.test(ua), isEdge=/Edg\//.test(ua), isFirefox=/Firefox\//.test(ua)&&!/Seamonkey/.test(ua), isSamsung=/SamsungBrowser/.test(ua);
  var isMacSafari=!iOS&&/Macintosh/.test(ua)&&/Safari\//.test(ua)&&!/Chrome|Chromium|Edg\//.test(ua);
  var PLUS='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var DOTS3='<b class="kb">\u22ee</b>', DOTSH='<b class="kb">\u2026</b>';
  function sheetMock(hi){ return '<div class="mock sheet"><div class="mrow"><span class="mi">\u2398</span>Copy</div><div class="mrow"><span class="mi">\u2606</span>Add to Favourites</div><div class="mrow hi"><span class="mi">'+PLUS+'</span>Add to Home Screen</div><div class="mrow"><span class="mi">\u270e</span>Markup</div></div>'; }
  function addMock(){ return '<div class="mock addbar"><span>Cancel</span><b>Add to Home Screen</b><span class="addbtn">Add</span></div><div class="mock appcard"><img src="icon-192.png" alt="" width="44" height="44"><div><b>ModeLab</b><small>modelab.app</small></div></div>'; }
  function steps(){
    var shareIco='<span class="kb">'+SHARE_SVG+'</span>';
    if(iOS){
      var where=device==="iPad"?"at the top right of the Safari toolbar":"in the bar at the bottom of Safari";
      if(iosBrowser==="safari") return {arrow:device==="iPad"?"tr":"bc",list:[
        {t:"Tap the Share button",d:"It\u2019s the square with an arrow "+shareIco+" "+where+". If you can\u2019t see the bar, scroll up a little, or tap \u2026 first.",m:'<div class="mock big-ico">'+SHARE_SVG+'</div>'},
        {t:"Scroll and tap Add to Home Screen",d:"Scroll down the share sheet and tap <b>Add to Home Screen</b>, the row with the "+PLUS.replace('width="22" height="22"','width="16" height="16" class="inl"')+" icon.",m:sheetMock()},
        {t:"Tap Add",d:"Tap <b>Add</b> at the top right. ModeLab appears on your Home Screen. Open it from there from now on.",m:addMock()}]};
      if(iosVer>=16.4&&iosBrowser==="chrome") return {arrow:"tr",list:[
        {t:"Tap the Share button",d:"In Chrome, tap Share "+shareIco+" at the top right, next to the address bar.",m:'<div class="mock big-ico">'+SHARE_SVG+'</div>'},
        {t:"Tap Add to Home Screen",d:"Scroll the list and tap <b>Add to Home Screen</b>.",m:sheetMock()},
        {t:"Tap Add",d:"Tap <b>Add</b>. ModeLab appears on your Home Screen.",m:addMock()}]};
      if(iosVer>=16.4&&(iosBrowser==="firefox"||iosBrowser==="edge")) return {arrow:"bc",list:[
        {t:"Open the menu",d:"Tap the menu button ("+(iosBrowser==="firefox"?"\u2261":DOTSH)+") at the bottom, then tap <b>Share</b> "+shareIco+".",m:'<div class="mock big-ico">'+SHARE_SVG+'</div>'},
        {t:"Tap Add to Home Screen",d:"Scroll the share sheet and tap <b>Add to Home Screen</b>.",m:sheetMock()},
        {t:"Tap Add",d:"Tap <b>Add</b>. ModeLab appears on your Home Screen.",m:addMock()}]};
      return {arrow:null,safari:true,list:[
        {t:"Open ModeLab in Safari",d:"This browser can\u2019t add apps to your Home Screen. Copy the link, open <b>Safari</b>, paste it into the address bar, then tap <b>Add to Home Screen</b> again.",m:'<button class="b g" type="button" id="mlxGCopy">Copy link</button><div class="ok" id="mlxGOk" aria-live="polite"></div>'}]};
    }
    if(isAndroid) return {arrow:"tr",list:[
      {t:"Open the browser menu",d:"Tap "+(isSamsung?"the menu \u2261 at the bottom":DOTS3+" at the top right")+".",m:'<div class="mock big-ico kb2">'+(isSamsung?"\u2261":"\u22ee")+'</div>'},
      {t:"Tap Install app",d:"Tap <b>Install app</b> or <b>Add to Home screen</b>.",m:'<div class="mock sheet"><div class="mrow">New tab</div><div class="mrow">Bookmarks</div><div class="mrow hi"><span class="mi">'+PLUS+'</span>Add to Home screen</div><div class="mrow">Settings</div></div>'},
      {t:"Tap Install",d:"Confirm with <b>Install</b> or <b>Add</b>. ModeLab appears on your Home Screen.",m:addMock()}]};
    if(isMacSafari) return {arrow:"tr",list:[
      {t:"Open the File menu",d:"In Safari\u2019s menu bar, choose <b>File</b>, or tap Share "+shareIco+" in the toolbar.",m:'<div class="mock big-ico">'+SHARE_SVG+'</div>'},
      {t:"Choose Add to Dock",d:"Choose <b>Add to Dock\u2026</b>.",m:'<div class="mock sheet"><div class="mrow">New Window</div><div class="mrow hi"><span class="mi">'+PLUS+'</span>Add to Dock\u2026</div><div class="mrow">Share</div></div>'},
      {t:"Click Add",d:"Click <b>Add</b>. ModeLab opens from your Dock like an app.",m:addMock()}]};
    return {arrow:"tr",list:[
      {t:"Open the browser menu",d:"Click "+(isEdge?DOTSH:DOTS3)+" at the top right of "+(isEdge?"Edge":isFirefox?"Firefox":"Chrome")+". In Chrome you can also click the install icon in the address bar.",m:'<div class="mock big-ico kb2">'+(isEdge?"\u2026":"\u22ee")+'</div>'},
      {t:isEdge?"Apps \u203a Install this site as an app":"Install ModeLab",d:isEdge?"Choose <b>Apps</b>, then <b>Install this site as an app</b>.":isFirefox?"Firefox on desktop can\u2019t install apps yet. Use Chrome or Edge, or bookmark ModeLab.":"Choose <b>Cast, save and share</b> \u203a <b>Install page as app</b>, or <b>Install ModeLab</b>.",m:'<div class="mock sheet"><div class="mrow">New tab</div><div class="mrow hi"><span class="mi">'+PLUS+'</span>Install ModeLab\u2026</div><div class="mrow">Settings</div></div>'},
      {t:"Click Install",d:"Click <b>Install</b>. ModeLab opens in its own window and from your apps.",m:addMock()}]};
  }
  var GCSS='\
#mlxg{position:fixed;inset:0;z-index:100002;display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));background:rgba(0,0,0,.66);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);opacity:0;transition:opacity .25s ease;font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Helvetica,Arial,sans-serif}\
#mlxg.in{opacity:1}\
#mlxg .gc{width:min(440px,100%);max-height:calc(100dvh - 120px);overflow:auto;background:linear-gradient(180deg,#17150f,#0d0c0a);color:#f4efe4;border:1px solid rgba(212,160,23,.5);border-radius:22px;padding:20px;box-shadow:0 30px 80px rgba(0,0,0,.6);transform:translateY(14px);transition:transform .35s cubic-bezier(.2,.9,.25,1.15)}\
#mlxg.in .gc{transform:none}\
#mlxg .kick{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#d4a017;font-weight:800;margin-bottom:6px}\
#mlxg h3{margin:0 0 8px;font-size:20px;line-height:1.25;color:#fff}\
#mlxg p{margin:0 0 14px;font-size:15.5px;line-height:1.5;color:#ddd5c5}\
#mlxg .kb{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 5px;border-radius:7px;border:1px solid rgba(212,160,23,.6);color:#f1d27a;vertical-align:-7px;font-weight:800}\
#mlxg .kb .sh{width:16px;height:16px}\
#mlxg .inl{vertical-align:-3px}\
#mlxg .mock{margin:0 0 14px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}\
#mlxg .big-ico{display:flex;align-items:center;justify-content:center;height:96px;color:#0a84ff;font-size:44px;font-weight:900}\
#mlxg .big-ico .sh{width:46px;height:46px;animation:mlxPulse 1.6s ease-in-out infinite}\
#mlxg .kb2{color:#f1d27a}\
#mlxg .sheet{padding:4px 0}\
#mlxg .mrow{display:flex;align-items:center;gap:12px;padding:11px 14px;font-size:15px;border-top:1px solid rgba(255,255,255,.07);color:#e9e2d4}\
#mlxg .mrow:first-child{border-top:0}\
#mlxg .mi{display:inline-flex;width:24px;justify-content:center;opacity:.85}\
#mlxg .mrow.hi{background:rgba(212,160,23,.16);color:#fff;font-weight:700;box-shadow:inset 3px 0 0 #d4a017;animation:mlxGlow 1.8s ease-in-out infinite}\
#mlxg .addbar{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;font-size:14px;color:#cfc6b4;margin-bottom:8px}\
#mlxg .addbar b{color:#fff}\
#mlxg .addbtn{color:#0a84ff;font-weight:800;padding:4px 10px;border-radius:999px;box-shadow:0 0 0 2px #d4a017;animation:mlxGlow 1.8s ease-in-out infinite}\
#mlxg .appcard{display:flex;align-items:center;gap:12px;padding:12px 14px}\
#mlxg .appcard img{border-radius:10px}\
#mlxg .appcard small{display:block;color:#a99f8c;font-size:12px}\
#mlxg .dots{display:flex;gap:7px;justify-content:center;margin:2px 0 14px}\
#mlxg .dots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.22);transition:all .2s}\
#mlxg .dots i.on{width:22px;border-radius:999px;background:#d4a017}\
#mlxg .nav{display:flex;gap:10px}\
#mlxg .nav .b{flex:1}\
#mlxg .b{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:999px;border:1px solid #d4a017;background:linear-gradient(180deg,#e2b12a,#c99512);color:#16120a;font-weight:800;font-size:16px;cursor:pointer;width:100%;transition:transform .12s ease}\
#mlxg .b:active{transform:scale(.97)}\
#mlxg .b.g{background:transparent;color:#f4efe4;border-color:rgba(255,255,255,.22);font-weight:700}\
#mlxg .b[disabled]{opacity:.35}\
#mlxg .ok{min-height:18px;margin:-6px 0 10px;text-align:center;font-size:13px;color:#22c55e;font-weight:700}\
#mlxg .arrow{position:fixed;width:64px;height:64px;color:#d4a017;filter:drop-shadow(0 4px 12px rgba(0,0,0,.6));pointer-events:none}\
#mlxg .arrow.bc{left:50%;bottom:max(8px,env(safe-area-inset-bottom));margin-left:-32px;animation:mlxDown 1.1s ease-in-out infinite}\
#mlxg .arrow.tr{right:18px;top:max(6px,env(safe-area-inset-top));transform:rotate(180deg);animation:mlxUp 1.1s ease-in-out infinite}\
#mlxg .x{position:absolute;top:12px;right:12px}\
#mlxg :focus-visible{outline:2px solid #d4a017;outline-offset:2px}\
@keyframes mlxDown{0%,100%{transform:translateY(-6px)}50%{transform:translateY(6px)}}\
@keyframes mlxUp{0%,100%{transform:rotate(180deg) translateY(-6px)}50%{transform:rotate(180deg) translateY(6px)}}\
@keyframes mlxPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}\
@keyframes mlxGlow{0%,100%{filter:brightness(1)}50%{filter:brightness(1.25)}}\
#mlxg.lt{background:rgba(40,32,20,.4)}\
#mlxg.lt .gc{background:linear-gradient(180deg,#fffdf8,#f6f0e3);color:#2a2118;border-color:rgba(176,128,10,.5)}\
#mlxg.lt h3{color:#1c1812}#mlxg.lt p{color:#4a3f2e}\
#mlxg.lt .mock{background:#fff;border-color:rgba(0,0,0,.1)}#mlxg.lt .mrow{color:#2a2118;border-color:rgba(0,0,0,.07)}#mlxg.lt .mrow.hi{background:rgba(212,160,23,.18);color:#1c1812}\
#mlxg.lt .addbar,#mlxg.lt .addbar b{color:#2a2118}#mlxg.lt .kb{color:#7a5806;border-color:rgba(176,128,10,.6)}\
#mlxg.lt .dots i{background:rgba(0,0,0,.15)}#mlxg.lt .dots i.on{background:#d4a017}#mlxg.lt .b.g{color:#2a2118;border-color:rgba(0,0,0,.2)}\
@media (prefers-reduced-motion:reduce){#mlxg,#mlxg .gc{transition:none!important}#mlxg *{animation:none!important}#mlxg .arrow.tr{transform:rotate(180deg)}}';
  var ARROW='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6v40" stroke="currentColor" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M14 32l18 20 18-20" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  var g=null;
  function guide(startAt){
    if(!document.getElementById("mlxgCss")){ var st=document.createElement("style"); st.id="mlxgCss"; st.textContent=GCSS; document.head.appendChild(st); }
    var S=steps(), i=startAt||0, n=S.list.length;
    if(g&&g.parentNode) g.parentNode.removeChild(g);
    g=document.createElement("div"); g.id="mlxg"; g.setAttribute("role","dialog"); g.setAttribute("aria-modal","true"); g.setAttribute("aria-labelledby","mlxgT");
    if(light()) g.classList.add("lt");
    document.body.appendChild(g);
    function render(){
      var st=S.list[i];
      g.innerHTML=((S.arrow&&i===0)?'<div class="arrow '+S.arrow+'">'+ARROW+'</div>':'')+
        '<div class="gc" style="position:relative"><div class="kick">'+(n>1?'Step '+(i+1)+' of '+n:'Add to Home Screen')+'</div><h3 id="mlxgT">'+st.t+'</h3><p>'+st.d+'</p>'+st.m+
        (n>1?'<div class="dots" aria-hidden="true">'+S.list.map(function(_,k){ return '<i class="'+(k===i?'on':'')+'"></i>'; }).join('')+'</div>':'')+
        '<div class="nav">'+(n>1?'<button class="b g" type="button" id="mlxgBack"'+(i===0?' disabled':'')+'>Back</button>':'<button class="b g" type="button" id="mlxgBack">Back</button>')+
        '<button class="b" type="button" id="mlxgNext">'+(i<n-1?'Next':'Done')+'</button></div></div>';
      var bk=document.getElementById("mlxgBack"), nx=document.getElementById("mlxgNext");
      bk.onclick=function(){ if(n===1||i===0){ end(); return; } i--; render(); };
      nx.onclick=function(){ if(i<n-1){ i++; render(); } else end(); };
      var gc=document.getElementById("mlxGCopy"); if(gc) gc.onclick=function(){ var ok=document.getElementById("mlxGOk");
        var done=function(){ if(ok){ ok.textContent="Link copied"; } };
        try{ navigator.clipboard.writeText(SITE).then(done,done); }catch(e){ done(); } };
      try{ nx.focus({preventScroll:true}); }catch(e){}
    }
    function end(){ var x=g; g=null; if(!x) return; x.classList.remove("in"); setTimeout(function(){ if(x.parentNode) x.parentNode.removeChild(x); },260); }
    g.addEventListener("click",function(e){ if(e.target===g) end(); });
    render(); requestAnimationFrame(function(){ requestAnimationFrame(function(){ if(g) g.classList.add("in"); }); });
    window.__mlxGuide={go:function(k){ i=k; render(); },n:n,arrow:S.arrow};
  }
  window.ModeLabInstall=function(){ if(deferred){ var d=deferred; deferred=null; d.prompt(); return; } guide(); };
  window.ModeLabShare=function(){ open(true); };
  function ready(fn){ if(document.readyState==="complete") fn(); else window.addEventListener("load",fn); }
  ready(function(){ setTimeout(function(){ open(false); },700); });
})();

/* ---------- guided lessons: slim floating In-Lab Lesson Bar (mlw=lesson, mls=step, mln=total, mlc=cue) ---------- */
(function(){
  try{
    var D=document, L=location, file=(L.pathname.split("/").pop()||"");
    if(/^Lessons(\.html)?$/i.test(file)){ try{ sessionStorage.removeItem("ml-guide-ret"); }catch(e){} return; }
    var K="ml-guide-ret", q=new URLSearchParams(L.search||"");
    var w=parseInt(q.get("mlw")||"0",10), s=parseInt(q.get("mls")||"0",10), n=parseInt(q.get("mln")||"6",10);
    var cue=(q.get("mlc")||"").trim().slice(0,140), r=null, fid=q.get("mlfocus");
    if(w>0 && w<=300 && s>=1 && s<=20){
      r={w:w,s:s,n:(n>=1&&n<=20?n:6),c:cue,at:Date.now()};
      try{ sessionStorage.setItem(K,JSON.stringify(r)); }catch(e){}
    } else {
      try{ r=JSON.parse(sessionStorage.getItem(K)||"null"); }catch(e){ r=null; }
      if(r && (!r.at || Date.now()-r.at>6*3600*1000)) r=null;
    }
    if(fid && !/^[\w-]{1,40}$/.test(fid)) fid=null;
    function escH(x){ return String(x||"").replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
    var CSS="#mlLessonBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;width:min(760px,calc(100vw - 20px));display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px 8px 14px;border-radius:16px;background:rgba(16,17,22,.94);color:#f3f4f6;border:1px solid rgba(212,160,23,.65);box-shadow:0 10px 28px rgba(0,0,0,.48);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font:500 13.5px/1.3 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}"+
      "html[data-theme='light'] #mlLessonBar{background:rgba(255,253,247,.96);color:#18181b;border-color:rgba(180,130,10,.55);box-shadow:0 8px 24px rgba(0,0,0,.18)}"+
      "#mlLessonBar .mlb-info{min-width:0;flex:1 1 auto;display:flex;flex-direction:column;gap:2px}"+
      "#mlLessonBar .mlb-meta{font-weight:800;font-size:11.5px;letter-spacing:.05em;text-transform:uppercase;color:#d4a017}"+
      "html[data-theme='light'] #mlLessonBar .mlb-meta{color:#9a7200}"+
      "#mlLessonBar .mlb-cue{font-size:13px;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
      "#mlLessonBar .mlb-acts{display:flex;align-items:center;gap:8px;flex:0 0 auto}"+
      "#mlLessonBar a.mlb-back{display:inline-flex;align-items:center;min-height:38px;padding:0 11px;border-radius:999px;border:1px solid rgba(148,163,184,.45);color:inherit!important;text-decoration:none!important;font-weight:700;font-size:13px;white-space:nowrap}"+
      "#mlLessonBar a.mlb-next{display:inline-flex;align-items:center;gap:5px;min-height:38px;padding:0 15px;border-radius:999px;background:#d4a017;color:#111!important;text-decoration:none!important;font-weight:800;font-size:13.5px;white-space:nowrap;box-shadow:0 2px 10px rgba(212,160,23,.3)}"+
      "#mlLessonBar a:focus-visible{outline:3px solid #fff;outline-offset:2px}"+
      "@media (max-width:600px){#mlLessonBar{flex-wrap:wrap;gap:6px 8px;padding:8px 10px;border-radius:14px}#mlLessonBar .mlb-info{flex:1 0 100%}#mlLessonBar .mlb-cue{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}#mlLessonBar .mlb-acts{width:100%;justify-content:space-between}#mlLessonBar a.mlb-next{flex:1 1 auto;justify-content:center}}"+
      ".ml-guide-hl{animation:mlGuideHl 1.2s ease-in-out 4;border-radius:10px}@keyframes mlGuideHl{0%,100%{box-shadow:0 0 0 0 rgba(212,160,23,0)}50%{box-shadow:0 0 0 5px rgba(212,160,23,.85)}}";
    function add(){
      if(!r && !fid) return;
      var st=D.createElement("style"); st.textContent=CSS; D.head.appendChild(st);
      if(r && !D.getElementById("mlLessonBar")){
        var bar=D.createElement("div"); bar.id="mlLessonBar"; bar.setAttribute("role","region"); bar.setAttribute("aria-label","Lesson navigation");
        var nextStep=Math.min(r.n, r.s+1);
        var cueTxt=r.c || "Finish this step, then tap Done \u2192 Next to continue.";
        bar.innerHTML='<div class="mlb-info"><div class="mlb-meta">Lesson '+r.w+' \u00b7 Step '+r.s+' of '+r.n+'</div><div class="mlb-cue">'+escH(cueTxt)+'</div></div>'+
          '<div class="mlb-acts">'+
            '<a class="mlb-back" id="mlBackLesson" href="Lessons.html?w='+r.w+'&step='+r.s+'" target="_top">&#8592; Lesson</a>'+
            '<a class="mlb-next" id="mlDoneNext" href="Lessons.html?w='+r.w+'&step='+nextStep+'&done='+r.s+'" target="_top">Done &#8594; Next</a>'+
          '</div>';
        bar.addEventListener("click",function(e){ if(e.target.closest&&e.target.closest("a")){ try{ sessionStorage.removeItem(K); }catch(_){} } });
        D.body.appendChild(bar);
      }
      if(fid) setTimeout(function(){ var el=D.getElementById(fid); if(!el) return; el.classList.add("ml-guide-hl");
        var b=el.getBoundingClientRect(); if(b.top>innerHeight-80 || b.bottom<0) el.scrollIntoView({behavior:"smooth",block:"center"});
        setTimeout(function(){ el.classList.remove("ml-guide-hl"); },5200); },1400);
    }
    if(D.readyState==="loading") D.addEventListener("DOMContentLoaded",add); else add();
  }catch(e){}
})();
