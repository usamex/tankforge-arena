export interface LeaderArrowPlacement {x:number;y:number;rotation:number;inside:boolean}

export const leaderArrowPlacement=(dx:number,dy:number,width:number,height:number,isSelf:boolean,margin=78):LeaderArrowPlacement=>{
  if(isSelf)return {x:width/2,y:height/2-58,rotation:Math.PI/2,inside:true};
  const targetX=width/2+dx,targetY=height/2+dy;
  const inside=targetX>margin&&targetX<width-margin&&targetY>margin&&targetY<height-margin;
  if(inside)return {x:targetX,y:targetY-48,rotation:Math.PI/2,inside:true};
  const scale=Math.min((width/2-margin)/Math.max(1,Math.abs(dx)),(height/2-margin)/Math.max(1,Math.abs(dy)));
  return {x:width/2+dx*scale,y:height/2+dy*scale,rotation:Math.atan2(dy,dx),inside:false};
};
