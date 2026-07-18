import { normalize,type InputIntent,type Vec2 } from '@tankforge/shared';

export class InputManager {
  private keys=new Set<string>();private mouse={x:0,y:0};private firing=false;autoFire=false;private seq=0;
  constructor(private readonly canvas:HTMLCanvasElement,private readonly worldCursor:()=>Vec2,private readonly send:(input:InputIntent)=>void,private readonly upgrade:(index:number)=>void,private readonly toggleTree:()=>void){
    window.addEventListener('keydown',this.keyDown);window.addEventListener('keyup',this.keyUp);canvas.addEventListener('pointermove',this.pointerMove);canvas.addEventListener('pointerdown',this.pointerDown);window.addEventListener('pointerup',this.pointerUp);canvas.addEventListener('contextmenu',e=>e.preventDefault());
  }
  tick(){const x=Number(this.keys.has('d')||this.keys.has('arrowright'))-Number(this.keys.has('a')||this.keys.has('arrowleft')),y=Number(this.keys.has('s')||this.keys.has('arrowdown'))-Number(this.keys.has('w')||this.keys.has('arrowup')),movement=normalize({x,y}),cursor=this.worldCursor(),aim=Math.atan2(this.mouse.y-this.canvas.clientHeight/2,this.mouse.x-this.canvas.clientWidth/2);this.send({seq:++this.seq,movement,aim,cursor,firing:this.firing,autoFire:this.autoFire,clientTime:performance.now()});}
  dispose(){window.removeEventListener('keydown',this.keyDown);window.removeEventListener('keyup',this.keyUp);this.canvas.removeEventListener('pointermove',this.pointerMove);this.canvas.removeEventListener('pointerdown',this.pointerDown);window.removeEventListener('pointerup',this.pointerUp);}
  get pointer(){return this.mouse;}
  private keyDown=(e:KeyboardEvent)=>{if(e.repeat)return;const k=e.key.toLowerCase();this.keys.add(k);if(k==='e')this.autoFire=!this.autoFire;if(k==='y')this.toggleTree();const n=Number(e.key);if(n>=1&&n<=8)this.upgrade(n-1);};
  private keyUp=(e:KeyboardEvent)=>this.keys.delete(e.key.toLowerCase());
  private pointerMove=(e:PointerEvent)=>{const r=this.canvas.getBoundingClientRect();this.mouse={x:e.clientX-r.left,y:e.clientY-r.top};};
  private pointerDown=(e:PointerEvent)=>{if(e.button===0)this.firing=true;};private pointerUp=(e:PointerEvent)=>{if(e.button===0)this.firing=false;};
}
