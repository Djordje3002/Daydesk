import {Vector3,MathUtils,CatmullRomCurve3} from './vendor/three.module.js';

// Ordered, clockwise anchors in the x/z plane. A circular smoothing kernel
// gives the transitions into the tightest bends a continuous steering rate.
const anchors=[
 [0,0],[0,-150],[0,-235],[20,-299],[78,-336],[216,-332],
 [302,-297],[390,-302],[473,-395],[557,-432],[706,-421],[765,-385],
 [775,-330],[741,-292],[598,-240],[559,-176],[601,-100],
 [728,20],[767,97],[748,171],[668,207],[505,207],
 [418,243],[386,341],[333,400],[179,462],[86,466],[20,414],[0,337],[0,230],[0,150]
].map(([x,z])=>new Vector3(x,0,z));
const spline=new CatmullRomCurve3(anchors,true);
spline.arcLengthDivisions=8000;
const count=Math.round(spline.getLength());
const raw=spline.getSpacedPoints(count);raw.pop();
const points=raw.map((p,i)=>{
 const r=new Vector3();let total=0;
 for(let n=-23;n<=23;n++){
   const weight=1+Math.cos(n*Math.PI/24);
   r.addScaledVector(raw[(i+n+count)%count],weight);total+=weight;
 }
 return r.divideScalar(total);
});
const d=[0];
for(let i=0;i<count;i++)d.push(d[i]+points[i].distanceTo(points[(i+1)%count]));
export const L=Math.round(d[count]);
const path=[];
for(let i=0,j=0;i<L;i++){
 const distance=i*d[count]/L;
 while(d[j+1]<distance)j++;
 const p=points[j].clone().lerp(points[(j+1)%count],(distance-d[j])/(d[j+1]-d[j]));
 const hill=(center,radius,h)=>Math.abs(i-center)<radius?h*(1+Math.cos(Math.PI*(i-center)/radius))*.5:0;
 p.y=hill(971,550,11.8)+hill(1815,337,5.6)+hill(2290,250,2);
 path.push(p);
}
const wrap=s=>((s%L)+L)%L;
const dir=path.map((_,i)=>path[wrap(i+1)].clone().sub(path[wrap(i-1)]).setY(0).normalize());
const sample=(arr,s)=>{const u=wrap(s),j=Math.floor(u);return arr[j].clone().lerp(arr[(j+1)%L],u-j)};
export function track(s,offset=0,height=0){
 const p=sample(path,s);p.y+=height;
 if(offset){const v=sample(dir,s);p.x-=v.z*offset;p.z+=v.x*offset}
 return p;
}
track.lengthMeters=L;
track.heading=s=>{const f=sample(dir,s);return Math.atan2(f.x,-f.z)};
track.grade=s=>Math.atan((track(s+2).y-track(s-2).y)/4);
const curves=path.map((p,i)=>{
 const a=dir[wrap(i-4)],b=dir[wrap(i+4)];
 return (a.x*b.z-a.z*b.x)/8;
});
track.curve=s=>{const u=wrap(s),i=Math.floor(u);return MathUtils.lerp(curves[i],curves[(i+1)%L],u-i)};
