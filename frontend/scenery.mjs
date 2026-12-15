import {writeFileSync} from 'node:fs'
let seed=241
const r=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
let s='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="112" viewBox="0 0 800 112" preserveAspectRatio="none" shape-rendering="crispEdges"><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#623ca6"/><stop offset=".43" stop-color="#ed6094"/><stop offset=".78" stop-color="#ffab65"/><stop offset="1" stop-color="#ffe28a"/></linearGradient>'
function box(x,y,w,h,c){s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'}
box(0,0,800,112,'url(#sky)')
for(let i=0;i<66;i++)box(r(800),r(40),1,1,'#ffc9bf')
for(let i=0;i<35;i++){
 const x=r(800),y=r(51)
 for(let j=0;j<6;j++)box(x+r(40),y+r(6),r(50)+3,2,y<23?'#aa519c':'#fe8790')
}
for(let i=-42;i<=42;i++){
 const w=Math.round(Math.sqrt(1764-i*i))
 if(i<0||i%7>Math.floor(i/11))box(490-w,61+i,w*2,1,i<10?'#fff6ad':'#ffcb73')
}
for(let k=0;k<2;k++){
 for(let x=0;x<800;){
 const w=7+r(18),y=85-r(Math.min(52,Math.abs(x-490)/3+6))+k*9,c=k?'#35265c':'#955084'
 box(x,y,w,97-y,c);box(x+3,y-4,w-6,5,c)
 if(r(3)==1)box(x+4,y-13,1,12,c)
 for(let a=x+2;a<x+w-1;a+=4)for(let b=y+2;b<94;b+=4)if(!r(4))box(a,b,2,2,r(2)?'#ff9784':'#bb67a1')
 x+=w+r(4)
 }}
const dark='#170f36'
for(const [x,h] of [[12,68],[74,84],[124,49],[327,39],[617,57],[707,82],[766,65]]){
 s+='<g transform="translate('+x+' 100) scale('+h/80+')">'
 for(let i=0;i<80;i+=2)box(Math.round(i*i/550),-i,6-Math.floor(i/30),3,dark)
 for(const d of [-1,1])for(let j=0;j<4;j++){
 const n=[20,36,32,18][j]
 for(let i=0;i<n;i++){
 const y=-78+Math.round(i*i*.036-i*(1.9-j*.55))
 box(12+d*i,y,2,Math.min(i+2,7)+r(5),dark)
 }}
 s+='</g>'
}
box(0,95,800,17,dark)
for(let x=0;x<800;x+=24){box(x,89,3,9,dark);box(x,103,12,5,'#fc676b');box(x+12,103,12,5,'#ffdfb7')}
box(0,90,800,2,dark);box(0,109,800,1,'#99608a')
writeFileSync('public/sunset.svg',s+'</svg>')
