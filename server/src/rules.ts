import { GAME, circlesOverlap, clamp, distanceSq, type GameMode, type Team, type Vec2 } from '@tankforge/shared';

export const canDamage=(ownerId:string,ownerTeam:Team,targetId:string,targetTeam:Team,mode:GameMode)=>
  ownerId!==targetId && (mode==='ffa'||ownerTeam==='none'||targetTeam==='none'||ownerTeam!==targetTeam);
export const clampToWorld=(position:Vec2,radius:number):Vec2=>({
  x:clamp(position.x,radius,GAME.arena.width-radius), y:clamp(position.y,radius,GAME.arena.height-radius),
});
export const resolveCircleCollision=(a:{position:Vec2;velocity:Vec2;radius:number},b:{position:Vec2;velocity:Vec2;radius:number},weight=.5)=>{
  if(!circlesOverlap(a.position,a.radius,b.position,b.radius)) return false;
  const dx=a.position.x-b.position.x,dy=a.position.y-b.position.y,d=Math.hypot(dx,dy)||.001,overlap=a.radius+b.radius-d,nx=dx/d,ny=dy/d;
  a.position.x+=nx*overlap*weight;a.position.y+=ny*overlap*weight;b.position.x-=nx*overlap*(1-weight);b.position.y-=ny*overlap*(1-weight);
  const relative=(a.velocity.x-b.velocity.x)*nx+(a.velocity.y-b.velocity.y)*ny;
  if(relative<0){a.velocity.x-=relative*nx*.7;a.velocity.y-=relative*ny*.7;b.velocity.x+=relative*nx*.7;b.velocity.y+=relative*ny*.7;}
  return true;
};
export const safeSpawn=(occupied:{position:Vec2;radius:number}[],mode:GameMode,team:Team,random=Math.random):Vec2=>{
  for(let attempt=0;attempt<50;attempt++){
    const x=mode==='teams'?(team==='red'?250+random()*650:GAME.arena.width-900+random()*650):100+random()*(GAME.arena.width-200);
    const y=100+random()*(GAME.arena.height-200), candidate={x,y};
    if(occupied.every(o=>distanceSq(candidate,o.position)>(o.radius+180)**2)) return candidate;
  }
  return {x:team==='blue'?GAME.arena.width-300:300,y:GAME.arena.height/2};
};
