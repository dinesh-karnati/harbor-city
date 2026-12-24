// Original Harbor City presentation, built around the live 3D scene.
import './hud.css';
import { characterLink, currentCharacter, CAST } from '../player/characters.js';
import { parseMode } from '../core/renderMode.js';

const CONTROLS = [
  ['W A S D', 'Move / drive'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump / brake'],
  ['E', 'Cars / lifts'],
  ['Q', 'Switch weapon'],
  ['Click / F', 'Fire'],
  ['R', 'Reload'],
  ['M', 'Mute sound'],
  ['Esc', 'Pause'],
];

export function createHud({ onPlay, onQuality = () => {}, initialQuality = 'auto' }) {
  const el = (tag, className, text = '') => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  };
  const menu = el('section','menu');
  menu.setAttribute('aria-label','Game menu');
  const brand = el('div','menu-brand');
  const mark=el('span','brand-mark','HC');
  brand.append(mark,el('span','brand-name','Harbor City'));
  const content=el('div','menu-content');
  content.append(el('p','menu-kicker','AFTERGLOW DISTRICT'),el('h1','title','HARBOR'));
  const title=el('span','title-accent','CITY');
  content.querySelector('h1').append(title);
  content.append(el('p','menu-description','Explore the city. Drive the streets. Take on deliveries.'));
  const play=el('button','play-button','Play');
  play.type='button';
  const arrow=el('span','play-arrow','→');
  arrow.setAttribute('aria-hidden','true');
  play.append(arrow);
  content.append(play);
  const cast = el('a', 'cast-menu-link', 'Character: ' + CAST[currentCharacter()].name + ' · inspect / change');
  cast.href = characterLink(currentCharacter(), true);
  content.append(cast);
  const quality=el('div','quality-controls');
  quality.append(el('div','control-label','Graphics quality'));
  const qualityButtons=el('div','quality-options');
  qualityButtons.setAttribute('role','group');
  qualityButtons.setAttribute('aria-label','Graphics quality');
  const options=['auto','cinematic','performance'];
  let selected=parseMode(initialQuality);
  const qualityHint=el('p','quality-hint');
  const explanations={
    auto:'Automatically balances detail and frame rate.',
    cinematic:'Highest visual fidelity, with shadows and cinematic lighting.',
    performance:'Reduced rendering cost for smoother play.',
  };
  const select=(mode,notify)=>{
    selected=parseMode(mode);
    for(const button of qualityButtons.children)button.setAttribute('aria-pressed',String(button.dataset.mode===selected));
    qualityHint.textContent=explanations[selected];
    if(notify)onQuality(selected);
  };
  for(const mode of options){
    const button=el('button','quality-button',mode[0].toUpperCase()+mode.slice(1));
    button.type='button'; button.dataset.mode=mode;
    button.addEventListener('click',()=>select(mode,true));
    qualityButtons.append(button);
  }
  select(selected,false);
  quality.append(qualityButtons,qualityHint);
  content.append(quality);
  const controls=el('div','controls-card');
  controls.append(el('h2','control-label','Controls'));
  const list=el('dl','controls-list');
  for(const [key,action] of CONTROLS)list.append(el('dt','',key),el('dd','',action));
  controls.append(list);
  const footer=el('div','menu-footer');
  footer.append(controls,el('div','menu-version','OPEN WORLD / BROWSER EDITION'));
  menu.append(brand,content,footer);

  const prompt=el('div','prompt');prompt.hidden=true;
  const badge=el('div','hud-brand');badge.append(el('span','hud-mark','HC'),el('span','','HARBOR CITY'));
  const status=el('div','status');status.append(el('span','status-label','MOVEMENT'),el('strong','status-value','On foot'));
  const telemetry=el('div','fps');const qualityText=el('span','fps-quality','AUTO'),fps=el('span','fps-reading','— FPS');
  telemetry.append(qualityText,fps);
  document.body.append(prompt,badge,status,telemetry,menu);

  let open=true,started=false,notice='',noticeUntil=0;
  document.body.classList.add('game-paused');
  const show=value=>{
    open=value;menu.hidden=!value;
    document.body.classList.toggle('game-paused',value);
    if(value && started){play.firstChild.textContent='Resume';}
  };
  play.addEventListener('click',()=>{
    play.blur();started=true;show(false);onPlay();
  });
  addEventListener('keydown',e=>{if(e.code==='Escape')show(true);});
  document.addEventListener('pointerlockchange',()=>{if(started&&!document.pointerLockElement)show(true);});
  return {
    get paused(){return open;},
    flash(text){notice=text;noticeUntil=performance.now()+1500;},
    setFps(measured,qualityName){
      if(qualityName)qualityText.textContent=qualityName.toUpperCase();
      if(measured!==null)fps.textContent=`${Math.round(measured)} FPS`;
      if(open&&measured===null)fps.textContent='— FPS';
    },
    update({driving,speed,canEnter,lift}){
      const now=performance.now();
      const text=now<noticeUntil?notice:lift?lift:driving?'E · Exit vehicle':canEnter?'E · Enter vehicle':'';
      if(prompt.textContent!==text)prompt.textContent=text;
      prompt.hidden=!text;
      const label=status.querySelector('.status-label'),value=status.querySelector('.status-value');
      label.textContent=driving?'VEHICLE SPEED':'MOVEMENT';
      const next=driving?`${Math.round(Math.abs(speed)*3.6)} km/h`:'On foot';
      if(value.textContent!==next)value.textContent=next;
      status.classList.toggle('is-driving',driving);
    },
  };
}
