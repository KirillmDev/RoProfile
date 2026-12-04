"use strict";
(function(){
  var navToggle=document.querySelector(".mobile-toggle");
  var nav=document.querySelector(".site-nav");
  if(navToggle&&nav){function closeNav(){var wasOpen=navToggle.getAttribute("aria-expanded")==="true";navToggle.setAttribute("aria-expanded","false");nav.classList.remove("open");return wasOpen;}navToggle.addEventListener("click",function(){var open=navToggle.getAttribute("aria-expanded")==="true";navToggle.setAttribute("aria-expanded",String(!open));nav.classList.toggle("open",!open);});nav.addEventListener("click",function(e){if(e.target.closest("a"))closeNav();});document.addEventListener("keydown",function(e){if(e.key==="Escape"&&closeNav()){e.preventDefault();navToggle.focus();}});document.addEventListener("click",function(e){if(!nav.contains(e.target)&&!navToggle.contains(e.target))closeNav();});}
  var menus=[...document.querySelectorAll(".rp-nav-dropdown")];if(nav&&!nav.querySelector('a[href="/catalog/"]')){var explorer=nav.querySelector('a[href="/explorer/"]');if(explorer){var catalog=document.createElement("a");catalog.href="/catalog/";catalog.textContent="Tool catalog";explorer.before(catalog);}}if(nav&&!nav.querySelector('a[href="/changelog/"]')){var statsLink=nav.querySelector('a[href="/stats/"]');if(statsLink){var updates=document.createElement("a");updates.href="/changelog/";updates.textContent="What\'s New";statsLink.after(updates);}}menus.forEach(function(menu){menu.addEventListener("toggle",function(){if(menu.open)menus.forEach(function(other){if(other!==menu)other.open=false;});});});document.addEventListener("click",function(e){menus.forEach(function(menu){if(!menu.contains(e.target)||e.target.closest(".rp-nav-menu a"))menu.open=false;});});document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!e.defaultPrevented)menus.forEach(function(menu){if(menu.open){menu.open=false;menu.querySelector("summary").focus();}});});
  document.querySelectorAll("[data-demo]").forEach(function(button){
    button.addEventListener("click",function(){
      document.querySelectorAll("[data-demo]").forEach(function(b){b.classList.toggle("selected",b===button);b.setAttribute("aria-pressed",String(b===button));});
      var mode=button.dataset.demo,bal=document.getElementById("demo-balance");
      if(bal)bal.hidden=mode!=="robux";
      var name=document.getElementById("demo-name"),conn=document.getElementById("demo-connections"),followers=document.getElementById("demo-followers");
      if(name)name.textContent=mode==="compare"?"PlayerOne / PlayerTwo":"ExamplePlayer";
      if(conn)conn.textContent=mode==="compare"?"128 / 45":"128";
      if(followers)followers.textContent=mode==="compare"?"2,480 / 820":"2,480";
    });
  });
  var filter=document.getElementById("command-filter");
  if(filter){var category="all",tabs=document.querySelectorAll("[data-command-category]"),cards=[...document.querySelectorAll("#command-grid .command-card")];
    function applyFilter(){var q=filter.value.trim().toLowerCase().replace(/^\//,""),visible=0;cards.forEach(function(card){var show=(category==="all"||card.dataset.category===category)&&((card.dataset.keywords||"")+" "+card.textContent).toLowerCase().includes(q);card.hidden=!show;if(show)visible++;});document.getElementById("no-commands").hidden=visible!==0;var count=document.getElementById("command-count");if(count)count.textContent=visible+" of "+cards.length+" commands";}
    filter.addEventListener("input",applyFilter);tabs.forEach(function(tab){tab.addEventListener("click",function(){category=tab.dataset.commandCategory;tabs.forEach(b=>b.setAttribute("aria-pressed",String(b===tab)));applyFilter();});});applyFilter();
  }
  document.querySelectorAll("[data-copy]").forEach(function(btn){
    btn.addEventListener("click",function(){
      var value=btn.getAttribute("data-copy");
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(value).then(function(){if(/^\/[a-z]+$/.test(value))window.roprofileTrack?.("command_copied",value.slice(1));btn.textContent=window.rpTranslate?.("Copied!")||"Copied!";setTimeout(function(){btn.textContent=window.rpTranslate?.("Copy")||"Copy";},1400);}).catch(function(){btn.textContent=value;});}
      else{btn.textContent=value;}
    });
  });

  var form=document.getElementById("profile-form");
  if(!form)return;
  var result=document.getElementById("lookup-result");
  var status=document.getElementById("lookup-status");
  var button=form.querySelector('button[type="submit"]');
  var mode="profile",requestId=0;
  var extraCompare=document.getElementById("compare-extra"),extraRobux=document.getElementById("robux-extra");
  var noteRobux=document.getElementById("robux-note");
  var icons="./assets/icons/";
  function node(tag,text,className){var e=document.createElement(tag);if(className)e.className=className;if(text!=null)e.textContent=text;return e;}
  function icon(name){var image=document.createElement("img");image.src=icons+name+(["RobuxGold","RobuxWhite","Verified"].includes(name)?".png":".svg");image.alt="";image.width=16;image.height=16;return image;}
  function stat(parent,label,value,iconName){var div=node("div","","profile-stat"),small=node("small",null);if(iconName)small.append(icon(iconName));small.append(document.createTextNode(label));div.append(small,node("strong",String(value==null?"Unavailable":value)));parent.append(div);}
  function valid(name){return /^[A-Za-z0-9_]{1,20}$/.test(name);}
  function number(value){return value==null?"Unavailable":Number(value).toLocaleString("en-US");}
  function syncInputs(){var second=document.getElementById("username2"),amount=document.getElementById("robux-amount");second.disabled=mode!=="compare";second.required=mode==="compare";amount.disabled=mode!=="robux";amount.required=mode==="robux";}syncInputs();window.addEventListener("pageshow",syncInputs);document.querySelectorAll("[data-tool]").forEach(function(tab){tab.addEventListener("click",function(){
    mode=tab.dataset.tool;requestId++;button.disabled=false;form.removeAttribute("aria-busy");
    document.querySelectorAll("[data-tool]").forEach(function(b){var active=b===tab;b.classList.toggle("selected",active);b.setAttribute("aria-pressed",String(active));});
    extraCompare.hidden=mode!=="compare";extraRobux.hidden=mode!=="robux";noteRobux.hidden=mode!=="robux";
    syncInputs();
    button.firstChild.textContent=mode==="profile"?"Search profile ":mode==="compare"?"Compare accounts ":"Create fun report ";
    result.hidden=true;result.replaceChildren();status.textContent="Public information only — no Roblox login or passwords.";
  });});
  var initialTool=new URLSearchParams(location.search).get("tool");if(["profile","compare","robux"].includes(initialTool)){var quick=document.querySelector(".rp-quick-tools");if(quick)quick.open=true;document.querySelector('[data-tool="'+initialTool+'"]')?.click();if(location.hash==="#lookup")requestAnimationFrame(function(){document.getElementById("lookup")?.scrollIntoView({block:"start"});});}
  async function lookup(name){
    var response=await fetch("https://api.roprofile.fun/api/profile?username="+encodeURIComponent(name),{method:"GET",mode:"cors",signal:AbortSignal.timeout(28000)});
    var data=await response.json().catch(function(){return {};});
    if(!response.ok||!data.user)throw Error(data.error||"The Roblox API is currently unavailable.");
    return data;
  }
  var creator=document.getElementById("creator-avatar");if(creator){lookup("VexorCreator").then(function(data){if(String(data.user.id)==="10436912462"&&data.stats?.avatar){creator.src=data.stats.avatar;creator.classList.add("loaded");}}).catch(function(){});}
  function renderProfile(data,showBalance,amount){
    var u=data.user,stats=data.stats||{},card=node("article",null,"profile-result");
    var header=node("div",null,"result-header"),identity=node("div",null,"result-identity");
    identity.append(node("h3",u.displayName||u.username,"result-title"),node("div","@"+u.username,"muted"));
    if(stats.avatar){var head=document.createElement("img");head.src=stats.avatar;head.alt="Headshot of "+u.username;head.width=78;head.height=78;head.loading="lazy";head.referrerPolicy="no-referrer";header.append(head);}
    header.append(identity);card.append(header);
    var grid=node("div",null,"result-grid");
    stat(grid,"User ID",u.id,"UserID");
    stat(grid,"Join date",new Date(u.created).toLocaleDateString("en-US",{dateStyle:"medium",timeZone:"UTC"}),"Calendar");
    stat(grid,"Followers",number(stats.followers),"Followers");
    stat(grid,"Connections",number(stats.connections),"Connections");
    stat(grid,"Following",number(stats.following),"Following");
    stat(grid,"Verified",u.verified==null?"Unavailable":u.verified?"Yes":"No",u.verified?"Verified":"Information");stat(grid,"Account status",u.banned==null?"Unavailable":u.banned?"Banned":"Not banned",u.banned==null?"Information":u.banned?"Error":"Success");
    card.append(grid);if(data.cache?.stale||data.cache?.partial){card.append(node("p",data.cache.stale?"Cached data • Last updated: "+(data.cache.updatedAt?new Date(data.cache.updatedAt).toLocaleString():"Unknown")+(data.cache.partial?" • Some fields unavailable":""):"Some public statistics are temporarily unavailable.","result-description"));}
    if(u.description)card.append(node("p",u.description,"result-description"));
    if(showBalance){
      var report=node("div",null,"fictional-balance");
      report.append(node("small","SIMULATED ROBUX BALANCE"));
      var value=node("strong",null);value.append(icon("RobuxWhite"),document.createTextNode(number(amount)));
      report.append(value,node("p","Fictional amount entered by the user. Not an actual Roblox balance."));
      card.append(report);
    }
    var actions=node("div",null,"result-extra");
    
    var link=node("a","Open Roblox profile ↗","button button-outline result-link");link.href="https://www.roblox.com/users/"+encodeURIComponent(u.id)+"/profile";link.rel="noopener noreferrer";link.target="_blank";actions.append(link);card.append(actions);
    return card;
  }
  form.addEventListener("submit",async function(event){
    event.preventDefault();
    var username=document.getElementById("username").value.trim().replace(/^@/,"");
    var second=document.getElementById("username2").value.trim().replace(/^@/,"");
    var amountText=document.getElementById("robux-amount").value;
    if(!valid(username)||(mode==="compare"&&!valid(second))){status.textContent="Enter valid Roblox usernames (letters, numbers and underscores).";return;}
    if(mode==="robux"&&(!/^\d{1,12}$/.test(amountText)||!Number.isSafeInteger(Number(amountText))||Number(amountText)>999999999999)){status.textContent="Enter a fictional amount between 0 and 999,999,999,999.";return;}
    window.roprofileTrack?.("profile_search",mode);
    var current=++requestId,requestedMode=mode;result.hidden=false;result.replaceChildren(node("div","Loading public profile…","lookup-loading"));button.disabled=true;form.setAttribute("aria-busy","true");
    status.textContent=mode==="compare"?"Comparing public profiles...":"Retrieving public Roblox information...";
    try{
      var data=await Promise.all(mode==="compare"?[lookup(username),lookup(second)]:[lookup(username)]);
      if(current!==requestId)return;result.replaceChildren();var list=node("div",null,"web-results"+(data.length===1?" single":""));
      data.forEach(function(item){list.append(renderProfile(item,requestedMode==="robux",Number(amountText)));});
      result.append(list);result.hidden=false;
      status.textContent=mode==="compare"?"Both public profiles loaded.":mode==="robux"?"Fictional report ready. It is not a real Robux balance.":"Public profile loaded.";
    }catch(error){if(current!==requestId)return;result.hidden=true;result.replaceChildren();status.textContent=error.name==="TimeoutError"?"Profile request timed out. Try again.":error instanceof TypeError?"Could not connect to RoProfile API. Try again later.":(error.message||"Unable to retrieve profile.");}
    finally{if(current===requestId){button.disabled=false;form.removeAttribute("aria-busy");}}
  });
})();
// Local navigation: no API calls, no account required.
import("/assets/navigation.mjs?v=5").catch(e=>console.warn("Navigation unavailable",e.message));
