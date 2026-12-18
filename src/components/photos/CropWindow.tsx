import { useEffect, useRef, type PointerEvent } from 'react';
import { Move } from 'lucide-react';
import { cropRect, type Crop, type Format } from './compose';

const bound = (x:number) => Math.max(0, Math.min(1,x));

export function CropWindow({image, format, crop, disabled, onChange}:{
  image: HTMLImageElement; format: Format; crop: Crop; disabled:boolean;
  onChange:(change: Partial<Crop>)=>void;
}) {
  const overview=useRef<HTMLCanvasElement>(null);
  const drag=useRef<{dx:number;dy:number;id:number} | null>(null);
  const area=cropRect(image,format,crop);
  const movable=area.width<1 || area.height<1;
  useEffect(()=>{
    const canvas=overview.current;
    const ctx=canvas?.getContext('2d');
    if(!canvas||!ctx)return;
    const factor=Math.min(1,1280/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.round(image.naturalWidth*factor);
    canvas.height=Math.round(image.naturalHeight*factor);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
  },[image]);
  function move(e:PointerEvent<HTMLDivElement>,start=false){
    if (!movable || disabled) return;
    const rect=e.currentTarget.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height;
    if(start){
      e.currentTarget.setPointerCapture(e.pointerId);
      const inside=x>=area.x && x<=area.x+area.width && y>=area.y && y<=area.y+area.height;
      drag.current={dx: inside ? x-area.x : area.width/2, dy: inside ? y-area.y : area.height/2,id:e.pointerId};
      if(inside) return;
    }
    const p=drag.current;
    if (!p || p.id!==e.pointerId) return;
    onChange({
      x:area.width<1?bound((x-p.dx)/(1-area.width)):crop.x,
      y:area.height<1?bound((y-p.dy)/(1-area.height)):crop.y,
    });
  }
  return <div className="au-source">
    <div className={'au-original'+(movable?' au-movable':'')}
      style={{aspectRatio:image.naturalWidth+'/'+image.naturalHeight,width:'min(100%, '+(image.naturalWidth/image.naturalHeight*270)+'px)'}}
      role="group" tabIndex={movable && !disabled ? 0 : -1}
      aria-label={'Položaj kadra za '+(format==='mobile'?'mobitel':'računalo')}
      aria-describedby="au-crop-tip"
      onPointerDown={e=>move(e,true)} onPointerMove={e=>move(e)}
      onLostPointerCapture={()=>{drag.current=null;}}
      onKeyDown={e=>{
        if(!movable||disabled||!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key))return;
        e.preventDefault();
        const delta=e.shiftKey ? .1 : .02;
        if (area.width<1 && (e.key==='ArrowRight'||e.key==='ArrowLeft')) onChange({x:bound(crop.x+(e.key==='ArrowRight'?delta:-delta))});
        if (area.height<1 && (e.key==='ArrowDown'||e.key==='ArrowUp')) onChange({y:bound(crop.y+(e.key==='ArrowDown'?delta:-delta))});
      }}>
      <canvas ref={overview} aria-hidden="true"/>
      <span style={{left:area.x*100+'%',top:area.y*100+'%',width:area.width*100+'%',height:area.height*100+'%'}}/>
    </div>
    <p id="au-crop-tip">{movable?<><Move aria-hidden size={15}/> Pomiči okvir prstom, mišem ili strelicama.</>:'Cijela fotografija stane u ovaj kadar.'}</p>
  </div>;
}
