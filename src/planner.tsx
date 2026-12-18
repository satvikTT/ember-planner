"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, Orbit, NotebookPen, Sun, CloudCheck, CloudOff, RefreshCw, Settings2, X } from "lucide-react";
import { iso, type Data } from "./model";
import { PlanContext, useRecords, type Tab, type Modal } from "./store";
import { IconButton } from "./ui";
import Today from "./today";
import { Calendar, Year, Notes } from "./views";
import Modals from "./modals";

const tabs = [["Today",Sun],["Week",CalendarDays],["2027",Orbit],["Notes",NotebookPen]] as const;

export default function Planner({owner}:{owner:string}){
 const records=useRecords(owner);
 const {d,state,patch,sync}=records;
 const [tab,setTab]=useState<Tab>("Today");
 const [real,today]=useState("");
 const [selected,select]=useState("");
 const day=selected||real;
 const [modal,show]=useState<Modal|null>(null);
 const [toast,setToast]=useState<{text:string,undo?:Data}|null>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const notify=(text:string,undo?:Data)=>{
   setToast({text,undo});
   clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(null),5000);
 };
 useEffect(()=>{
   function update(){today(iso())}
   update();
   const int=setInterval(update,30000);window.addEventListener("focus",update);
   return ()=>{clearInterval(int);clearTimeout(timer.current);window.removeEventListener("focus",update)}
 },[]);
 function go(t:Tab,date?:string){
    if(date) select(date===real?"":date);
    else if(t==="Today")select("");
    show(null);setTab(t);window.scrollTo(0,0);
 }
 const name=d.name||"Satvik";
 const initials=name==="Satvik"?"SB":name.trim().split(/\s+/).slice(0,2).map((s:string)=>s[0]).join("").toUpperCase();
 const StatusIcon=state==="Synced"?CloudCheck:state==="Saving"||state==="Connecting"?RefreshCw:CloudOff;
 if(!real)return <div className="loading"><img src="/favicon.svg" width="48" alt="Ember"/></div>;
 return <PlanContext.Provider value={{...records,real,day,tab,go,notify,show}}>
  <div className="ambient" aria-hidden="true"/>
  <div className="shell">
   <header className="mainbar">
    <button className="brand" onClick={()=>go("Today")} aria-label="Ember home"><img alt="" width="35" height="35" src="/favicon.svg"/>Ember</button>
    <nav>{tabs.map(([t,Icon])=><button key={t} className={tab===t?"active":""} onClick={()=>go(t)} aria-current={tab===t?"page":undefined}><Icon size={17}/>{t}</button>)}</nav>
    <div className="tools">
      <button className={"sync "+(StatusIcon===CloudOff?"offline":"")} onClick={()=>{sync();show({kind:"account"})}} aria-label={"Cloud status: "+state}><StatusIcon size={18}/><span>{state}</span></button>
      <span className="divider"/>
      <IconButton label="Planner settings" onClick={()=>show({kind:"settings"})}><Settings2 size={21}/></IconButton>
      <button className="avatar" onClick={()=>show({kind:"account"})} aria-label="My account">{initials}</button>
    </div>
   </header>
   <main key={tab}>
    {tab==="Today"?<Today/>:tab==="Week"?<Calendar/>:tab==="2027"?<Year/>:<Notes/>}
   </main>
   {modal&&<Modals modal={modal}/>}
   {toast&&<div className="toast" role="status">{toast.text}{toast.undo&&<button className="text-btn" onClick={()=>{patch(toast.undo!);setToast(null)}}>Undo</button>}<IconButton label="Dismiss" onClick={()=>setToast(null)}><X size={16}/></IconButton></div>}
  </div>
 </PlanContext.Provider>
}
