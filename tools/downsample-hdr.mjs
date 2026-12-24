// Resize a Radiance environment while retaining real linear HDR values.
// Usage: node tools/downsample-hdr.mjs input.hdr output.hdr
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { FloatType } from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
const bytes=readFileSync(process.argv[2]);
const {data,width,height}=new HDRLoader().setDataType(FloatType).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
const w=512,h=256,stepX=width/w,stepY=height/h;
if(!Number.isInteger(stepX)||!Number.isInteger(stepY))throw new Error('Expected integer downsample');
const result=[Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`)];
for(let y=0;y<h;y++) {
  const scan=Buffer.alloc(w*4);
  for(let x=0;x<w;x++) {
    let rgb=[0,0,0];
    for(let yy=0;yy<stepY;yy++)for(let xx=0;xx<stepX;xx++){
      const i=((y*stepY+yy)*width+x*stepX+xx)*4;
      for(let c=0;c<3;c++)rgb[c]+=data[i+c]/(stepX*stepY);
    }
    const max=Math.max(...rgb);
    if(max<1e-32)continue;
    const power=Math.floor(Math.log2(max))+1;
    const scale=256/2**power;
    for(let c=0;c<3;c++)scan[c*w+x]=Math.min(255,Math.floor(rgb[c]*scale));
    scan[3*w+x]=power+128;
  }
  result.push(Buffer.from([2,2,w>>8,w&255]));
  for(let c=0;c<4;c++){
    let i=c*w,end=i+w;
    while(i<end){
      let run=1;
      while(i+run<end&&scan[i+run]===scan[i]&&run<127)run++;
      if(run>=4){result.push(Buffer.from([128+run,scan[i]]));i+=run;continue;}
      let limit=Math.min(i+128,end),j=i+run;
      while(j<limit){
        if(j+3<end&&scan[j]===scan[j+1]&&scan[j]===scan[j+2]&&scan[j]===scan[j+3])break;
        j++;
      }
      result.push(Buffer.from([j-i]),scan.subarray(i,j));i=j;
    }
  }
}
writeFileSync(process.argv[3],Buffer.concat(result));
