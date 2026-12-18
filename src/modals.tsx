"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X, Trash2, CloudCheck, Download, Plus, Pin, ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { usePlan, type Modal } from "./store";
import { IconButton, Score } from "./ui";
import { asDate, iso, uid, fmt, type Data, pad, days, months, range, shift, span, weekday, habits, streak, status, goal, labels, units, max, meters, type Item, type Habit, type Goal, type Note, type Metric } from "./model";

function Actions({erase,remove="Delete",label="Save",disabled=false}:{erase?:()=>void,remove?:string,label?:string,disabled?:boolean}){
 const {show}=usePlan();
 return <div className="actions">{erase&&<button type="button" className="danger" onClick={erase}><Trash2 size={16}/>{remove}</button>}
 <button className="btn" type="button" onClick={()=>show(null)}>Cancel</button><button className="btn accent" disabled={disabled}>{label}</button></div>
}
const dateLimits={min:"1900-01-01",max:"2199-12-31"};
function EventEditor({event,day,create}:Extract<Modal,{kind:"event"}>){
 const {d,show,patch,notify}=usePlan();
 const repeat=!!event.days.length&&!create;
 const [series,setSeries]=useState(!repeat);
 const [item,set]=useState<Item>({...event,...(repeat?{days:[],date:day}:{})});
 const {date,time,title,duration}=item;
 const ek="event:"+event.id,skip="skip:"+day+":"+event.id;
 const update=(updates:Partial<Item>)=>set(prev=>({...prev,...updates}));
 const old=d[ek] as Item|undefined;
 function save(){
   const single=repeat&&!series;
   const id=single?uid():event.id;
   const next:Item={id,title:title.trim(),date,time:date?time:"",duration:duration||60,days:date&&series?item.days:[]};
   const changes:Data={["event:"+id]:next};
   if(single) changes[skip]=true;
   const prevKey="done:"+(old?.date?day:"inbox")+":"+event.id;
   const newKey="done:"+(next.date||"inbox")+":"+id;
   if(!create&&d[prevKey]&&prevKey!==newKey&&(!repeat||single)) {
     changes[prevKey]=null;changes[newKey]=true;
   }
   patch(changes);show(null);
   notify(!next.date?"Saved to your list":next.days.length?"Repeating plan saved":"Saved for "+fmt(next.date));
 }
 function erase(){
   const single=repeat&&!series;
   patch(single?{[skip]:true}:{[ek]:null});
   show(null);notify(single?"Removed for "+fmt(day):repeat?"Series deleted":"Task deleted",single?{[skip]:null}:{[ek]:old});
 }
 return <form onSubmit={e=>{e.preventDefault();if(title.trim())save()}}>
   {repeat&&<div className="seg">
    <button type="button" aria-pressed={!series} onClick={()=>{setSeries(false);update({date:day,days:[]})}}>This day</button>
    <button type="button" aria-pressed={series} onClick={()=>{setSeries(true);update({date:event.date,days:event.days})}}>Whole series</button>
   </div>}
   <label>Task<input autoFocus required maxLength={250} value={title} placeholder="What do you want to do?" onChange={e=>update({title:e.target.value})}/></label>
   <div className="formgrid">
    <label>{series&&item.days.length?"Start date":"Date"}<input type="date" {...dateLimits} value={date} onChange={e=>update({date:e.target.value})}/></label>
    <label>Time<input type="time" disabled={!date} value={time} onChange={e=>update({time:e.target.value})}/></label>
   </div>
   {date&&time&&<label>Duration in minutes<input type="number" inputMode="numeric" min={5} max={1440} required value={duration||""} onChange={e=>update({duration:+e.target.value})}/></label>}
   {series&&date&&<div className="repeat-opts">
     <div className="between"><span>Repeat on</span><button className="text-btn" type="button" onClick={()=>update({days:item.days.length?[]:range(7)})}>{item.days.length?"Clear":"Every day"}</button></div>
     <div>{days.map((name,i)=><button key={name} type="button" aria-label={name} aria-pressed={item.days.includes(i)} onClick={()=>update({days:item.days.includes(i)?item.days.filter(v=>v!==i):[...item.days,i]})}>{name.slice(0,2)}</button>)}</div>
   </div>}
   <p className="sub">{!date?"This will go in The list.":repeat&&series?"Changes apply to the full series, including past dates.":item.days.length?"Repeats each week starting on or after "+fmt(date)+".":"Leave the time blank for an all-day task."}</p>
   {date&&(!repeat||!series)&&<button type="button" className="text-btn" onClick={()=>update({date:"",time:"",days:[]})}>Keep unscheduled</button>}
   <Actions erase={!create?erase:undefined} remove={repeat?(series?"Delete series":"Skip day"):"Delete"} label={create?"Add":"Save"} disabled={!title.trim()}/>
 </form>
}
function GoalOrHabit({kind,original}:{kind:"goal"|"habit",original?:Goal|Habit}){
 const {show,patch,notify,day}=usePlan();
 const [title,set]=useState(original?.title||"");
 const [start,when]=useState(original&&"start" in original?original.start:day);
 function save(){
   const id=original?.id||uid();
   const next={...(original||(kind==="goal"?{year:2027,done:false}:{})),...(kind==="habit"?{start}:{}),id,title:title.trim()};
   patch({[kind+":"+id]:next});show(null);
 }
 function erase(){
   const key=kind+":"+original!.id;
   patch({[key]:kind==="habit"?{...original,end:shift(day,-1)}:null});
   show(null);notify(kind==="habit"?"Habit archived from "+fmt(day):"Goal deleted",{[key]:original});
 }
 return <form onSubmit={e=>{e.preventDefault();if(title.trim())save()}}>
  <label>{kind==="habit"?"Daily habit":"2027 goal"}<input autoFocus value={title} maxLength={150} required onChange={e=>set(e.target.value)} placeholder={kind==="habit"?"Read 10 pages":"What do you want to achieve?"}/></label>
  {kind==="habit"&&<label>Start date<input type="date" {...dateLimits} required value={start} onChange={e=>when(e.target.value)}/></label>}
  {original&&kind==="habit"&&<p className="sub">Archiving keeps earlier check-ins and ends this habit from {fmt(day)}.</p>}
  <Actions disabled={!title.trim()} label={original?"Save":"Add"} erase={original?erase:undefined} remove={kind==="habit"?"Archive":"Delete"}/>
 </form>
}
function NoteEditor({note}:{note?:Note}){
 const {show,patch,notify}=usePlan();
 const [title,setTitle]=useState(note?.title||""),[body,set]=useState(note?.body||""),[pin,setPin]=useState(!!note?.pin);
 function save(){
   if(!title.trim()&&!body.trim())return;
   const id=note?.id||uid();
   patch({["note:"+id]:{id,title:title.trim(),body,pin,updated:new Date().toISOString()}});
   show(null);
 }
 function erase(){
  const key="note:"+note!.id;
  patch({[key]:null});show(null);notify("Note deleted",{[key]:note});
 }
 return <form onSubmit={e=>{e.preventDefault();save()}}>
  <label>Title<input autoFocus maxLength={150} value={title} placeholder="Untitled" onChange={e=>setTitle(e.target.value)}/></label>
  <textarea aria-label="Note body" className="notebody" value={body} maxLength={16000} onChange={e=>set(e.target.value)} placeholder="Write your note…"/>
  <button className="btn pin-btn" type="button" aria-pressed={pin} onClick={()=>setPin(!pin)}><Pin size={15}/>{pin?"Pinned":"Pin note"}</button>
  <Actions erase={note?erase:undefined} disabled={!title.trim()&&!body.trim()}/>
 </form>
}
function TrackerEditor({metric:m,day}:{metric:Metric,day:string}){
 const {show,d,patch}=usePlan(),key=m+":"+day;
 const [value,set]=useState(String(d[key]??"")),[target,setTarget]=useState(String(goal(d,m))),[book,setBook]=useState(d.book||"");
 return <form onSubmit={e=>{e.preventDefault();patch({[key]:value===""?null:+value,["target:"+m]:+target,...(m==="read"?{book:book.trim()}:{})});show(null)}}>
   {m==="read"&&<label>Current book<input value={book} placeholder="Book title" maxLength={150} onChange={e=>setBook(e.target.value)}/></label>}
   <label>{fmt(day,{dateStyle:"medium"})} · {units[m]}<input autoFocus type="number" inputMode={m==="sleep"?"decimal":"numeric"} min={0} max={max[m]} step={m==="sleep"?"0.01":1} placeholder="Not logged" value={value} onChange={e=>set(e.target.value)}/></label>
   <label>Daily goal in {units[m]}<input required type="number" inputMode={m==="sleep"?"decimal":"numeric"} min={1} max={max[m]} step={m==="sleep"?"0.01":1} value={target} onChange={e=>setTarget(e.target.value)}/></label>
   <p className="sub">The daily goal applies to all dates.{m==="sleep"?" For 7 hours 30 minutes, enter 7.5.":""}</p>
   <Actions/>
 </form>
}
function Settings(){
 const {d,patch,show}=usePlan();
 const [name,setName]=useState(d.name??"Satvik"),[hide,setHide]=useState(!!d.hideRoutine);
 const [value,set]=useState<Data>(Object.fromEntries(meters.map(m=>[m,String(goal(d,m))])));
 return <form onSubmit={e=>{e.preventDefault();patch({name:name.trim()||"Satvik",hideRoutine:hide,...Object.fromEntries(meters.map(m=>["target:"+m,+value[m]]))});show(null)}}>
   <label>Display name<input value={name} onChange={e=>setName(e.target.value)} maxLength={36}/></label>
   <div className="formgrid">{meters.map(m=><label key={m}>{labels[m]} · {units[m]}<input type="number" required inputMode={m==="sleep"?"decimal":"numeric"} min={1} step={m==="sleep"?"0.01":1} max={max[m]} value={value[m]} onChange={e=>set({...value,[m]:e.target.value})}/></label>)}</div>
   <label className="toggle"><input type="checkbox" checked={!hide} onChange={()=>setHide(!hide)}/>Show starter schedule</label>
   <p className="sub">Toggle the five starter blocks together, or tap any task or habit on the dashboard to edit it individually.</p>
   <Actions/>
 </form>
}
function Picker(){
 const {day,real,go,tab}=usePlan();
 const [date,set]=useState(day.slice(0,7)+"-01");
 const y=+date.slice(0,4),m=+date.slice(5,7);
 const open=(s:string)=>go(tab==="Week"?"Week":"Today",s);
 const daysInMonth=new Date(y,m,0).getDate();
 const change=(n:number)=>set(iso(new Date(y,m-1+n,1)));
 return <div className="picker">
   <div className="between"><IconButton label="Previous month" onClick={()=>change(-1)}><ChevronLeft/></IconButton>
    <select aria-label="Month" value={m} onChange={e=>set(y+"-"+pad(+e.target.value)+"-01")}>{months.map((name,i)=><option value={i+1} key={name}>{name}</option>)}</select>
    <select aria-label="Year" value={y} onChange={e=>set(e.target.value+date.slice(4))}>{range(300).map(i=><option key={i}>{1900+i}</option>)}</select>
    <IconButton label="Next month" onClick={()=>change(1)}><ChevronRight/></IconButton>
   </div>
   <div className="pickdays">
    {days.map(v=><small key={v}>{v.slice(0,2)}</small>)}{range(weekday(date)).map(i=><span key={i}/>)}
    {span(date,daysInMonth).map(s=><button key={s} aria-label={fmt(s,{dateStyle:"full"})} className={s===day?"selected":s===real?"real":""} onClick={()=>open(s)}>{+s.slice(8)}</button>)}
   </div>
   <div className="between"><button className="btn" onClick={()=>open(real)}>Today</button><button className="btn accent" onClick={()=>open("2027-01-01")}>Start of 2027</button></div>
 </div>
}
function Breakdown(){
 const {d,day}=usePlan();
 const {pct,parts,total,count}=status(d,day);
 return <div className="breakdown">
   <Score pct={pct}/>
   <p>{count} of {total} completed on {fmt(day)}</p>
   {parts.map(p=><div className="between" key={p.name}>{p.name}<strong>{p.n} / {p.total}</strong></div>)}
   <p className="sub">Each task, filled priority, habit and daily target counts once. Your mood, energy and journal stay outside the score.</p>
 </div>
}

function Contents({modal:m}:{modal:Modal}){
 const {d,state,real,day,sync,patch,go}=usePlan();
 function download(){
   const data=URL.createObjectURL(new Blob([JSON.stringify({version:1,exported:new Date(),records:d},null,2)],{type:"application/json"}));
   const a=document.createElement("a");a.href=data;a.download="Ember-"+real+".json";a.click();setTimeout(()=>URL.revokeObjectURL(data),2000);
 }
 switch(m.kind){
   case "event":return <EventEditor {...m}/>;
   case "metric":return <TrackerEditor {...m}/>;
   case "habit":return <GoalOrHabit kind="habit" original={m.habit}/>;
   case "goal":return <GoalOrHabit kind="goal" original={m.goal}/>;
   case "journal":return <div className="help">
     <textarea className="notebody" aria-label="Daily journal" placeholder="What’s worth remembering?" value={d["line:"+m.day]||""} maxLength={2000} onChange={e=>patch({["line:"+m.day]:e.target.value})}/>
     <div className="between journal-foot"><span className="sub">{state}</span><button className="btn" onClick={()=>go("Today",m.day)}>Open day</button></div>
   </div>;
   case "note":return <NoteEditor note={m.note}/>;
   case "date":return <Picker/>;
   case "settings":return <Settings/>;
   case "score":return <Breakdown/>;
   case "account":return <div className="help">
    <h3>{d.name||"Satvik"} · {state}</h3>
    {state==="Demo"?<p>Sample data only. Reload to reset.</p>:<><p>Use the same Google account on each device. Wait for Synced before closing this page.</p><button className="btn" onClick={()=>window.firebase.auth().signOut()}>Sign out</button></>}
    {state!=="Demo"&&state!=="Synced"&&<p>Keep this page open until you see Synced. Pending changes retry when the connection returns.</p>}
    <div className="button-row">{state==="Sign in"?<a className="btn accent" target="_top" href="/">Sign in</a>:<button className="btn accent" onClick={()=>sync()}><CloudCheck size={16}/>{state==="Demo"?"Reset demo":"Sync now"}</button>}
    <button className="btn" onClick={download}><Download size={16}/>Export data</button></div>
   </div>;
   case "capture":return <div className="help">
     <p>Enter one task per line. Select <b>Sort it</b> or press Ctrl / ⌘ + Enter.</p>
     <div className="examples"><b>Buy notebooks</b><span>Goes to The list</span><b>Call home 6pm</b><span>Scheduled for the selected day</span><b>Gym every Mon Wed Fri 7am</b><span>Repeats on these weekdays</span><b>Read paper Jan 20 10:30 for 45 min</b><span>Creates a 45-minute block</span></div>
     <p>Use “today” or “tomorrow” relative to the current date. You can also use 2027-01-20. Tap a task to adjust it.</p>
   </div>;
   case "streaks":return <div className="help">
    <p>Consecutive days through {fmt(day)}. Your streak stays active until today ends.</p>
    {habits(d,day).map(h=><div className="between streakrow" key={h.id}><span>{h.title}</span><b><Flame size={16}/> {streak(d,h,day,real)}d</b></div>)}
   </div>
 }
 return null;
}
export default function Modals({modal:m}:{modal:Modal}){
 const {show}=usePlan();
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const dialog=ref.current!;dialog.showModal();
  const before=document.body.style.overflow;document.body.style.overflow="hidden";
  return ()=>{document.body.style.overflow=before;dialog.close()}
 },[]);
 const title=m.kind==="journal"?fmt(m.day,{dateStyle:"long"}):m.kind==="event"?(m.create?"Add to plan":"Edit task"):m.kind==="metric"?labels[m.metric]:m.kind==="habit"?(m.habit?"Edit habit":"New habit"):m.kind==="goal"?(m.goal?"Edit goal":"New goal"):m.kind==="note"?(m.note?"Edit note":"New note"):({date:"Choose a date",score:"Day score",settings:"Planner settings",capture:"Quick capture",account:"Your planner",streaks:"Habit streaks"}[m.kind]);
 return <dialog className="modal" aria-labelledby="modal-title" ref={ref} onCancel={()=>show(null)} onClick={e=>{if(e.target===e.currentTarget&&!(["note","event","goal","habit"].includes(m.kind)))show(null)}}>
   <div className="modal-in">
    <div className="modal-header"><h2 id="modal-title">{title}</h2><IconButton label="Close" onClick={()=>show(null)}><X size={20}/></IconButton></div>
    <Contents modal={m}/>
   </div>
 </dialog>
}
