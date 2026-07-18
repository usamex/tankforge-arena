import { describe,expect,it } from 'vitest';
import type { ProjectileView,WorldSnapshot } from '@tankforge/shared';
import { interpolateSnapshots,interpolationAlpha } from './Interpolation.js';

const snapshot=(serverTime:number,projectiles:ProjectileView[]=[]):WorldSnapshot=>({tick:1,serverTime,selfId:'self',players:[],projectiles,shapes:[],particles:[],leader:null,leaderboard:[],teamScores:{red:0,blue:0},arena:{width:1000,height:1000}});
describe('snapshot interpolation',()=>{
  it('advances smoothly across the older-to-newer interval after the render delay',()=>{expect(interpolationAlpha(1000,1100,1070,70)).toBe(0);expect(interpolationAlpha(1000,1100,1120,70)).toBe(.5);expect(interpolationAlpha(1000,1100,1170,70)).toBe(1);});
  it('synthesizes a prior position so a newly spawned bullet moves immediately',()=>{const bullet:ProjectileView={id:'b',position:{x:100,y:50},velocity:{x:100,y:0},radius:5,team:'none',ownerId:'self',kind:'bullet',angle:0,health:1,spawnedAt:1000};const result=interpolateSnapshots(snapshot(1000),snapshot(1100,[bullet]),.5,'self');expect(result.projectiles[0]?.position).toEqual({x:95,y:50});});
});
