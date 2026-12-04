// Explicit, localized account preference controls.
const messages={
 en:{title:"Cloud preferences",intro:"Save or restore your appearance, currency and favorite tools. Nothing is uploaded automatically. New Studio tools remain local favorites until cloud support is added.",check:"Check cloud settings",upload:"Save this device to cloud",download:"Restore cloud settings",remove:"Delete cloud settings",confirm:"Confirm",cancel:"Cancel",device:"This device",cloud:"Cloud copy",unchecked:"Check your cloud settings before making changes.",empty:"No cloud copy yet.",identical:"Cloud and device settings match.",conflict:"Settings differ. Choose which copy to keep.",invalid:"Cloud settings could not be validated.",busy:"Working…",saved:"Cloud settings saved.",restored:"Settings restored. Reload to apply them.",deleted:"Cloud copy deleted. Device settings were kept.",error:"Unable to complete the operation. Check again before retrying.",changed:"Settings or account changed. Check again before continuing.",askUpload:"Replace the cloud copy with this device’s settings?",askDownload:"Replace this device’s settings with the cloud copy?",askRemove:"Delete the cloud copy? Other devices keep their local settings.",reload:"Reload to apply",theme:"Theme",accent:"Accent",language:"Language",motion:"Animations",density:"Density",currency:"Currency",favorites:"Favorite tools",values:{dark:"Dark",light:"Light",system:"System",blue:"Ocean blue",violet:"Violet",teal:"Teal",on:"Enabled",off:"Reduced",comfortable:"Comfortable",compact:"Compact"}},
 uk:{title:"Хмарні налаштування",intro:"Зберігайте або відновлюйте оформлення, валюту й обрані інструменти. Нічого не завантажується автоматично. Нові інструменти Studio залишаються локальним обраним до додавання хмарної підтримки.",check:"Перевірити хмарні налаштування",upload:"Зберегти цей пристрій у хмарі",download:"Відновити з хмари",remove:"Видалити хмарні налаштування",confirm:"Підтвердити",cancel:"Скасувати",device:"Цей пристрій",cloud:"Хмарна копія",unchecked:"Перевірте хмарні налаштування перед змінами.",empty:"Хмарної копії ще немає.",identical:"Хмарні й локальні налаштування збігаються.",conflict:"Налаштування відрізняються. Виберіть, яку копію зберегти.",invalid:"Не вдалося перевірити хмарні налаштування.",busy:"Виконується…",saved:"Хмарні налаштування збережено.",restored:"Налаштування відновлено. Перезавантажте сторінку.",deleted:"Хмарну копію видалено. Налаштування пристрою збережено.",error:"Не вдалося завершити дію. Перевірте ще раз.",changed:"Налаштування або акаунт змінилися. Перевірте ще раз.",askUpload:"Замінити хмарну копію налаштуваннями цього пристрою?",askDownload:"Замінити налаштування цього пристрою хмарною копією?",askRemove:"Видалити хмарну копію? Інші пристрої збережуть локальні налаштування.",reload:"Перезавантажити для застосування",theme:"Тема",accent:"Акцент",language:"Мова",motion:"Анімації",density:"Щільність",currency:"Валюта",favorites:"Обрані інструменти",values:{dark:"Темна",light:"Світла",system:"Системна",blue:"Синій",violet:"Фіолетовий",teal:"Бірюзовий",on:"Увімкнено",off:"Зменшено",comfortable:"Звичайна",compact:"Компактна"}},
 ru:{title:"Облачные настройки",intro:"Сохраняйте или восстанавливайте оформление, валюту и избранные инструменты. Ничего не загружается автоматически. Избранное новых инструментов Studio пока остаётся на устройстве.",check:"Проверить облачные настройки",upload:"Сохранить настройки в облаке",download:"Восстановить из облака",remove:"Удалить облачные настройки",confirm:"Подтвердить",cancel:"Отмена",device:"Это устройство",cloud:"Облачная копия",unchecked:"Проверьте облачные настройки перед изменениями.",empty:"Облачной копии пока нет.",identical:"Облачные и локальные настройки совпадают.",conflict:"Настройки отличаются. Выберите, какую копию сохранить.",invalid:"Не удалось проверить облачные настройки.",busy:"Выполняется…",saved:"Облачные настройки сохранены.",restored:"Настройки восстановлены. Перезагрузите страницу.",deleted:"Облачная копия удалена. Настройки устройства сохранены.",error:"Не удалось завершить действие. Проверьте ещё раз.",changed:"Настройки или аккаунт изменились. Проверьте ещё раз.",askUpload:"Заменить облачную копию настройками этого устройства?",askDownload:"Заменить настройки этого устройства облачной копией?",askRemove:"Удалить облачную копию? Другие устройства сохранят локальные настройки.",reload:"Перезагрузить для применения",theme:"Тема",accent:"Акцент",language:"Язык",motion:"Анимации",density:"Плотность",currency:"Валюта",favorites:"Избранные инструменты",values:{dark:"Тёмная",light:"Светлая",system:"Системная",blue:"Синий",violet:"Фиолетовый",teal:"Бирюзовый",on:"Включены",off:"Уменьшены",comfortable:"Обычная",compact:"Компактная"}}
};
export function preferencePanelTitle(language){return (messages[language]||messages.en).title}
export function mountPreferencesSync(host,controller,{language="en",reload=()=>{try{const lang=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}").language;if(window.rpLocaleNavigation&&lang!==window.rpLocaleNavigation.language&&window.rpLocaleNavigation.navigate(lang))return}catch{}location.reload()},autoReload=false}={}){
 const copy=messages[language]||messages.en,doc=host.ownerDocument;
 const make=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node};
 const button=(label,fn)=>{const b=make("button",label,"button button-outline");b.type="button";b.onclick=fn;return b};
 let current={state:"unchecked"},busy=false,disposed=false,choice=null,notice="",restored=false;
 host.classList.add("rp-pref-sync");host.setAttribute("data-no-translate","");
 host.setAttribute("aria-label",copy.title);
 function summary(snapshot,title){
  const section=make("section",null,"calc-panel"),dl=make("dl");section.append(make("h3",title),dl);
  for(const [key,value] of [...Object.entries(snapshot.appearance),["currency",snapshot.currency],["favorites",String(snapshot.favorites.length)]]){
   const row=make("div",null,"rp-setting-row");row.append(make("dt",copy[key]),make("dd",copy.values[value]||({en:"English",uk:"Українська",ru:"Русский"})[value]||String(value)));dl.append(row)
  }
  return section
 }
 function draw(){
  if(disposed)return;host.replaceChildren();host.setAttribute("aria-busy",String(busy));
  host.append(make("h2",copy.title),make("p",copy.intro,"muted"));
  const status=make("p",busy?copy.busy:notice||copy[({"empty-cloud":"empty","invalid-cloud":"invalid","invalid-local":"invalid"})[current.state]||current.state]||copy.error);status.setAttribute("role","status");host.append(status);
  if(current.device){const grid=make("div",null,"rp-pref-sync-grid");grid.append(summary(current.device,copy.device));if(current.cloud||current.state==="identical")grid.append(summary(current.cloud||current.device,copy.cloud));host.append(grid)}
  const actions=make("div",null,"preferences-actions");host.append(actions);
  const controls=[];
  const add=(label,fn)=>{const b=button(label,fn);b.disabled=busy||!!choice;actions.append(b);controls.push(b);return b};
  if(!restored)add(copy.check,()=>run("check"));
  if(["empty-cloud","conflict","identical"].includes(current.state)&&!restored){
   if(current.state!=="identical")add(copy.upload,()=>ask("upload"));
   if(current.state==="conflict")add(copy.download,()=>ask("download"));
   if(current.state!=="empty-cloud")add(copy.remove,()=>ask("remove"));
  }
  if(restored)add(copy.reload,reload);
  if(choice){
   const box=make("div",null,"calc-panel"),prompt=make("p",copy[({upload:"askUpload",download:"askDownload",remove:"askRemove"})[choice]]);
   box.append(prompt,button(copy.confirm,()=>{const action=choice;choice=null;void run(action)}),button(copy.cancel,()=>{choice=null;draw();host.querySelector("button")?.focus()}));host.append(box);box.querySelector("button")?.focus()
  }
 }
 function ask(action){if(busy||disposed)return;choice=action;draw()}
 async function run(action){
  if(busy||disposed)return;busy=true;notice="";draw();
  try{
   const next=await controller[action]();if(disposed)return;current=next;
   if(action==="download"){restored=true;if(autoReload){reload();return}}
   notice=copy[({upload:"saved",download:"restored",remove:"deleted"})[action]]||"";
  }catch(e){if(disposed)return;current={state:"unchecked"};notice=["device-changed","session-changed","conflict"].includes(e.message)?copy.changed:copy.error}
  finally{busy=false;if(!disposed){draw();host.querySelector("button")?.focus()}}
 }
 draw();
 return ()=>{disposed=true;controller.dispose();host.replaceChildren()}
}
