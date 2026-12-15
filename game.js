const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=canvas.width,H=canvas.height,world={w:1900,h:1400};
const ui={overlay:document.getElementById('overlay'),headline:document.getElementById('headline'),desc:document.getElementById('description'),start:document.getElementById('start'),hp:document.getElementById('hp'),ammo:document.getElementById('ammo'),alive:document.getElementById('alive'),zone:document.getElementById('zone'),toast:document.getElementById('toast')};
let keys={},mouse={x:W/2,y:H/2,down:false},player,bots,shots,loot,buildings,zone,cam,playing=false,last=0,toastTimer=0;
const rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function makeWorld(){
 buildings=[];loot=[];
 for(let i=0;i<34;i++){let x=rand(100,world.w-180),y=rand(100,world.h-150),w=rand(75,150),h=rand(65,125);buildings.push({x,y,w,h,color:['#bd9b70','#c7aa7b','#9baf9b'][i%3]});}
 for(let i=0;i<55;i++)loot.push({x:rand(60,world.w-60),y:rand(60,world.h-60),type:Math.random()<.58?'heal':'energy',taken:false});
}
function start(){makeWorld();player={x:world.w/2,y:world.h/2,r:14,hp:100,energy:30,cool:0};bots=Array.from({length:12},(_,i)=>({x:rand(80,world.w-80),y:rand(80,world.h-80),r:13,hp:65,energy:12,cool:rand(0,1),alive:true,dir:rand(0,Math.PI*2),think:0}));shots=[];zone={x:world.w/2,y:world.h/2,r:870,phase:0};cam={x:0,y:0};playing=true;ui.overlay.style.display='none';last=performance.now();requestAnimationFrame(loop);}
ui.start.onclick=start;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')pickup();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('mousemove',e=>{let r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)*W/r.width;mouse.y=(e.clientY-r.top)*H/r.height;});
canvas.addEventListener('mousedown',()=>mouse.down=true);addEventListener('mouseup',()=>mouse.down=false);
function say(s){ui.toast.textContent=s;ui.toast.style.opacity=1;toastTimer=1.5;}
function pickup(){let item=loot.find(o=>!o.taken&&Math.hypot(o.x-player.x,o.y-player.y)<45);if(!item)return;item.taken=true;if(item.type==='heal'){player.hp=Math.min(100,player.hp+30);say('Sebral/a jsi lékárničku (+30 životů)');}else{player.energy+=15;say('Sebral/a jsi energii (+15)');}}
function shoot(from,to,owner){let a=Math.atan2(to.y-from.y,to.x-from.x);shots.push({x:from.x+Math.cos(a)*18,y:from.y+Math.sin(a)*18,vx:Math.cos(a)*520,vy:Math.sin(a)*520,life:1.2,owner});}
function update(dt){
 let sx=(keys.d?1:0)-(keys.a?1:0),sy=(keys.s?1:0)-(keys.w?1:0),len=Math.hypot(sx,sy)||1;
 player.x=clamp(player.x+sx/len*250*dt,15,world.w-15);player.y=clamp(player.y+sy/len*250*dt,15,world.h-15);
 player.cool-=dt;if(mouse.down&&player.cool<=0&&player.energy>0){let target={x:mouse.x+cam.x,y:mouse.y+cam.y};shoot(player,target,'p');player.cool=.22;player.energy--;}
 bots.forEach(b=>{if(!b.alive)return;b.cool-=dt;b.think-=dt;if(b.think<=0){b.dir=rand(0,Math.PI*2);b.think=rand(.7,1.8);}let target=player;if(dist(b,player)<430){b.dir=Math.atan2(player.y-b.y,player.x-b.x);if(b.cool<=0&&dist(b,player)<360){shoot(b,player,'b');b.cool=rand(.75,1.25);}}else{b.x+=Math.cos(b.dir)*75*dt;b.y+=Math.sin(b.dir)*75*dt;}b.x=clamp(b.x,20,world.w-20);b.y=clamp(b.y,20,world.h-20);});
 shots.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.owner==='p'){bots.forEach(b=>{if(b.alive&&Math.hypot(s.x-b.x,s.y-b.y)<b.r+4){b.hp-=34;s.life=0;if(b.hp<=0)b.alive=false;}});}else if(Math.hypot(s.x-player.x,s.y-player.y)<player.r+4){player.hp-=9;s.life=0;}});
 shots=shots.filter(s=>s.life>0&&s.x>0&&s.y>0&&s.x<world.w&&s.y<world.h);
 zone.phase+=dt;let targetR=Math.max(150,870-zone.phase*8);zone.r+=(targetR-zone.r)*Math.min(1,dt*.12);
 if(Math.hypot(player.x-zone.x,player.y-zone.y)>zone.r){player.hp-=8*dt;}
 bots.forEach(b=>{if(b.alive&&Math.hypot(b.x-zone.x,b.y-zone.y)>zone.r)b.hp-=6*dt;if(b.hp<=0)b.alive=false;});
 player.hp=clamp(player.hp,0,100);cam.x=clamp(player.x-W/2,0,world.w-W);cam.y=clamp(player.y-H/2,0,world.h-H);
 let alive=bots.filter(b=>b.alive).length+1;ui.hp.textContent=Math.ceil(player.hp);ui.ammo.textContent=player.energy;ui.alive.textContent=alive;ui.zone.textContent=Math.round(zone.r/8.7)+'%';
 if(player.hp<=0)end(false);if(alive===1)end(true);
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)ui.toast.style.opacity=0;}
}
function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function draw(){
 ctx.save();ctx.translate(-cam.x,-cam.y);ctx.fillStyle='#6ba85d';ctx.fillRect(0,0,world.w,world.h);
 // subtle grass pattern
 ctx.fillStyle='#77b467';for(let x=0;x<world.w;x+=80)for(let y=0;y<world.h;y+=80){ctx.fillRect(x+((y/80)%2)*20,y,3,3);}
 buildings.forEach(b=>{ctx.fillStyle='#416449';ctx.fillRect(b.x+7,b.y+8,b.w,b.h);ctx.fillStyle=b.color;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle='#78634c';ctx.fillRect(b.x+b.w*.38,b.y+b.h*.35,b.w*.24,b.h*.3);ctx.strokeStyle='#e6d6ad';ctx.lineWidth=4;ctx.strokeRect(b.x,b.y,b.w,b.h);});
 loot.forEach(o=>{if(o.taken)return;ctx.fillStyle=o.type==='heal'?'#f06b68':'#5bd7df';ctx.fillRect(o.x-9,o.y-9,18,18);ctx.fillStyle='#fff';ctx.fillRect(o.x-2,o.y-6,4,12);ctx.fillRect(o.x-6,o.y-2,12,4);});
 // danger outside circle
 ctx.fillStyle='#465c9a55';ctx.beginPath();ctx.rect(0,0,world.w,world.h);ctx.arc(zone.x,zone.y,zone.r,0,Math.PI*2,true);ctx.fill('evenodd');ctx.strokeStyle='#a9c7ff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(zone.x,zone.y,zone.r,0,Math.PI*2);ctx.stroke();
 shots.forEach(s=>circle(s.x,s.y,4,s.owner==='p'?'#fff08a':'#ffb08c'));
 bots.forEach(b=>{if(!b.alive)return;circle(b.x,b.y,b.r,'#d75f59');circle(b.x,b.y-3,5,'#ffe0bd');ctx.fillStyle='#182a30';ctx.fillRect(b.x-13,b.y-22,26,4);ctx.fillStyle='#8ce36b';ctx.fillRect(b.x-13,b.y-22,26*Math.max(0,b.hp/65),4);});
 circle(player.x,player.y,player.r,'#3b85e8');circle(player.x,player.y-4,6,'#ffe0bd');
 let aim=Math.atan2(mouse.y+cam.y-player.y,mouse.x+cam.x-player.x);ctx.strokeStyle='#18384a';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(player.x,player.y);ctx.lineTo(player.x+Math.cos(aim)*27,player.y+Math.sin(aim)*27);ctx.stroke();
 ctx.restore();
 // minimap
 let mw=130,mh=96,mx=W-mw-14,my=14;ctx.fillStyle='#10212ccc';ctx.fillRect(mx,my,mw,mh);ctx.strokeStyle='#ffffff88';ctx.strokeRect(mx,my,mw,mh);ctx.fillStyle='#8ce36b';ctx.beginPath();ctx.arc(mx+player.x/world.w*mw,my+player.y/world.h*mh,3,0,7);ctx.fill();ctx.strokeStyle='#a9c7ff';ctx.beginPath();ctx.arc(mx+zone.x/world.w*mw,my+zone.y/world.h*mh,zone.r/world.w*mw,0,7);ctx.stroke();
}
function end(win){playing=false;ui.overlay.style.display='grid';ui.headline.textContent=win?'VÍTĚZSTVÍ!':'KONEC HRY';ui.desc.textContent=win?'Zůstal/a jsi poslední na mapě. Skvělá práce!':'Tentokrát to nevyšlo. Zkus to znovu!';ui.start.textContent='HRÁT ZNOVU';}
function loop(t){if(!playing)return;let dt=Math.min(.033,(t-last)/1000);last=t;update(dt);draw();if(playing)requestAnimationFrame(loop);}
draw();
