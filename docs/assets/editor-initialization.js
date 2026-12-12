(() => {
 const screen=document.querySelector("[data-editor-initialization]");
 const message=screen.querySelector("[data-editor-init-message]");
 const retry=screen.querySelector("button");
 retry.onclick=()=>location.reload();
 import("./studio-editor.mjs?v=72").then(()=>{
  screen.hidden=true;
  screen.closest("main").removeAttribute("data-editor-initializing");
 }).catch(()=>{
  screen.closest("main").setAttribute("data-editor-initializing","");
  message.textContent=screen.querySelector("[data-editor-init-error]").textContent;
  screen.dataset.failed="";
  retry.hidden=false;
 });
})();
