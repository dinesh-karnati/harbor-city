// A short original flight course; earn a time by actually passing each ring.
export function createSkyCourse(layout,marketCenter) {
  const roof=layout.buildings.find(b=>b.x>0&&b.x<25&&b.z>0&&b.z<25);
  return [
    {x:layout.spawn.x,y:8,z:layout.spawn.z,label:'Takeoff gate'},
    {x:0,y:30,z:0,label:'Central skyline'},
    {x:marketCenter.x,y:16,z:marketCenter.z,label:'Market flyover'},
    {x:roof.x,y:roof.h+5,z:roof.z,label:'Rooftop approach'},
  ];
}
export function createSkyTrial(points) {
  const state={index:0,time:0,started:false,finished:false,best:null};
  return {
    state,
    reset(){Object.assign(state,{index:0,time:0,started:false,finished:false});},
    update(dt,p,enabled=true){
      if(!enabled||state.finished)return null;
      if(state.started)state.time+=dt;
      const t=points[state.index];
      if(Math.hypot(p.x-t.x,p.y+1.1-t.y,p.z-t.z)>4)return null;
      if(!state.started)state.started=true;
      state.index++;
      if(state.index===points.length){state.finished=true;state.best=state.best===null?state.time:Math.min(state.best,state.time);return 'Skyline circuit complete';}
      return 'Gate '+state.index+'/'+points.length+' cleared';
    },
    get target(){return state.finished?null:points[state.index];},total:points.length,
  };
}
