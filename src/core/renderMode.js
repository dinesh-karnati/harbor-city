// The profiles trade resolution and effects, never gameplay or collision.
export const QUALITY_MODES = ['auto','cinematic','performance'];
export const QUALITY_TIERS = Object.freeze([
  { name:'cinematic', scale:0.90, shadows:true, post:true, glow:0.18, shadowInterval:6 },
  { name:'balanced', scale:0.76, shadows:true, post:true, glow:0.10, shadowInterval:8 },
  { name:'fast', scale:0.64, shadows:true, post:false, glow:0, shadowInterval:12 },
  { name:'performance', scale:0.50, shadows:false, post:false, glow:0, shadowInterval:1 },
  { name:'minimum', scale:0.34, shadows:false, post:false, glow:0, shadowInterval:1 },
]);
export function parseMode(value) {
  return QUALITY_MODES.includes(value) ? value : 'auto';
}
export function modeTier(mode) {
  return mode==='cinematic'?0:mode==='performance'?3:1;
}
// Do not feed the GPU identical paused frames continuously. Redraw while
// loading at a limited cadence and one last time when all assets are ready.
export function pausedFrameNeeded({dirty,wasPlaying,ready,lastReady,now,lastFrame}) {
  return dirty || wasPlaying || (ready && !lastReady) || (!ready && now-lastFrame>=650);
}
