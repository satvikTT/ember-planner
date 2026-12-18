"use client";
import { type ReactNode, type ButtonHTMLAttributes } from "react";
import { type LucideIcon, Check, Plus, Minus, ChevronLeft, ChevronRight } from "lucide-react";
import { range, clamp } from "./model";

export function IconButton({label,children,className="",...props}:ButtonHTMLAttributes<HTMLButtonElement>&{label:string}){
  return <button type="button" title={label} aria-label={label} className={"iconbtn "+className} {...props}>{children}</button>
}
export function Head({icon:Icon,title,children}:{icon:LucideIcon,title:string,children?:ReactNode}){
  return <div className="head"><h2><span className="badge"><Icon size={17}/></span>{title}</h2>{children&&<div className="head-right">{children}</div>}</div>
}
export function CheckButton({done,onClick,label,disabled=false}:{done:boolean,onClick:()=>void,label:string,disabled?:boolean}){
  return <button type="button" className={"check"+(done?" checked":"")} aria-label={label} aria-pressed={!!done} onClick={onClick} disabled={disabled}><span>{done&&<Check size={14} strokeWidth={3.1}/>}</span></button>
}
export function Step({name,minus,plus,lo,hi}:{name:string,minus:()=>void,plus:()=>void,lo:boolean,hi:boolean}){
 return <div className="step"><IconButton label={"Decrease "+name} onClick={minus} disabled={lo}><Minus size={17}/></IconButton><IconButton label={"Increase "+name} className="hot" onClick={plus} disabled={hi}><Plus size={17}/></IconButton></div>
}
export function PrevNext({unit,move}:{unit:string,move:(n:number)=>void}) {
 return <div className="pn"><IconButton label={"Previous "+unit} onClick={()=>move(-1)}><ChevronLeft size={17}/></IconButton><IconButton label={"Next "+unit} onClick={()=>move(1)}><ChevronRight size={17}/></IconButton></div>
}
export function Score({pct}:{pct:number}){
 return <div className="score">
  <svg viewBox="0 0 140 140" aria-hidden="true">
    <defs><linearGradient id="fire" x1="0%" x2="75%" y1="100%" y2="0%"><stop stopColor="#eb3c0c"/><stop offset=".56" stopColor="#ff7328"/><stop offset="1" stopColor="#ffb05b"/></linearGradient></defs>
    {range(60).map(i=><path key={i} transform={"rotate("+(i*6)+" 70 70)"} d={i%5?"M70 3v3":"M70 2v5"} stroke={i<.6*pct?"#ffae68":"#ffffff"} opacity={i<.6*pct?1:i%5?.28:.76} strokeWidth="1.3" strokeLinecap="round"/>)}
    <g transform="rotate(-90 70 70)" fill="none" strokeWidth="8">
    <circle cx="70" cy="70" r="54" stroke="#fff" opacity=".15"/>
    <circle cx="70" cy="70" r="54" stroke="url(#fire)" pathLength="100" strokeLinecap="round" strokeDasharray="100" strokeDashoffset={100-pct} style={{transition:"stroke-dashoffset .55s ease",filter:"drop-shadow(0px 0px 4px #ff6d1a90)"}}/>
    </g>
    <g style={{transition:"transform .55s ease",transformOrigin:"70px 70px",transform:"rotate("+pct*3.6+"deg)"}}><circle cx="70" cy="16" r="4.5" fill="#ff812f" style={{filter:"drop-shadow(0 0 5px #ff641b)"}}/><circle cx="70" cy="16" r="2" fill="#ffd7a4"/></g>
  </svg>
  <div><strong>{pct}<small>%</small></strong><span>Day score</span></div>
 </div>
}
export function Glass({amount}:{amount:number}){
 const level=79-clamp(amount,1)*68;
 return <svg className="glass" viewBox="0 0 70 91" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="shade"><stop stopColor="#fff" stopOpacity=".52"/><stop offset=".09" stopColor="#fff" stopOpacity=".15"/><stop offset=".3" stopColor="white" stopOpacity=".03"/><stop offset=".68" stopColor="white" stopOpacity=".04"/><stop offset=".96" stopColor="white" stopOpacity=".26"/><stop offset="1" stopColor="#fff" stopOpacity=".61"/></linearGradient>
    <linearGradient id="liquid" x2="0%" y2="100%"><stop stopColor="#ffb45b"/><stop offset=".34" stopColor="#ff7724"/><stop offset="1" stopColor="#f0440d"/></linearGradient>
    <clipPath id="cup"><path d="M8 9H62L56 75Q55 83 35 83T14 75Z"/></clipPath>
  </defs>
  <path d="M5 8C5 1 65 1 65 8L59 77C58 89 12 89 11 77Z" fill="url(#shade)" stroke="#ffffff88" strokeWidth="1.2"/>
  <g clipPath="url(#cup)">
    <g style={{transition:"transform .6s",transform:"translateY("+level+"px)"}}>
     <path d="M5 0 Q18 4 35 -1T65 -1V83H5Z" fill="url(#liquid)"/>
     <path d="M5 1C24 -6 39 8 65 0" stroke="#ffd484" strokeWidth="2"/>
    </g>
    {range(7).map(i=><path key={i} d={"M"+(47-i*.68)+" "+(69-i*8)+"h"+(i%2?5:8)} stroke="#ffffff65" strokeWidth="1.1" strokeLinecap="round"/>)}
  </g>
  <ellipse cx="35" cy="8" rx="30" ry="4.7" stroke="#ffffffa0" strokeWidth="1.3" fill="#ffffff09"/>
  <path d="M11 15L15 59" stroke="#fff9" strokeWidth="2.7" strokeLinecap="round"/><path d="M13 77Q15 84 35 84T57 77" stroke="#ff945290" strokeWidth="1.6"/>
 </svg>
}
export function Activity({pct,children}:{pct:number,children:ReactNode}){
 return <div className="activity">
  <svg viewBox="0 0 104 104" fill="none" aria-hidden="true">
    {range(40).map(i=><line x1="52" x2="52" y1="4" y2={i%5?"10":"13"} transform={"rotate("+(i*9)+" 52 52)"} key={i} strokeWidth="2.7" strokeLinecap="round" stroke={i<Math.ceil(pct*.4)?"#ff773a":"#ffffff33"}/>)}
    <circle cx="52" cy="52" r="34" stroke="#ffffff0e" strokeWidth="3"/>
    <circle cx="52" cy="52" r="34" pathLength="100" strokeDasharray="100" strokeDashoffset={100-pct} strokeWidth="3" stroke="#ff8a4b" transform="rotate(-90 52 52)" style={{transition:"stroke-dashoffset .5s"}}/>
  </svg>
  <div>{children}</div>
 </div>
}
export function Face({level}:{level:number}){
 const y=level<=2?24:level===3?22:21, bottom=level===1?13:level===2?18:level===3?22:level===4?27:31;
 return <svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
 <circle cx="18" cy="18" r="15.3"/>{[12.7,23.3].map(x=>level===5?<path key={x} d={"M"+(x-2)+" 15q2 -4 4 0"}/>:<path key={x} d={"M"+x+" 13v2"}/>)}
 <path d={"M"+(level===3?13:11)+" "+y+" Q18 "+bottom+" "+(level===3?23:25)+" "+y}/>
 </svg>
}
