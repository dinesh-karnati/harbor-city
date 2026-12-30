// Builds the world and advances one frame at a time.
import * as THREE from 'three';
import { createLayout, addStaticColliders, groundHeight, makeRandom } from './world/layout.js';
import { buildCity } from './world/city.js';
import { createSky } from './world/sky.js';
import { createTrafficLights } from './world/trafficLights.js';
import { CollisionWorld } from './core/collision.js';
import { createWalker, stepWalker } from './player/movement.js';
import { createTraversalSpace } from './player/traversalSpace.js';
import { resetTraversal, stepTraversal, powered } from './player/traversal.js';
import { createPowerEffects } from './player/powerEffects.js';
import { createCompanions } from './player/companions.js';
import { createCompanionView } from './player/companionView.js';
import { createMarketLayout } from './world/marketLayout.js';
import { buildMarket } from './world/market.js';
import { createSkyCourse, createSkyTrial } from './world/skyTrial.js';
import { createSkyTrialView } from './ui/skyTrialView.js';
import { createPlayerModel } from './player/player.js';
import { createArchitecture } from './world/architecture.js';
import { cameraMotion } from './player/cameraMotion.js';
import { createFollowCamera } from './player/followCamera.js';
import { createGarage } from './cars/garage.js';
import { createCarModel } from './cars/carModel.js';
import { createTrafficLooks } from './cars/trafficLooks.js';
import { stepCar, carCircles } from './cars/carPhysics.js';
import { createDriver, stepDriver, exits } from './cars/traffic.js';
import { createPedestrians } from './npc/pedestrians.js';
import { BLOCKS, PITCH, ROAD, CURB_HEIGHT } from './config.js';
import { buildArcadeDistrict } from './world/arcadeDistrict.js';
import { createNewYork, createDeckWorld, EMPIRE, DECK_Y, LIFT, DECK_LIFT } from './world/nyc.js';
import { createArsenal, createVitals, createDrones, firstHit } from './player/combat.js';
import { createCombatView } from './ui/combatView.js';
import { createDelivery, deliveryPoints } from './world/delivery.js';
import { createMissionView } from './ui/missionView.js';
import { createSound } from './core/sound.js';
import { TRAFFIC_BUDGET,PEDESTRIAN_BUDGET,TREE_BUDGET,FAST_TRAFFIC_BUDGET,FAST_PEDESTRIAN_BUDGET,FAST_TREE_BUDGET,isLowRenderQuality } from './core/renderBudget.js';

const TRAFFIC = 18;

export function createGame(scene, camera, input, hud) {
  const layout = createLayout();
  const collision = new CollisionWorld();
  addStaticColliders(collision, layout);
  const marketLayout = createMarketLayout(layout.blocks);
  const traversalSpace = createTraversalSpace(collision, layout, marketLayout);
  for(const b of [marketLayout.steps[0],...marketLayout.solids]) collision.addBox(b.minX,b.minZ,b.maxX,b.maxZ,b.height);
  const treeDetail = buildCity(scene, layout);
  const architecture = createArchitecture(scene,layout.buildings);
  const sky = createSky(scene);
  const lights = createTrafficLights(scene, collision);
  const crowd = createPedestrians(scene, layout.blocks, collision);

  const flightControls=new URLSearchParams(location.search).get('controls')==='flight';
  const flightToggle=()=>input.wasPressed('KeyG')||(flightControls&&(input.wasPressed('KeyF')||(walker.mode==='ground'&&walker.grounded&&input.wasPressed('Space'))));
  const firePressed=()=>input.wasPressed('MousePrimary')||(!flightControls&&input.wasPressed('KeyF'));
  const startsAtMarket=new URLSearchParams(location.search).get('district')==='market';
  const spawn=startsAtMarket?{x:marketLayout.center.x,z:marketLayout.center.z-20.4}:layout.spawn;
  const spawnYaw=startsAtMarket?0:Math.PI;
  const walker = resetTraversal(createWalker(spawn.x, spawn.z));
  walker.y = groundHeight(walker.x,walker.z);
  walker.yaw = spawnYaw;
  const model = createPlayerModel(scene);
  const follow = createFollowCamera(camera, traversalSpace, spawnYaw);
  // The camera keeps one collision world; indoors and the deck swap it.
  const deck = createDeckWorld();
  const deckFollow = createFollowCamera(camera, deck, Math.PI);
  const newYork = createNewYork(scene);
  buildArcadeDistrict(scene, layout.buildings);
  const market = buildMarket(scene, marketLayout);
  const powers = createPowerEffects(scene);
  const squad = createCompanions();
  const squadView = createCompanionView(scene);
  let pulseCooldown=0;
  const skyTrial = createSkyTrial(createSkyCourse(layout, marketLayout.center));
  const skyView = createSkyTrialView(scene);
  let onDeck = false;
  let qualityName=new URLSearchParams(location.search).get('quality')==='performance'?'performance':'balanced';
  let lowQuality=isLowRenderQuality(qualityName);

  const garage = createGarage();
  const addCar = (car) => {
    car.model = createCarModel(scene, garage.cars.length);
    car.model.place(car);
    return garage.add(car);
  };
  layout.parked.forEach((p) => addCar({ ...p, speed: 0 }));

  // NPC cars start on distinct road segments.
  const random = makeRandom(31);
  const used = new Set();
  while (used.size < TRAFFIC) {
    const node = [Math.floor(random() * (BLOCKS + 1)), Math.floor(random() * (BLOCKS + 1))];
    const dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(random() * 4)];
    const end = [node[0] + dir[0], node[1] + dir[1]];
    const key = `${node}|${dir}`;
    if (used.has(key) || end.some((v) => v < 0 || v > BLOCKS) || !exits(node, dir).length) continue;
    used.add(key);
    const driver = createDriver(node, dir, random() * (PITCH - ROAD - 8));
    const car = addCar(driver);
    car.npc = true;
  }

  const trafficLooks = createTrafficLooks(scene, garage.cars);
  let driving = null;
  const delivery = createDelivery(deliveryPoints(layout.blocks));
  const mission = createMissionView(scene);
  const sound = createSound();
  const MESSAGES = { picked: 'Parcel collected', delivered: 'Delivered!', failed: 'Too late, try another' };

  function updateMission(dt) {
    const player = driving ?? walker;
    const job = delivery.update(dt, player);
    if (job.event) {
      hud.flash(MESSAGES[job.event]);
      sound.chime(job.event);
    }
    mission.update(job, player, player.yaw, marketLayout.center, skyTrial.target);
  }

  function toggleCar() {
    if (driving) {
      const spot = garage.exitSpot(driving, collision);
      if (!spot) return hud.flash('No room to get out here');
      Object.assign(walker, resetTraversal(createWalker(spot.x, spot.z)), { yaw: driving.yaw });
      walker.y = groundHeight(spot.x, spot.z);
      driving.speed = 0;
      driving = null;
      model.root.visible = true;
    } else {
      if(walker.y > 1.4 || !walker.grounded || powered(walker)) return;
      driving = garage.nearest(walker.x, walker.z);
      if (!driving) return;
      driving.npc = false; // taken from traffic
      model.root.visible = false;
    }
  }

  const arsenal = createArsenal();
  const vitals = createVitals();
  const drones = createDrones();
  const combatView = createCombatView(scene);
  const cam = () => (onDeck ? deckFollow : follow);
  const near = (spot, r) => Math.hypot(walker.x - spot.x, walker.z - spot.z) < r;

  function takeLift() {
    const from = onDeck ? deckFollow : follow;
    onDeck = !onDeck;
    const spot = onDeck ? DECK_LIFT : LIFT;
    Object.assign(walker, resetTraversal(createWalker(spot.x, spot.z + (onDeck ? 0.6 : 1.5))), { yaw: 0 });
    walker.y = onDeck ? DECK_Y : CURB_HEIGHT;
    const to = cam();
    to.state.yaw = onDeck ? 0 : from.state.yaw;
    to.state.pitch = 0.2;
    scene.fog.density = onDeck ? 0.0016 : 0.0052;
    drones.clear();
    hud.flash(onDeck ? 'Observation deck' : 'Lobby');
  }

  function knockOut() {
    onDeck = false;
    scene.fog.density = 0.0052;
    if (driving) { driving.speed = 0; driving = null; }
    Object.assign(walker, resetTraversal(createWalker(spawn.x, spawn.z)), { yaw: spawnYaw });
    walker.y=groundHeight(walker.x,walker.z);
    model.root.visible = true;
    drones.clear();squad.clear();
    hud.flash('You were knocked out');
  }

  /** Fires along the crosshair and applies whatever it meets. */
  function shoot(weapon, muzzle) {
    const dir = camera.getWorldDirection(new THREE.Vector3());
    const origin = camera.position.clone().addScaledVector(dir, cam().state.distance);
    let limit = (onDeck ? deck : collision).raycast(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, weapon.range, 0);
    if (dir.y < 0 && !onDeck) limit = Math.min(limit, origin.y / -dir.y);
    const targets = [];
    if (!onDeck) {
      for (const p of crowd.people) if (!(p.down > 0)) targets.push({ x: p.x, z: p.z, y: CURB_HEIGHT, height: 1.9, r: 0.5, person: p });
    }
    for (const d of drones.list) if (d.x !== null) targets.push({ x: d.x, z: d.z, y: d.y - 0.45, height: 0.9, r: 0.9, drone: d });
    const hit = firstHit(origin, dir, targets, limit);
    const end = origin.clone().addScaledVector(dir, hit ? hit.distance : limit);
    combatView.tracer(muzzle, end, arsenal.state.weapon === 'rifle' ? 0x7df9ff : 0xff5ad1);
    combatView.impact(end);
    if(hit)combatView.markHit();
    sound.shot(arsenal.state.weapon);
    for (const p of crowd.people) if (Math.hypot(p.x - walker.x, p.z - walker.z) < 30) p.flee = 8;
    if (!hit) return;
    if (hit.target.drone) {
      hit.target.drone.health -= weapon.damage;
      if (hit.target.drone.health <= 0) hud.flash('Drone destroyed');
      return;
    }
    const p = hit.target.person;
    p.health -= weapon.damage;
    if (p.health <= 0) { p.down = 12; p.r = 0; }
    if (!drones.list.length) hud.flash('Security drones alerted');
    drones.raiseAlarm();
  }

  function updateCombat(dt) {
    arsenal.update(dt);
    vitals.update(dt);
    pulseCooldown=Math.max(0,pulseCooldown-dt);
    const hero=driving??walker;
    if(input.wasPressed('KeyH')){for(let i=0;i<3;i++)drones.raiseAlarm();hud.flash('Drone training encounter');}
    if(input.wasPressed('KeyB'))hud.flash(squad.toggle(hero)?'Sentinel support deployed':'Sentinels recalled');
    const defence=squad.update(dt,hero,hero.yaw,(...args)=>traversalSpace.raycast(...args),drones.list);
    if(defence){
      defence.target.health-=18;
      combatView.tracer(new THREE.Vector3(defence.from.x,defence.from.y,defence.from.z),new THREE.Vector3(defence.to.x,defence.to.y,defence.to.z),0x78eaff);
      combatView.impact(new THREE.Vector3(defence.to.x,defence.to.y,defence.to.z));
    }
    if(!driving&&powered(walker)&&firePressed()&&pulseCooldown===0){
      pulseCooldown=.45;
      camera.updateMatrixWorld();
      const direction=camera.getWorldDirection(new THREE.Vector3());
      const start=new THREE.Vector3(walker.x,walker.y+1.35,walker.z);
      const hand=model.root.getObjectByName('hand_R');if(hand)hand.getWorldPosition(start);
      const limit=traversalSpace.raycast(start.x,start.y,start.z,direction.x,direction.y,direction.z,50,0);
      const targets=drones.list.filter(d=>d.x!==null&&d.health>0).map(d=>({x:d.x,z:d.z,y:d.y-.55,height:1.1,r:1,drone:d}));
      const hit=firstHit(start,direction,targets,limit);
      const end=start.clone().addScaledVector(direction,hit?hit.distance:limit);
      combatView.tracer(start,end,0x7beeff);combatView.impact(end);
      if(hit){hit.target.drone.health-=28;combatView.markHit();hud.flash('Energy pulse hit');}
    }
    if (input.wasPressed('KeyQ') && !driving && !powered(walker)) {
      const wasHolstered = !arsenal.state.weapon;
      arsenal.cycle();
      if (wasHolstered) cam().state.pitch = 0.06;
    }
    if (input.wasPressed('KeyR')) arsenal.reload();
    const weapon = arsenal.state.weapon;
    if (driving || powered(walker)) combatView.hideGuns();
    else {
      camera.updateMatrixWorld();
      const muzzle = combatView.pose(model.root, weapon, camera.getWorldDirection(new THREE.Vector3()));
      if (muzzle && (flightControls?input.primaryFire:input.fire)) {
        const fired = arsenal.trigger(firePressed());
        if (fired) shoot(fired, muzzle);
      }
    }
    // Drones cannot follow you into the building.
    if (!onDeck && Math.abs(walker.x - EMPIRE.x) < 16 && Math.abs(walker.z - EMPIRE.z) < 16 && drones.list.length) {
      drones.clear();
      hud.flash('You lost the drones');
    }
    const player = driving ?? walker;
    const chest = new THREE.Vector3(player.x, (player.y ?? 0) + 1.2, player.z);
    const sees = (d) => {
      const to = chest.clone().sub(new THREE.Vector3(d.x, d.y, d.z));
      const length = to.length();
      to.normalize();
      return (onDeck ? deck : collision).raycast(d.x, d.y, d.z, to.x, to.y, to.z, length, 0) >= length - 0.6;
    };
    for (const d of drones.update(dt, player, sees)) {
      const aim = chest.clone();
      if (!d.hit) aim.x += 1.2;
      combatView.tracer(new THREE.Vector3(d.x, d.y, d.z), aim, 0xff3048);
      sound.shot('drone');
      if (!d.hit) continue;
      if(squad.shieldHit()){hud.flash('Sentinel shield absorbed hit');continue;}
      combatView.pain();
      if (vitals.hurt(7)) { knockOut(); break; }
    }
    squadView.update(squad.state,hero);
    combatView.update(dt, { arsenal: arsenal.state, health: vitals.state.health, drones: drones.list, onFoot: !driving && !powered(walker), powerMode: !driving&&powered(walker) });
  }

  function update(dt) {
    cam().look(input.takeMouse(), dt);
    if (input.wasPressed('KeyE')) {
      if(!driving&&!powered(walker)&&walker.grounded&&near(DECK_LIFT,2.6)&&Math.abs(walker.y-DECK_Y)<1.5){onDeck=true;takeLift();}
      else if (!driving && walker.y<1.4 && walker.grounded && near(LIFT,2.6)) takeLift();
      else if (!onDeck) toggleCar();
    }
    if(!driving && onDeck && (flightToggle()||input.wasPressed('KeyX'))) {
      onDeck=false;follow.state.yaw=deckFollow.state.yaw;follow.state.pitch=deckFollow.state.pitch;scene.fog.density=.0052;
    }
    if(input.wasPressed('KeyT')) {skyTrial.reset();hud.flash('Skyline circuit reset');}
    newYork.update(dt);
    lights.update(dt);

    const onFoot = driving || walker.y>2.5 ? [] : [{ x: walker.x, z: walker.z, r: 0.5 }];
    const npcs = garage.cars.filter((c) => c.npc);
    const solid = [...onFoot, ...garage.cars.filter((c) => !c.npc).flatMap(carCircles)];
    for (const car of npcs) {
      const others = npcs.filter((o) => o !== car && Math.abs(o.x - car.x) < 18 && Math.abs(o.z - car.z) < 18);
      const near = solid.filter((o) => Math.abs(o.x - car.x) < 18 && Math.abs(o.z - car.z) < 18);
      stepDriver(car, dt, lights.state, near, others.flatMap(carCircles), random);
      car.model.place(car);
    }

    // Keep the parked hero vehicle's brake lights and steering settling after exit.
    const hero = garage.cars[0];
    if (hero !== driving) hero.model.place(hero, { dt });
    const circles = garage.circles(driving);
    if (driving) {
      for(let elapsed=0;elapsed<dt;){const h=Math.min(1/60,dt-elapsed);stepCar(driving,{throttle:input.forward,steer:input.side,brake:input.space},h,collision,circles);elapsed+=h;}
      driving.model.place(driving, { dt, steer: input.side, brake: input.space });
      crowd.update(dt, null, [...circles, ...carCircles(driving)], driving,lowQuality?FAST_PEDESTRIAN_BUDGET:PEDESTRIAN_BUDGET);
      follow.followHeading(driving.yaw, driving.speed, dt);
      const profile=cameraMotion(walker,{driving:true,speed:driving.speed});
      follow.update(driving,profile.height,profile.distance,dt,profile);
    } else {
      crowd.update(dt, onDeck || walker.y>2.5 ? null : walker, circles, walker,lowQuality?FAST_PEDESTRIAN_BUDGET:PEDESTRIAN_BUDGET);
      const marketPeople = market.people.map(p=>({x:p.x,z:p.z,r:.32}));
      const movers = onDeck ? [] : [...circles, ...crowd.people, ...marketPeople];
      if(onDeck)stepWalker(walker,{forward:input.forward,side:input.side,sprint:input.sprint,jump:input.wasPressed('Space')},cam().state.yaw,dt,deck,()=>DECK_Y,movers);
      else {
        const event=stepTraversal(walker,{
          forward: input.forward,side:input.side,sprint:input.sprint,
          jump:!flightControls&&input.wasPressed('Space'),ascend:input.space,descend:input.descend||(flightControls&&walker.mode==='flight'&&input.climb),
          toggleFlight:flightToggle(),climbHeld:input.climb&&(!flightControls||walker.mode!=='flight'),dash:input.wasPressed('KeyZ'),
          grapplePressed:input.wasPressed('KeyX'),grappleHeld:input.grapple,
        },cam().state.yaw,dt,traversalSpace,movers);
        if(event){hud.flash(event);if(event==='Landed')cam().kick(.18);if(event==='Dash pulse')cam().kick(.09);}
        if(powered(walker))arsenal.state.weapon=null;
        const trialEvent=skyTrial.update(dt,walker,true);
        if(trialEvent)hud.flash(trialEvent);
      }
      const armed = arsenal.state.weapon;
      if (armed) walker.yaw = cam().state.yaw;
      model.animate(walker, dt);
      // Over the right shoulder while a weapon is out.
      const yaw = cam().state.yaw;
      const profile=cameraMotion(walker,{armed:Boolean(armed)});
      const side=profile.shoulder;
      cam().update({ x: walker.x - Math.cos(yaw) * side, y: walker.y, z: walker.z + Math.sin(yaw) * side }, profile.height,profile.distance,dt,profile);
    }
    powers.update(dt,walker,model.root,driving,camera);
    market.update(dt,driving??walker,qualityName);
    skyView.update(skyTrial,driving??walker);
    updateCombat(dt);
    updateMission(dt);
    sound.update(dt, {
      driving: Boolean(driving),
      speed: driving?.speed ?? 0,
      braking: input.space,
      steer: input.side,
      walkSpeed: walker.speed,
      grounded: walker.grounded,
    });
    trafficLooks.update(driving ?? walker,lowQuality?FAST_TRAFFIC_BUDGET:TRAFFIC_BUDGET);
    treeDetail.update(driving ?? walker,lowQuality?FAST_TREE_BUDGET:TREE_BUDGET);
    architecture.update(driving??walker,qualityName);
    sky.update(dt, camera, driving ?? walker);
    hud.update({
      driving: Boolean(driving),
      speed: driving?.speed ?? 0,
      canEnter: !driving && !onDeck && walker.y<1.4 && walker.grounded && !powered(walker) && garage.nearest(walker.x, walker.z) !== null,
      lift: !driving && walker.grounded && ((walker.y<1.4&&near(LIFT,2.6))||(Math.abs(walker.y-DECK_Y)<1.5&&near(DECK_LIFT,2.6))) ? (walker.y>10 ? 'E: lift down' : 'E: lift to the observation deck') : '',
      mode:walker.mode,altitude:walker.y,flightSpeed:walker.speed,boosting:walker.boosting,
      wall:!driving&&!powered(walker)&&Boolean(traversalSpace.wall(walker.x,walker.z,walker.y,walker.yaw)),
      marketDistance:Math.hypot(walker.x-marketLayout.center.x,walker.z-marketLayout.center.z),
      trial:skyTrial.target?.label,gate:skyTrial.state.index,total:skyTrial.total,trialTime:skyTrial.state.time,trialFinished:skyTrial.state.finished,
      squad:squad.state.active,squadCharge:squad.state.charge,
    });
  }

  /** Puts the camera and sky in place before the first frame is played. */
  function prime() {
    crowd.update(0, walker, [],walker,lowQuality?FAST_PEDESTRIAN_BUDGET:PEDESTRIAN_BUDGET);
    treeDetail.update(walker,lowQuality?FAST_TREE_BUDGET:TREE_BUDGET);
    trafficLooks.update(walker,lowQuality?FAST_TRAFFIC_BUDGET:TRAFFIC_BUDGET);
    model.animate(walker, 0);
    const profile=cameraMotion(walker);follow.update(walker,profile.height,profile.distance,0,profile);
    architecture.update(walker,qualityName);
    lights.update(0);
    sky.update(0, camera, walker);
    newYork.update(0);
    market.update(0,walker,qualityName);skyView.update(skyTrial,walker);
    updateMission(0);
  }

  return { update, prime, sound, setQuality(q){lowQuality=isLowRenderQuality(q);qualityName=q;}, walker, garage, follow, crowd, playerModel: model, marketLayout, skyTrial, traversalSpace, market, squad, architecture, driving: () => driving };
}
