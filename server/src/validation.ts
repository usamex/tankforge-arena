import { STAT_KEYS, TANK_CLASSES, isFiniteVec, type ClientMessage, type InputIntent, type StatKey, type TankClass } from '@tankforge/shared';

const isStat=(v:unknown):v is StatKey=>typeof v==='string'&&(STAT_KEYS as string[]).includes(v);
const isClass=(v:unknown):v is TankClass=>typeof v==='string'&&v in TANK_CLASSES;
export const validateInput=(v:unknown):v is InputIntent=>{
  if(typeof v!=='object'||v===null)return false; const i=v as Partial<InputIntent>;
  return Number.isInteger(i.seq)&&Number.isFinite(i.aim)&&isFiniteVec(i.movement)&&Math.hypot(i.movement.x,i.movement.y)<=1.05&&isFiniteVec(i.cursor)&&typeof i.firing==='boolean'&&typeof i.autoFire==='boolean'&&Number.isFinite(i.clientTime);
};
export const parseMessage=(v:unknown):ClientMessage|null=>{
  if(typeof v!=='object'||v===null||typeof (v as {type?:unknown}).type!=='string')return null;
  const m=v as Record<string,unknown>;
  if(m.type==='join'&&(m.mode==='ffa'||m.mode==='teams'))return {type:'join',name:typeof m.name==='string'?m.name:'',mode:m.mode};
  if(m.type==='input'&&validateInput(m.input))return {type:'input',input:m.input};
  if(m.type==='statUpgrade'&&isStat(m.stat))return {type:'statUpgrade',stat:m.stat};
  if(m.type==='classUpgrade'&&isClass(m.tankClass))return {type:'classUpgrade',tankClass:m.tankClass};
  if(m.type==='respawn')return {type:'respawn'};
  if(m.type==='ping'&&Number.isFinite(m.nonce))return {type:'ping',nonce:m.nonce as number};
  return null;
};
export class RateLimiter {
  private windowStart=Date.now(); private count=0;
  constructor(private readonly limit:number,private readonly windowMs=1000){}
  allow(now=Date.now()){if(now-this.windowStart>=this.windowMs){this.windowStart=now;this.count=0;}return ++this.count<=this.limit;}
}
