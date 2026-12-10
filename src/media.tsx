import React,{useEffect,useRef,useState} from 'react'
import {Box,Point,lagoon} from './data'
// Leaflet 1.9.4 is served locally with its upstream license.
declare const L:any
export function PatchMap({point,onPick}:{point?:Point,onPick?:(p:Point)=>void}){
  const host=useRef<HTMLDivElement>(null), map=useRef<any>(null), pin=useRef<any>(null),callback=useRef(onPick)
  callback.current=onPick
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const m=L.map(host.current,{scrollWheelZoom:false,worldCopyJump:true}).setView(point||lagoon,15)
    map.current=m
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).on('tileerror',()=>setFailed(true)).addTo(m)
    m.on('click',(e:any)=>callback.current?.([e.latlng.lat,e.latlng.wrap().lng]))
    const observer=new ResizeObserver(()=>m.invalidateSize())
    observer.observe(host.current!)
    return ()=>{observer.disconnect();m.remove();pin.current=null}
  },[])
  useEffect(()=>{
    if(!point)return
    const m=map.current
    if(pin.current)pin.current.setLatLng(point)
    else pin.current=L.marker(point,{icon:L.divIcon({className:'map-marker',html:'<i></i>',iconSize:[24,24],iconAnchor:[12,23]})}).addTo(m)
    if(!m.getBounds().contains(point))m.panTo(point)
  },[point])
  return <><div className="map" aria-label="Patch location map" ref={host}/>{failed&&<small>Map tiles unavailable. {onPick?'Tap to place the pin or use your location.':'Use the coordinates below.'}</small>}<p className="coords">{point?point.map(n=>n.toFixed(5)).join(', '):'Tap the map to place a pin.'}</p></>
}
export function Photo({src,box,label,edit,change}:{src:string,box?:Box,label?:string,edit?:boolean,change?:(b:Box)=>void}){
  const start=useRef<Point|null>(null),[drag,setDrag]=useState<Box>()
  function pos(e:React.PointerEvent<HTMLDivElement>):Point{
    const r=e.currentTarget.getBoundingClientRect()
    return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]
  }
  function rect(p:Point):Box{const [x,y]=start.current!;return {x:Math.min(x,p[0]),y:Math.min(y,p[1]),w:Math.abs(x-p[0]),h:Math.abs(y-p[1])}}
  const b=drag||box
  return <div className={'photo '+(edit?'draw':'')} onPointerDown={e=>{if(edit){e.currentTarget.setPointerCapture(e.pointerId);start.current=pos(e);setDrag(rect(pos(e)))}}} onPointerMove={e=>{if(start.current)setDrag(rect(pos(e)))}} onPointerCancel={()=>{start.current=null;setDrag(undefined)}} onPointerUp={e=>{if(start.current){const r=rect(pos(e));start.current=null;setDrag(undefined);if(r.w>.008&&r.h>.008)change?.(r)}}}>
    <img src={src} draggable={false} alt={label||'Reported debris and surrounding shoreline'}/>{b&&<span className="box" style={{left:b.x*100+'%',top:b.y*100+'%',width:b.w*100+'%',height:b.h*100+'%'}}/>}
  </div>
}
export function Upload({onPhoto}:{onPhoto:(src:string)=>void}){
  const [error,setError]=useState('')
  async function read(f?:File){
    if(!f)return
    const url=URL.createObjectURL(f)
    try{
      const img=new Image();img.src=url;await img.decode()
      const scale=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas')
      c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
      c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);onPhoto(c.toDataURL('image/jpeg',.86));setError('')
    }catch{setError('This photo could not be opened. Try a JPEG, PNG or WebP image.')}finally{URL.revokeObjectURL(url)}
  }
  return <div className="actions">{['Upload photo','Take photo'].map((name,i)=><label key={name} className="file">{name}<input aria-label={name} type="file" accept="image/*" capture={i?'environment':undefined} onChange={e=>{void read(e.target.files?.[0]);e.target.value=''}}/></label>)}{error&&<p role="alert">{error}</p>}</div>
}
