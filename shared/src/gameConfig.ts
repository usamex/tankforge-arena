import type { StatKey, TankClass } from './entities.js';

export const GAME = {
  arena: { width: 6200, height: 4200, grid: 64 },
  tickRate: 30, snapshotRate: 15, maxLevel: 45, maxStat: 7,
  player: { radius: 25, baseHealth: 100, acceleration: 580, maxSpeed: 235, drag: 5.5, regenPerSecond: 1.4, spawnProtectionMs: 3500 },
  bullet: { radius: 7, speed: 680, damage: 18, penetration: 1, lifetimeMs: 1500, reloadMs: 430 },
  targetShapes: 165,
  shape: {
    square: { radius: 20, health: 34, xp: 12, score: 12, bodyDamage: 7, weight: 0.58, color: '#e6a84a', sides: 4 },
    triangle: { radius: 24, health: 62, xp: 28, score: 28, bodyDamage: 12, weight: 0.31, color: '#e56c73', sides: 3 },
    pentagon: { radius: 34, health: 190, xp: 95, score: 95, bodyDamage: 22, weight: 0.11, color: '#846fd1', sides: 5 },
  },
} as const;

export const STAT_KEYS: StatKey[] = ['regen','maxHealth','bodyDamage','bulletSpeed','penetration','bulletDamage','reload','moveSpeed'];
export const STAT_LABELS: Record<StatKey,string> = {
  regen:'Health Regen', maxHealth:'Max Health', bodyDamage:'Body Damage', bulletSpeed:'Bullet Speed',
  penetration:'Penetration', bulletDamage:'Bullet Damage', reload:'Reload Speed', moveSpeed:'Movement Speed',
};
export const xpForLevel = (level: number) => level >= GAME.maxLevel ? Infinity : Math.floor(45 + level ** 2.08 * 12);
export const totalXpForLevel = (level:number) => { let total=0; for(let i=1;i<level;i++) total+=xpForLevel(i); return total; };
export const levelFromXp = (xp:number) => { let level=1, remaining=xp; while(level<GAME.maxLevel && remaining>=xpForLevel(level)){remaining-=xpForLevel(level);level++;} return level; };
export const earnedStatPoints = (level:number) => Math.max(0, Math.min(33, level-1));
export const availableStatPoints = (level:number, stats:Record<StatKey,number>) => earnedStatPoints(level)-STAT_KEYS.reduce((n,k)=>n+stats[k],0);
export const emptyStats = ():Record<StatKey,number> => ({regen:0,maxHealth:0,bodyDamage:0,bulletSpeed:0,penetration:0,bulletDamage:0,reload:0,moveSpeed:0});
export const statMultiplier = (key:StatKey, points:number) => {
  const per:Record<StatKey,number>={regen:.42,maxHealth:.18,bodyDamage:.25,bulletSpeed:.14,penetration:1,bulletDamage:.2,reload:.16,moveSpeed:.14};
  return 1+per[key]*points;
};
export interface CannonConfig { angle:number; offset:number; width:number; length:number; delay:number; scale:number; spread:number }
const c=(angle=0,offset=0,delay=0,scale=1,spread=0,width=14,length=34):CannonConfig=>({angle,offset,width,length,delay,scale,spread});
export interface ClassConfig { name:string; tier:1|15|30|45; parent?:TankClass[]; cannons:CannonConfig[]; reload:number; bulletSpeed:number; damage:number; fov:number; recoil:number; drones?:number; stealth?:boolean; propulsion?:number }
export const TANK_CLASSES:Record<TankClass,ClassConfig> = {
  basic:{name:'Basic Tank',tier:1,cannons:[c()],reload:1,bulletSpeed:1,damage:1,fov:1,recoil:1},
  twin:{name:'Twin',tier:15,parent:['basic'],cannons:[c(0,-8,0),c(0,8,.5)],reload:.78,bulletSpeed:.95,damage:.78,fov:1,recoil:.7},
  sniper:{name:'Sniper',tier:15,parent:['basic'],cannons:[c(0,0,0,1,0,13,45)],reload:1.55,bulletSpeed:1.48,damage:1.38,fov:1.22,recoil:1.1},
  machineGun:{name:'Machine Gun',tier:15,parent:['basic'],cannons:[c(0,0,0,.76,.12,19,32)],reload:.48,bulletSpeed:.92,damage:.66,fov:1,recoil:.45},
  flankGuard:{name:'Flank Guard',tier:15,parent:['basic'],cannons:[c(),c(Math.PI)],reload:.95,bulletSpeed:1,damage:.9,fov:1,recoil:.8},
  tripleShot:{name:'Triple Shot',tier:30,parent:['twin'],cannons:[c(0),c(-.28),c(.28)],reload:.92,bulletSpeed:1,damage:.75,fov:1,recoil:.7},
  twinFlank:{name:'Twin Flank',tier:30,parent:['twin'],cannons:[c(0,-8),c(0,8,.5),c(Math.PI,-8),c(Math.PI,8,.5)],reload:.85,bulletSpeed:.95,damage:.68,fov:1,recoil:.6},
  quadTank:{name:'Quad Tank',tier:30,parent:['twin','flankGuard'],cannons:[c(0),c(Math.PI/2),c(Math.PI),c(-Math.PI/2)],reload:.9,bulletSpeed:.95,damage:.75,fov:1,recoil:.6},
  assassin:{name:'Assassin',tier:30,parent:['sniper'],cannons:[c(0,0,0,1,0,12,52)],reload:1.75,bulletSpeed:1.72,damage:1.6,fov:1.38,recoil:1.2},
  overseer:{name:'Overseer',tier:30,parent:['sniper'],cannons:[],reload:1,bulletSpeed:1,damage:1,fov:1.18,recoil:0,drones:6},
  destroyer:{name:'Destroyer',tier:30,parent:['machineGun'],cannons:[c(0,0,0,2.2,0,27,42)],reload:2.1,bulletSpeed:.72,damage:2.6,fov:1,recoil:3},
  gunner:{name:'Gunner',tier:30,parent:['machineGun'],cannons:[c(0,-12,0,.52,.04,9,38),c(0,-4,.25,.52,.04,9,34),c(0,4,.5,.52,.04,9,34),c(0,12,.75,.52,.04,9,38)],reload:.38,bulletSpeed:1.05,damage:.5,fov:1,recoil:.25},
  triAngle:{name:'Tri-Angle',tier:30,parent:['flankGuard'],cannons:[c(),c(Math.PI-.5),c(Math.PI+.5)],reload:.78,bulletSpeed:1,damage:.78,fov:1,recoil:.65,propulsion:.18},
  triplet:{name:'Triplet',tier:45,parent:['tripleShot'],cannons:[c(0,-9,0),c(0,0,.33),c(0,9,.66)],reload:.68,bulletSpeed:1.05,damage:.82,fov:1,recoil:.65},
  spreadShot:{name:'Spread Shot',tier:45,parent:['tripleShot'],cannons:[c(0),c(-.22),c(.22),c(-.46),c(.46),c(-.72),c(.72)],reload:1.1,bulletSpeed:.94,damage:.48,fov:1,recoil:.4},
  tripleTwin:{name:'Triple Twin',tier:45,parent:['twinFlank'],cannons:[0,2.094,-2.094].flatMap(a=>[c(a,-8),c(a,8,.5)]),reload:.78,bulletSpeed:.96,damage:.64,fov:1,recoil:.5},
  octoTank:{name:'Octo Tank',tier:45,parent:['quadTank'],cannons:Array.from({length:8},(_,i)=>c(i*Math.PI/4)),reload:.82,bulletSpeed:.9,damage:.6,fov:1,recoil:.35},
  ranger:{name:'Ranger',tier:45,parent:['assassin'],cannons:[c(0,0,0,1.25,0,11,58)],reload:1.9,bulletSpeed:1.9,damage:1.75,fov:1.55,recoil:1.3},
  stalker:{name:'Stalker',tier:45,parent:['assassin'],cannons:[c(0,0,0,1.1,0,12,50)],reload:1.7,bulletSpeed:1.7,damage:1.55,fov:1.4,recoil:1.2,stealth:true},
  overlord:{name:'Overlord',tier:45,parent:['overseer'],cannons:[],reload:1,bulletSpeed:1,damage:1.15,fov:1.22,recoil:0,drones:10},
  manager:{name:'Manager',tier:45,parent:['overseer'],cannons:[],reload:1,bulletSpeed:1,damage:1.2,fov:1.25,recoil:0,drones:7,stealth:true},
  annihilator:{name:'Annihilator',tier:45,parent:['destroyer'],cannons:[c(0,0,0,2.7,0,32,45)],reload:2.35,bulletSpeed:.68,damage:3.3,fov:1,recoil:4},
  hybrid:{name:'Hybrid',tier:45,parent:['destroyer'],cannons:[c(0,0,0,2.3,0,28,43)],reload:2.15,bulletSpeed:.72,damage:2.7,fov:1,recoil:3,drones:2},
  autoGunner:{name:'Auto Gunner',tier:45,parent:['gunner'],cannons:[c(0,-12),c(0,-4,.25),c(0,4,.5),c(0,12,.75),c(Math.PI)],reload:.36,bulletSpeed:1.05,damage:.48,fov:1,recoil:.2},
  streamliner:{name:'Streamliner',tier:45,parent:['gunner'],cannons:[c(0,0,0),c(0,0,.2),c(0,0,.4),c(0,0,.6),c(0,0,.8)],reload:.31,bulletSpeed:1.12,damage:.43,fov:1.05,recoil:.18},
  booster:{name:'Booster',tier:45,parent:['triAngle'],cannons:[c(),c(Math.PI-.32),c(Math.PI+.32),c(Math.PI-.7),c(Math.PI+.7)],reload:.62,bulletSpeed:1,damage:.7,fov:1,recoil:.5,propulsion:.35},
  fighter:{name:'Fighter',tier:45,parent:['triAngle'],cannons:[c(),c(Math.PI),c(Math.PI/2),c(-Math.PI/2)],reload:.7,bulletSpeed:1,damage:.72,fov:1,recoil:.5,propulsion:.2},
};
export const eligibleClasses=(current:TankClass,level:number)=>Object.entries(TANK_CLASSES).filter(([,v])=>v.parent?.includes(current)&&level>=v.tier).map(([k])=>k as TankClass);
export const statValueLabel=(key:StatKey,points:number,tankClass:TankClass='basic')=>{
  const classConfig=TANK_CLASSES[tankClass],multiplier=statMultiplier(key,points);
  if(key==='regen')return `${(GAME.player.regenPerSecond*multiplier).toFixed(1)}/s`;
  if(key==='maxHealth')return `${Math.round(GAME.player.baseHealth*multiplier)} HP`;
  if(key==='bodyDamage')return `${Math.round(12*multiplier)} dmg`;
  if(key==='bulletSpeed')return `${Math.round(GAME.bullet.speed*classConfig.bulletSpeed*multiplier)} u/s`;
  if(key==='penetration')return `${Math.round(multiplier)} target${Math.round(multiplier)===1?'':'s'}`;
  if(key==='bulletDamage')return `${Math.round(GAME.bullet.damage*classConfig.damage*multiplier)} dmg`;
  if(key==='reload')return `${(1000/(GAME.bullet.reloadMs*classConfig.reload/multiplier)).toFixed(1)}/s`;
  return `${Math.round(GAME.player.maxSpeed*multiplier)} u/s`;
};
