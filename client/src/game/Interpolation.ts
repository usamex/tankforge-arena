import { lerp,lerpAngle,type PlayerView,type ProjectileView,type ShapeView,type WorldSnapshot } from '@tankforge/shared';
const byId=<T extends {id:string}>(items:T[])=>new Map(items.map(i=>[i.id,i]));
export const interpolationAlpha=(olderTime:number,newerTime:number,now=Date.now(),delayMs=70)=>
  Math.max(0,Math.min(1.25,(now-delayMs-olderTime)/Math.max(1,newerTime-olderTime)));
export const interpolateSnapshots=(older:WorldSnapshot|undefined,newer:WorldSnapshot,alpha:number,selfId:string)=>{
  if(!older)return newer;const oldPlayers=byId(older.players),oldProjectiles=byId(older.projectiles),oldShapes=byId(older.shapes);
  const players=newer.players.map(p=>{const a=oldPlayers.get(p.id);return !a||p.id===selfId?p:{...p,position:{x:lerp(a.position.x,p.position.x,alpha),y:lerp(a.position.y,p.position.y,alpha)},aim:lerpAngle(a.aim,p.aim,alpha)} satisfies PlayerView;});
  const snapshotDt=(newer.serverTime-older.serverTime)/1000;
  const projectiles=newer.projectiles.map(p=>{const a=oldProjectiles.get(p.id)??{...p,position:{x:p.position.x-p.velocity.x*snapshotDt,y:p.position.y-p.velocity.y*snapshotDt}};return {...p,position:{x:lerp(a.position.x,p.position.x,alpha),y:lerp(a.position.y,p.position.y,alpha)},angle:lerpAngle(a.angle,p.angle,alpha)} satisfies ProjectileView;});
  const shapes=newer.shapes.map(s=>{const a=oldShapes.get(s.id);return !a?s:{...s,position:{x:lerp(a.position.x,s.position.x,alpha),y:lerp(a.position.y,s.position.y,alpha)},rotation:lerpAngle(a.rotation,s.rotation,alpha)} satisfies ShapeView;});
  const leader=newer.leader?(()=>{const prior=older.leader?.id===newer.leader.id?older.leader:{...newer.leader,position:{x:newer.leader.position.x-newer.leader.velocity.x*snapshotDt,y:newer.leader.position.y-newer.leader.velocity.y*snapshotDt}};return {...newer.leader,position:{x:lerp(prior.position.x,newer.leader.position.x,alpha),y:lerp(prior.position.y,newer.leader.position.y,alpha)}};})():null;
  return {...newer,players,projectiles,shapes,leader};
};
