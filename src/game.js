// Builds the world and advances one frame at a time.
import { createLayout, addStaticColliders, groundHeight, makeRandom } from './world/layout.js';
import { buildCity } from './world/city.js';
import { createSky } from './world/sky.js';
import { createTrafficLights } from './world/trafficLights.js';
import { CollisionWorld } from './core/collision.js';
import { createWalker, stepWalker } from './player/movement.js';
import { createPlayerModel } from './player/player.js';
import { createFollowCamera } from './player/followCamera.js';
import { createGarage } from './cars/garage.js';
import { createCarModel } from './cars/carModel.js';
import { createTrafficLooks } from './cars/trafficLooks.js';
import { stepCar, carCircles } from './cars/carPhysics.js';
import { createDriver, stepDriver, exits } from './cars/traffic.js';
import { createPedestrians } from './npc/pedestrians.js';
import { BLOCKS, PITCH, ROAD } from './config.js';
import { createDelivery, deliveryPoints } from './world/delivery.js';
import { createMissionView } from './ui/missionView.js';
import { createSound } from './core/sound.js';

const TRAFFIC = 18;

export function createGame(scene, camera, input, hud) {
  const layout = createLayout();
  const collision = new CollisionWorld();
  addStaticColliders(collision, layout);
  const treeDetail = buildCity(scene, layout);
  const sky = createSky(scene);
  const lights = createTrafficLights(scene, collision);
  const crowd = createPedestrians(scene, layout.blocks, collision);

  const walker = createWalker(layout.spawn.x, layout.spawn.z);
  const model = createPlayerModel(scene);
  const follow = createFollowCamera(camera, collision);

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
    mission.update(job, player, player.yaw);
  }

  function toggleCar() {
    if (driving) {
      const spot = garage.exitSpot(driving, collision);
      if (!spot) return hud.flash('No room to get out here');
      Object.assign(walker, createWalker(spot.x, spot.z), { yaw: driving.yaw });
      walker.y = groundHeight(spot.x, spot.z);
      driving.speed = 0;
      driving = null;
      model.root.visible = true;
    } else {
      driving = garage.nearest(walker.x, walker.z);
      if (!driving) return;
      driving.npc = false; // taken from traffic
      model.root.visible = false;
    }
  }

  function update(dt) {
    follow.look(input.takeMouse(), dt);
    if (input.wasPressed('KeyE')) toggleCar();
    lights.update(dt);

    const onFoot = driving ? [] : [{ x: walker.x, z: walker.z, r: 0.5 }];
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
      stepCar(driving, { throttle: input.forward, steer: input.side, brake: input.space }, dt, collision, circles);
      driving.model.place(driving, { dt, steer: input.side, brake: input.space });
      crowd.update(dt, null, [...circles, ...carCircles(driving)]);
      follow.followHeading(driving.yaw, driving.speed, dt);
      follow.update(driving, 1.8, 9, dt);
    } else {
      crowd.update(dt, walker, circles);
      const movers = [...circles, ...crowd.people];
      stepWalker(
        walker,
        { forward: input.forward, side: input.side, sprint: input.sprint, jump: input.wasPressed('Space') },
        follow.state.yaw, dt, collision, groundHeight, movers,
      );
      model.animate(walker, dt);
      follow.update(walker, 1.6, 6, dt);
    }
    updateMission(dt);
    sound.update(dt, {
      driving: Boolean(driving),
      speed: driving?.speed ?? 0,
      braking: input.space,
      steer: input.side,
      walkSpeed: walker.speed,
      grounded: walker.grounded,
    });
    trafficLooks.update();
    treeDetail.update(driving ?? walker);
    sky.update(dt, camera, driving ?? walker);
    hud.update({
      driving: Boolean(driving),
      speed: driving?.speed ?? 0,
      canEnter: !driving && garage.nearest(walker.x, walker.z) !== null,
    });
  }

  /** Puts the camera and sky in place before the first frame is played. */
  function prime() {
    crowd.update(0, walker, []);
    treeDetail.update(walker);
    model.animate(walker, 0);
    follow.update(walker, 1.6, 6, 0);
    lights.update(0);
    sky.update(0, camera, walker);
    updateMission(0);
  }

  return { update, prime, sound, walker, garage, follow, crowd, playerModel: model, driving: () => driving };
}
