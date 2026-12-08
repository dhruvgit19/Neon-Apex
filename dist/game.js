'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const get=(key,d)=>{try{return JSON.parse(localStorage.getItem('neon-apex-'+key))??d}catch{return d}},save=(key,v)=>{try{localStorage.setItem('neon-apex-'+key,JSON.stringify(v))}catch{}};
let page='hub',phase='menu',muted=get('mute',false),modalKind='',lastFrame=0;
const modal=$('#modal');
function close(){if(modal.open)modal.close();modalKind=''}
function panel(kind,html,buttons){close();modalKind=kind;$('#dialogBody').innerHTML=html;const g=document.createElement('div');g.className='actions';buttons.forEach(([text,action],i)=>{let b=document.createElement('button');b.className=i?'secondary':'start';b.textContent=text;b.onclick=action;g.append(b)});$('#dialogBody').append(g);modal.showModal()}
let musicLevel=get('music-volume',.63),effectLevel=get('effects-volume',.80);
function audioMix(){NeonAudio.mix({music:musicLevel,effects:effectLevel,muted})}
function audioStart(){audioMix();NeonAudio.unlock()}
function setAudio(){let b=$('#audio');b.innerHTML=icon(muted?'mute':'sound');b.setAttribute('aria-label','Sound mixer');b.title='Sound mixer'}
function soundPanel(back=close){
 audioStart();let selected='';const done=()=>{NeonAudio.scene(page==='city'?'pause':'menu');back()};const slider=(id,name,value)=>'<label class="mixrow"><span>'+name+' <output id="'+id+'Value">'+Math.round(value*100)+'%</output></span><input id="'+id+'" type="range" min="0" max="100" value="'+Math.round(value*100)+'"></label>';
 panel('audio','<div class="eyebrow"><b></b>AUDIO</div><h2>Sound <span>mixer</span></h2>'+slider('musicVol','Music',musicLevel)+slider('effectVol','Sound effects',effectLevel)+'<div class="previews"><button data-preview="city">City soundtrack</button></div><button class="secondary mixmute" id="mixMute"></button>',[['Done',done]]);
 const muteBtn=$('#mixMute'),refresh=()=>{muteBtn.textContent=muted?'Unmute all':'Mute all';muteBtn.setAttribute('aria-pressed',String(muted));setAudio()};refresh();
 muteBtn.onclick=()=>{muted=!muted;save('mute',muted);audioStart();refresh();NeonAudio.effect('click')};
 for(let [id,k] of [['musicVol','music'],['effectVol','effects']]){const input=$('#'+id);input.oninput=()=>{let value=Number(input.value)/100;if(k==='music')musicLevel=value;else effectLevel=value;save(k+'-volume',value);$('#'+id+'Value').textContent=input.value+'%';audioMix()};if(k==='effects')input.onchange=()=>NeonAudio.effect('pad',.55)}
 $$('[data-preview]').forEach(button=>button.onclick=()=>{const id=button.dataset.preview;selected=selected===id?'':id;audioStart();NeonAudio.scene(selected||'pause');$$('[data-preview]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.preview===selected);b.textContent=(b.dataset.preview===selected?'Stop · ':'')+'City soundtrack'})});window.audioBack=done
}
$('#audio').onclick=()=>soundPanel();setAudio();audioMix();

const startingDistricts=[
 {name:Estate.home.name,description:"Private mansion · garage & helipads",place:"estate"},
 {name:'Riverglass Marina',description:'Yachts & river promenade',place:'marina'},
 {name:'Lantern Ward',description:'Night market & street life',place:'market'},
 {name:'Kuro Bay Airport',description:'Departures, runway & flight',place:'airport'},
 {name:'Fort Meridian',description:'Naval air station & motor pool',place:'meridian'},
 {name:'Halo Grand Prix',description:'Paddock & race entry',place:'circuit'},{name:'Glasswater',description:'Botanical domes & west quarter',place:'glasswater'}];
let startingPlace=null;
function title(){
 page='hub';phase='menu';NeonAudio.scene('menu');$('#cityHud').hidden=true;$('#hub').hidden=false;$('#app').className='';document.title='Neon Apex — Kuro Bay';
 const saved=get('city-progress',null);const buttons=$('#districtCards');buttons.replaceChildren();
 for(const item of startingDistricts){const b=document.createElement('button');const selected=startingPlace===item.place||(!startingPlace&&!saved&&item.place==='market');b.className='district-card'+(selected?' selected':'');b.setAttribute('aria-pressed',String(selected));b.innerHTML=icon(item.place==='market'?'cityIcon':item.place==='quay'?'pin':'mapIcon')+'<span><strong>'+item.name+'</strong><small>'+item.description+'</small></span>';b.onclick=()=>{startingPlace=item.place;title()};buttons.append(b)}
 $('#explore span').textContent=startingPlace?'Enter '+startingDistricts.find(d=>d.place===startingPlace).name:saved?'Continue exploring':'Enter the city';
}
function launch(){const requested=startingPlace;startingPlace=null;City.enter(requested)}
function guide(){panel('field','<div class="eyebrow"><b></b>KURO BAY</div><h2>Field <span>guide</span></h2><p>Visit the western quarter for the design school, botanical domes and hospital. Fort Meridian is restricted: crossing the perimeter triggers five stars. Press J to use a fighter or helicopter’s mounted emitter. Press V in flight for a downward view of the city. Walk through departures to the apron and press E beside an aircraft. W/S changes throttle, A/D turns, Space climbs and Shift descends. Press B at scenic landmarks to collect postcards. Walk up to locals to talk. Take a vehicle to explore the outer districts. Theft and weapon use raise your wanted level. Break contact until the search ends to clear your stars.</p><div class="row"><span>Move / sprint / jump</span><kbd>WASD / Shift / Space</kbd></div><div class="row"><span>Take a ride / talk</span><kbd>E / T</kbd></div><div class="row"><span>Equip / fire</span><kbd>1–3 / J or click</kbd></div><div class="row"><span>Map / pause</span><kbd>M / Esc</kbd></div>',[['Back',close]])}
$('#navPlay').onclick=launch;$('#navGuide').onclick=guide;$('.brand').onclick=e=>{e.preventDefault();title()};
modal.addEventListener('cancel',e=>{e.preventDefault();if(modalKind==='audio'){(window.audioBack||close)();return}if(page==='city')City.cancel();else close()});
function loop(t){const dt=Math.max(0,Math.min(.12,(t-lastFrame)/1000));lastFrame=t;if(page==='city')City.frame(dt,t);requestAnimationFrame(loop)}
title();requestAnimationFrame(loop);
