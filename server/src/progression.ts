import { GAME, availableStatPoints, eligibleClasses, levelFromXp, statMultiplier, type StatKey, type TankClass } from '@tankforge/shared';
import type { Player } from './entities/Player.js';

export const grantXp=(player:Player,amount:number)=>{
  if(!Number.isFinite(amount)||amount<=0)return false;
  const before=player.level;player.xp+=Math.floor(amount);player.score+=Math.floor(amount);player.level=levelFromXp(player.xp);player.refreshDerived();
  return player.level>before;
};
export const upgradeStat=(player:Player,stat:StatKey)=>{
  player.statPoints=availableStatPoints(player.level,player.stats);
  if(!player.canUpgrade(stat))return false;
  const oldMax=player.maxHealth;player.stats[stat]++;player.refreshDerived();
  if(stat==='maxHealth')player.health+=player.maxHealth-oldMax;
  return true;
};
export const upgradeClass=(player:Player,next:TankClass)=>{
  if(!eligibleClasses(player.tankClass,player.level).includes(next))return false;
  player.tankClass=next;player.lastFireAt=0;return true;
};
export const bodyDamage=(player:Player)=>12*statMultiplier('bodyDamage',player.stats.bodyDamage);
export const killReward=(victim:Player)=>Math.max(300,Math.floor(victim.score*.28+victim.level*35));
export const damageXp=(damage:number)=>Math.max(1,Math.floor(damage*.3));
export const projectileDurability=(player:Player)=>GAME.bullet.penetration*statMultiplier('penetration',player.stats.penetration);
export const remainingPenetration=(durability:number,collisionCost=1)=>Math.max(0,durability-collisionCost);
export const projectileDamage=(player:Player,classScale=1,barrelScale=1)=>GAME.bullet.damage*statMultiplier('bulletDamage',player.stats.bulletDamage)*classScale*barrelScale;
