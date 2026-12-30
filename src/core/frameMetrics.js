// Rolling frame timings; reset across paused/loading/hidden intervals.
export function createFrameMetrics({limit=240,minSamples=20,maxGap=Infinity}={}){
  let previous=null,frames=[];
  return {
    reset(){previous=null;frames=[];},
    frame(now,eligible){
      if(!eligible||!Number.isFinite(now)){this.reset();return null;}
      if(previous!==null){
        const dt=now-previous;
        if(dt<=0||dt>maxGap){frames=[];}
        else {frames.push(dt);if(frames.length>limit)frames.shift();}
      }
      previous=now;
      if(frames.length<minSamples)return null;
      const sorted=[...frames].sort((a,b)=>a-b);
      const total=frames.reduce((a,b)=>a+b,0);
      const slow=sorted.slice(-Math.max(1,Math.ceil(sorted.length*.01)));
      return {fps:frames.length*1000/total,p95:sorted[Math.ceil(sorted.length*.95)-1],onePercentLow:slow.length*1000/slow.reduce((a,b)=>a+b,0),samples:frames.length};
    }
  };
}
