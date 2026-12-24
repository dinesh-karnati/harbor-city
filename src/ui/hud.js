// Original Harbor City presentation, built around the live 3D scene.
import './hud.css';
import { characterLink, currentCharacter, CAST } from '../player/characters.js';
import { parseMode } from '../core/renderMode.js';

const CONTROLS = [
  ['W A S D', 'Move / drive'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint / boost'],
  ['Space', 'Jump / ascend / brake'],
  ['G', 'Toggle flight'],
  ['V / Ctrl', 'Descend / land'],
  ['C + W/S', 'Hold C to climb wall'],
  ['Hold X', 'Energy tether / swing'],
  ['T', 'Reset skyline circuit'],
  ['B', 'Summon / recall robots'],
  ['H', 'Drone training encounter'],
  ['Z', 'Energy dash'],
  ['E', 'Cars / lifts'],
  ['Q', 'Switch weapon'],
  ['Click / F', 'Fire / air pulse'],
  ['R', 'Reload'],
  ['M', 'Mute sound'],
  ['Esc', 'Pause'],
];

export function createHud({ onPlay, onQuality = () => {}, initialQuality = 'auto' }) {
  const flightControls=new URLSearchParams(location.search).get('controls')==='flight';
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
  content.append(el('p','menu-description','Fly between rooftops, climb towers, swing across streets and explore the night market.'));
  const play=el('button','play-button','Play');
  play.type='button';
  const arrow=el('span','play-arrow','→');
  arrow.setAttribute('aria-hidden','true');
  play.append(arrow);
  content.append(play);
  const cast = el('a', 'cast-menu-link', 'Character: ' + CAST[currentCharacter()].name + ' · inspect / change');
  cast.href = characterLink(currentCharacter(), true);
  content.append(cast);
  const district=new URL(location.href),marketStart=district.searchParams.get('district')==='market';
  const marketLink=el('a','cast-menu-link market-menu-link',marketStart?'Start Downtown →':'Start at Night Market →');
  if(marketStart)district.searchParams.delete('district');else district.searchParams.set('district','market');
  marketLink.href=district.href;content.append(marketLink);
  const preset=new URL(location.href);if(flightControls)preset.searchParams.delete('controls');else preset.searchParams.set('controls','flight');
  const controlsLink=el('a','cast-menu-link market-menu-link',flightControls?'Classic controls →':'AEGIS-style flight controls →');controlsLink.href=preset.href;content.append(controlsLink);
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
  for(let [key,action] of CONTROLS){if(flightControls){if(key==='Space')action='Take off / ascend / brake';if(key==='G')key='F / G';if(key==='V / Ctrl')key='C / V / Ctrl';if(key==='Click / F')key='Click';}list.append(el('dt','',key),el('dd','',action));}
  controls.append(list);
  const footer=el('div','menu-footer');
  footer.append(controls,el('div','menu-version','OPEN WORLD / BROWSER EDITION'));
  const credits=el('small','menu-version');
  for(const [label,url] of [['AEGIS by Mnilax','https://github.com/Mnilax/aegis'],['creator','https://x.com/mnilax']]){const a=el('a','',label);a.href=url;a.target='_blank';a.rel='noopener';credits.append(a,document.createTextNode(' · '));}credits.append('modified armor kit');controls.append(credits);
  menu.append(brand,content,footer);

  const prompt=el('div','prompt');prompt.hidden=true;
  const badge=el('div','hud-brand');badge.append(el('span','hud-mark','HC'),el('span','','HARBOR CITY'));
  const status=el('div','status');status.append(el('span','status-label','MOVEMENT'),el('strong','status-value','On foot'));
  const power=el('aside','power-hud');
  const powerMode=el('strong','power-mode','ON FOOT');
  const powerHelp=el('div','power-help','G · FLIGHT  /  C · CLIMB  /  X · TETHER');
  const powerTrack=el('div','power-track','SKYLINE CIRCUIT');
  const marketInfo=el('div','market-info','NIGHT MARKET');
  const squadInfo=el('div','squad-info','B · SUMMON SENTINELS');
  power.append(powerMode,powerHelp,powerTrack,marketInfo,squadInfo);
  const telemetry=el('div','fps');const qualityText=el('span','fps-quality','AUTO'),fps=el('span','fps-reading','— FPS');
  telemetry.append(qualityText,fps);
  document.body.append(prompt,badge,status,telemetry,power,menu);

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
    update({driving,speed,canEnter,lift,mode='ground',altitude=0,flightSpeed=0,boosting=false,wall=false,marketDistance=0,trial,gate=0,total=4,trialTime=0,trialFinished=false,squad=false,squadCharge=100}){
      const now=performance.now();
      const text=now<noticeUntil?notice:lift?lift:driving?'E · Exit vehicle':canEnter?'E · Enter vehicle':wall?'Hold C + W · Climb':'';
      if(prompt.textContent!==text)prompt.textContent=text;
      prompt.hidden=!text;
      const label=status.querySelector('.status-label'),value=status.querySelector('.status-value');
      label.textContent=driving?'VEHICLE SPEED':mode==='ground'?'MOVEMENT':'ALTITUDE';
      const next=driving?`${Math.round(Math.abs(speed)*3.6)} km/h`:mode==='ground'?'On foot':`${Math.round(altitude)} m`;
      if(value.textContent!==next)value.textContent=next;
      status.classList.toggle('is-driving',driving);
      const assign=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
      const modes={ground:'ON FOOT',flight:boosting?'BOOST / FLIGHT':'FLIGHT',climb:'WALL CLIMB',swing:'ENERGY TETHER',glide:'FREE FALL'};
      assign(powerMode,driving?'VEHICLE':modes[mode]??'ON FOOT');
      assign(powerHelp,driving?'E · EXIT TO USE POWERS':mode==='flight'?(flightControls?'WASD · STEER | SPACE ↑ | C/V ↓ | SHIFT BOOST | Z DASH':'WASD · STEER | SPACE ↑ | V ↓ | SHIFT BOOST | Z DASH'):mode==='climb'?'W/S · CLIMB | SPACE · LEAP':mode==='swing'?'HOLD X · SWING | SPACE · REEL | V · EXTEND':flightControls?'SPACE / F · FLY | HOLD C · CLIMB | HOLD X · TETHER':'G · FLY | HOLD C · CLIMB | HOLD X · TETHER');
      assign(powerTrack,trialFinished?`CIRCUIT COMPLETE · ${trialTime.toFixed(1)} s | T RESET`:`SKYLINE ${gate}/${total} · ${trial??'TAKEOFF'}`);
      assign(marketInfo,`NIGHT MARKET ▪ ${Math.round(marketDistance)} m · GREEN MINIMAP MARKER`);
      assign(squadInfo,squad?`SENTINELS × 3 · ${Math.round(squadCharge)}% SHIELD | B RECALL`:'B · SUMMON SENTINELS | H TRAINING');
    },
  };
}
