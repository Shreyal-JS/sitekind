// Perimeter-connected background is removed only when an opaque edge color
// dominates. A white/black mark on transparency is deliberately retained.
export function colorsFromPixels(data,width,height) {
 const count=width*height;
 if (!Number.isInteger(count)||count<1||width<=0||height<=0||data.length!==count*4)return [];
 const channels=i=>[data[i*4],data[i*4+1],data[i*4+2]];
 const distance=(a,b)=>Math.sqrt((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2);
 const perimeter=[];
 for(let x=0;x<width;x++){perimeter.push(x);if(height>1)perimeter.push((height-1)*width+x)}
 for(let y=1;y<height-1;y++){perimeter.push(y*width);if(width>1)perimeter.push(y*width+width-1)}
 const groups=new Map();
 const bin=px=>px.map(v=>v>>5).join('/');
 for(const i of perimeter){
  if(data[i*4+3]<235)continue;
  const px=channels(i), id=bin(px), group=groups.get(id)||{total:0,sum:[0,0,0]};
  group.total++;px.forEach((v,j)=>group.sum[j]+=v);groups.set(id,group);
 }
 const dominant=[...groups.values()].sort((a,b)=>b.total-a.total)[0];
 const background=dominant&&dominant.total/perimeter.length>=.69?dominant.sum.map(v=>v/dominant.total):null;
 const excluded=new Uint8Array(count);
 if(background){
  const queue=[];
  const add=i=>{if(!excluded[i]&&data[i*4+3]>=175&&distance(channels(i),background)<=33){excluded[i]=1;queue.push(i)}};
  perimeter.forEach(add);
  for(let k=0;k<queue.length;k++){
   const i=queue[k],x=i%width;
   if(x>0)add(i-1);if(x<width-1)add(i+1);if(i>=width)add(i-width);if(i<count-width)add(i+width);
  }
 }
 const swatches=new Map();let total=0;
 for(let i=0;i<count;i++){
  if(excluded[i]||data[i*4+3]<175)continue;
  const px=channels(i),id=bin(px),group=swatches.get(id)||{total:0,sum:[0,0,0]};
  group.total++;total++;px.forEach((v,j)=>group.sum[j]+=v);swatches.set(id,group);
 }
 const chosen=[];
 for(const g of [...swatches.values()].sort((a,b)=>b.total-a.total)){
  if(g.total<Math.max(2,total*.035))continue;
  const c=g.sum.map(v=>Math.round(v/g.total));
  if(chosen.every(previous=>distance(c,previous)>52))chosen.push(c);
  if(chosen.length===4) break;
 }
 return chosen.map(c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join(''));
}
