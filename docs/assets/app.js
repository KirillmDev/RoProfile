"use strict";
(function(){
  var navToggle=document.querySelector(".mobile-toggle");
  var nav=document.querySelector(".site-nav");
  if(navToggle&&nav){navToggle.addEventListener("click",function(){var open=navToggle.getAttribute("aria-expanded")==="true";navToggle.setAttribute("aria-expanded",String(!open));nav.classList.toggle("open",!open);});}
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
  if(filter){filter.addEventListener("input",function(){
    var q=filter.value.trim().toLowerCase(),visible=0;
    document.querySelectorAll(".command-card").forEach(function(card){var show=card.dataset.keywords.indexOf(q)!==-1;card.hidden=!show;if(show)visible++;});
    var empty=document.getElementById("no-commands");if(empty)empty.hidden=visible!==0;
  });}
  document.querySelectorAll("[data-copy]").forEach(function(btn){
    btn.addEventListener("click",function(){
      var value=btn.getAttribute("data-copy");
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(value).then(function(){btn.textContent="Copied!";setTimeout(function(){btn.textContent="Copy";},1400);}).catch(function(){btn.textContent=value;});}
      else{btn.textContent=value;}
    });
  });
  var form=document.getElementById("profile-form");
  if(!form)return;
  var result=document.getElementById("lookup-result"),status=document.getElementById("lookup-status"),button=form.querySelector('button[type="submit"]');
  function node(tag,text,className){var e=document.createElement(tag);if(className)e.className=className;e.textContent=text;return e;}
  function entry(parent,label,value){var div=node("div","","profile-stat");div.append(node("small",label),node("strong",String(value==null?"Unavailable":value)));parent.append(div);}
  form.addEventListener("submit",async function(event){
    event.preventDefault();
    var name=document.getElementById("username").value.trim().replace(/^@/,"");
    if(!/^[A-Za-z0-9_]{1,20}$/.test(name)){status.textContent="Enter a valid Roblox username (letters, numbers and underscores).";return;}
    result.hidden=true;result.replaceChildren();button.disabled=true;status.textContent="Retrieving public Roblox information...";
    try{
      var response=await fetch("https://roprofile.robloxtop1742.workers.dev/api/profile?username="+encodeURIComponent(name),{method:"GET",mode:"cors",signal:AbortSignal.timeout(12000)});
      var data=await response.json().catch(function(){return {};});
      if(!response.ok||!data||!data.user)throw Error(data.error||"Profile lookup is unavailable. The Cloudflare Worker may not be deployed.");
      var u=data.user,stats=data.stats||{};
      var header=node("div","","result-header"),identity=node("div","","result-identity");
      identity.append(node("div",u.displayName||u.username,"result-title"),node("div","@"+u.username,"muted"));
      if(stats.avatar){var pic=document.createElement("img");pic.src=stats.avatar;pic.alt="Avatar for "+u.username;pic.width=78;pic.height=78;pic.referrerPolicy="no-referrer";header.append(pic);}
      header.append(identity);result.append(header);
      var grid=node("div","","result-grid");
      entry(grid,"USER ID",u.id);entry(grid,"JOINED",new Date(u.created).toLocaleDateString("en-US",{dateStyle:"medium",timeZone:"UTC"}));
      entry(grid,"FOLLOWERS",stats.followers==null?"Unavailable":Number(stats.followers).toLocaleString("en-US"));
      entry(grid,"CONNECTIONS",stats.connections==null?"Unavailable":Number(stats.connections).toLocaleString("en-US"));
      entry(grid,"VERIFIED",u.verified?"Yes":"No");entry(grid,"FOLLOWING",stats.following==null?"Unavailable":Number(stats.following).toLocaleString("en-US"));
      result.append(grid);
      if(u.description)result.append(node("p",u.description,"result-description"));
      var a=node("a","Open Roblox profile ↗","button button-outline result-link");a.href="https://www.roblox.com/users/"+u.id+"/profile";a.target="_blank";a.rel="noopener noreferrer";result.append(a);
      result.hidden=false;status.textContent="Public profile loaded.";
    }catch(error){status.textContent=error.name==="TimeoutError"?"The profile API timed out. Try again.":error instanceof TypeError?"Can't connect to RoProfile API. The Cloudflare Worker may still be on an old deployment, or the request may be blocked.":(error.message||"Unable to retrieve profile.");}
    finally{button.disabled=false;}
  });
})();