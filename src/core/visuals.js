// Lightweight one-pass cinematic finish. The scene is rendered once, highlights
// are sampled locally instead of producing a full multi-resolution bloom chain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createFpsSampler, createQualityPolicy } from './qualityPolicy.js';
import { createFrameMetrics } from './frameMetrics.js';
import { visualAssetsReady } from './textures.js';
import { QUALITY_TIERS, parseMode, modeTier, pausedFrameNeeded } from './renderMode.js';

const afterglowPass = {
  uniforms:{ tDiffuse:{value:null}, texel:{value:new THREE.Vector2(1,1)}, glow:{value:0.18} },
  vertexShader:`varying vec2 vUv;
    void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 texel;uniform float glow;varying vec2 vUv;
    vec3 hot(vec2 uv){vec3 c=texture2D(tDiffuse,uv).rgb;return max(c-vec3(1.05),vec3(0.0));}
    void main(){
      vec3 col=texture2D(tDiffuse,vUv).rgb;
      vec2 s=texel*3.0;
      vec3 halo=(hot(vUv+vec2(s.x,0.0))+hot(vUv-vec2(s.x,0.0))+
        hot(vUv+vec2(0.0,s.y))+hot(vUv-vec2(0.0,s.y)))*0.25;
      col+=halo*glow;
      // Cool shadow tint and restrained warm highlights; no crushed blacks.
      float l=dot(col,vec3(0.2126,0.7152,0.0722));
      col=mix(col*vec3(0.94,0.98,1.09),col,smoothstep(0.08,0.65,l));
      float edge=dot(vUv-0.5,vUv-0.5);
      col*=1.0-smoothstep(0.12,0.50,edge)*0.10;
      gl_FragColor=vec4(col,1.0);
    }`
};

export function createVisuals(renderer,scene,camera) {
  const tiers=QUALITY_TIERS;
  let mode=parseMode(new URLSearchParams(location.search).get('quality'));
  let tier=modeTier(mode), policy=createQualityPolicy({tiers:tiers.length,initial:tier,fastReadings:5});
  const sampler=createFpsSampler({sampleMs:2000});
  const timing=createFrameMetrics();
  let lastReport=-Infinity;
  let composer=null,finish=null,shadowFrame=0,dirty=true,wasPlaying=false,lastReady=false,lastFrame=-Infinity;
  document.addEventListener('visibilitychange',()=>{sampler.reset();timing.reset();policy.resetStreak();dirty=true;});
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.02;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.info.autoReset=false;
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  const dataset=renderer.domElement.dataset;
  dataset.gpuRenderer=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  const buildComposer=()=>{
    composer=new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene,camera));
    finish=new ShaderPass(afterglowPass);
    composer.addPass(finish);
    composer.addPass(new OutputPass());
  };
  const staticBudgetUpdates=[];
  scene.traverse(o=>{if(o.userData.updateRenderBudget)staticBudgetUpdates.push(o.userData.updateRenderBudget);});
  function resize(){
    const ratio=Math.min(devicePixelRatio,1.0)*tiers[tier].scale;
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth,innerHeight);
    if(composer){
      composer.setPixelRatio(ratio);composer.setSize(innerWidth,innerHeight);
      finish.uniforms.texel.value.set(1/Math.max(1,innerWidth*ratio),1/Math.max(1,innerHeight*ratio));
    }
    dirty=true;
  }
  function apply(){
    const q=tiers[tier];
    if(q.post&&!composer)buildComposer();
    if(finish)finish.uniforms.glow.value=q.glow;
    renderer.shadowMap.enabled=q.shadows;
    renderer.shadowMap.needsUpdate=q.shadows;
    dataset.quality=q.name;
    dataset.qualityMode=mode;
    resize();
  }
  function setMode(next){
    mode=parseMode(next);tier=modeTier(mode);
    policy=createQualityPolicy({tiers:tiers.length,initial:tier,fastReadings:5});sampler.reset();timing.reset();
    delete dataset.measuredFps;delete dataset.p95FrameMs;delete dataset.onePercentLow;delete dataset.frameSamples;
    apply();return mode;
  }
  apply();
  return {
    resize,setMode,get mode(){return mode;},get quality(){return tiers[tier].name;},
    render(now,playing=true){
      if(document.hidden){sampler.reset();timing.reset();policy.resetStreak();dirty=true;return null;}
      const ready=visualAssetsReady();
      if(!playing&&!pausedFrameNeeded({dirty,wasPlaying,ready,lastReady,now,lastFrame})){
        sampler.reset();timing.reset();return null;
      }
      const q=tiers[tier];
      for(const update of staticBudgetUpdates)update(camera.position,q.name);
      renderer.info.reset();
      renderer.shadowMap.needsUpdate=q.shadows&&(dirty||!wasPlaying||shadowFrame++%q.shadowInterval===0);
      if(q.post)composer.render();else renderer.render(scene,camera);
      dirty=false;wasPlaying=playing;lastReady=ready;lastFrame=now;
      dataset.drawCalls=String(renderer.info.render.calls);
      dataset.triangles=String(renderer.info.render.triangles);
      const eligible=playing&&ready;
      if(!eligible){policy.resetStreak();delete dataset.measuredFps;}
      const fps=sampler.frame(now,eligible);
      const metrics=timing.frame(now,eligible);
      if(!eligible){delete dataset.p95FrameMs;delete dataset.onePercentLow;delete dataset.frameSamples;}
      if(metrics&&now-lastReport>1000){lastReport=now;dataset.p95FrameMs=metrics.p95.toFixed(1);dataset.onePercentLow=metrics.onePercentLow.toFixed(1);dataset.frameSamples=String(metrics.samples);}
      if(fps!==null){
        dataset.measuredFps=fps.toFixed(1);
        if(mode==='auto'&&policy.record(fps)){tier=policy.tier;apply();sampler.reset();timing.reset();}
      }
      return eligible?fps:null;
    }
  };
}
