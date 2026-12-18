"use client";
import { useRef, useEffect, useState, useMemo } from "react";
import { CalendarDays, Check, Plus, ChevronDown, CalendarRange, Target, Orbit, NotebookPen, PenLine, ChartNoAxesCombined, Search, Pin, Pencil, BookOpen, Clock3, Footprints } from "lucide-react";
import { usePlan } from "./store";
import { CheckButton, IconButton, Head, PrevNext } from "./ui";
import { type Item, type Data, type Goal, type Note, type Habit, iso, shift, range, events, dayEvents, goal, fmt, pad, span, uid, months, days, weekday, monday, minute, clock, hhmm, status, once, rows } from "./model";

function position(items:Item[]){
 const active:{end:number,lane:number}[]=[];
 const lanes:{lane:number,count:number,group:number}[]=[];
 let group=-1,count=0;
 for(const item of items){
   const start=minute(item.time);
   const used=active.filter(v=>v.end>start).map(v=>v.lane);
   if(!used.length){group++;count=0}
   let lane=0;while(used.includes(lane))lane++;
   count=Math.max(count,lane+1);
   active.push({end:start+Math.max(item.duration,46),lane});
   lanes.push({lane,count,group});
   for(let i=lanes.length-1;i>=0&&lanes[i].group===group;i--)lanes[i].count=count;
 }
 return lanes;
}
export function Calendar(){
 const {d,show,go,day,real,patch,notify}=usePlan();
 const first=monday(day),week=span(first,7);
 const blocks=week.map(s=>dayEvents(d,s));
 const firstH=Math.min(6,...blocks.flat().filter(e=>e.time).map(e=>Math.floor(minute(e.time)/60)));
 const lastH=Math.min(24,Math.max(23,...blocks.flat().filter(e=>e.time).map(e=>Math.ceil((minute(e.time)+e.duration)/60))));
 const hours=range(lastH-firstH).map(h=>firstH+h);
 const viewport=useRef<HTMLDivElement>(null);
 const [drag,setDrag]=useState<{item:Item,day:string}|null>(null),[over,setOver]=useState("");
 const count=blocks.reduce((n,col,i)=>n+col.filter(e=>d["done:"+week[i]+":"+e.id]).length,0);
 const total=blocks.flat().length;
 useEffect(()=>{
   const wrap=viewport.current;
   if(!wrap)return;
   const sidebar=wrap.querySelector(".hours")?.clientWidth||55;
   wrap.scrollLeft=Math.max(0,(wrap.scrollWidth-sidebar)/7*(weekday(day)+.5)-(wrap.clientWidth-sidebar)/2);
 },[day]);
 function drop(to:string,time:string){
   setOver("");if(!drag)return;
   const {item,day:from}=drag;
   const series=!!item.days.length;
   const id=series?uid():item.id,key="event:"+id;
   const update:Data={[key]:{...item,id,date:to,time,days:[]}};
   if(series)update["skip:"+from+":"+item.id]=true;
   if(d["done:"+from+":"+item.id]){update["done:"+from+":"+item.id]=null;update["done:"+to+":"+id]=true}
   const undo=Object.fromEntries(Object.keys(update).map(k=>[k,d[k]??null]));
   patch(update);setDrag(null);notify("Moved to "+fmt(to)+" · "+clock(time),undo);
 }
 const yearChange=week[0].slice(0,4)!==week[6].slice(0,4);
 return <div className="week">
  <div className="pagehead">
    <button onClick={()=>show({kind:"date"})} className="weekrange">{fmt(first,{month:"short",day:"numeric",year:yearChange?"numeric":undefined})} – {fmt(week[6],{day:"numeric",month:"short",year:"numeric"})} <ChevronDown size={19}/></button>
    <div className="button-row"><PrevNext unit="week" move={n=>go("Week",shift(day,n*7))}/><button className="btn" onClick={()=>go("Week",real)}>This week</button><button className="btn accent" onClick={()=>show({kind:"event",event:once(day),day,create:true})}><Plus size={17}/>Add task</button></div>
  </div>
  <section className="card weekcard">
    <div className="weekscroll" ref={viewport}>
     <div className="weekinner">
      <div className="weekgrid weekheading"><div><CalendarDays size={20}/></div>
       {week.map((s,i)=><button key={s} className={s===real?"is-today":s===day?"is-picked":""} onClick={()=>go("Today",s)} title={"Open "+fmt(s)}>{days[i]} <b>{+s.slice(8)}</b></button>)}
      </div>
      {blocks.some(col=>col.some(x=>!x.time))&&<div className="weekgrid allday">
       <small>All day</small>{blocks.map((col,i)=><div key={i}>{col.filter(e=>!e.time).map(e=><button key={e.id} className={d["done:"+week[i]+":"+e.id]?"strike":""} onClick={()=>show({kind:"event",event:e,day:week[i]})}>{e.title}</button>)}</div>)}
      </div>}
      <div className="weekgrid timeline">
       <div className="hours">{hours.map(h=><small key={h}>{h%12||12} {h<12?"am":"pm"}</small>)}</div>
       {blocks.map((col,i)=>{
         const items=col.filter(e=>e.time);
         const pos=position(items),date=week[i];
         return <div key={date} className={"daycol"+(date===real?" current":"")}>
           {hours.map(h=>{
             const time=hhmm(h*60);
             return <button className={"cell"+(over===date+time?" over":"")} key={h} aria-label={"Add task "+fmt(date)+" "+clock(time)}
                onDragOver={e=>{if(drag){e.preventDefault();setOver(date+time)}}} onDrop={e=>{e.preventDefault();drop(date,time)}}
                onClick={()=>show({kind:"event",event:once(date,time),day:date,create:true})}><Plus size={17}/></button>
           })}
           {items.map((e,j)=>{
             const done=d["done:"+date+":"+e.id];
             const {lane,count}=pos[j];
             return <button key={e.id} className={"block "+(e.duration<54?"short ":"")+(e.days.length?"recurring ":"")+(done?"finished":"")}
               style={{top:(minute(e.time)-firstH*60)/(hours.length*60)*100+"%",height:"max(32px,calc("+Math.min(e.duration,lastH*60-minute(e.time))/(hours.length*60)*100+"% - 3px))",width:"calc("+(100/count)+"% - 5px)",left:"calc("+(lane*100/count)+"% + 2px)"}}
               title={e.title+" · "+clock(e.time)+" · "+e.duration+" min"}
               draggable onDragStart={ev=>{ev.dataTransfer.setData("text/plain",e.id);ev.dataTransfer.effectAllowed="move";setDrag({item:e,day:date})}} onDragEnd={()=>{setDrag(null);setOver("")}}
               onClick={()=>show({kind:"event",event:e,day:date})}>
                <b>{done&&<Check size={12}/>}{e.title}</b>{e.duration>=54&&<small>{clock(e.time)}</small>}
             </button>
           })}
         </div>
       })}
      </div>
     </div>
    </div>
  </section>
  <section className="card week-summary">
   <Head icon={CalendarRange} title="Week in review"><span className="count">{count} / {total} tasks</span></Head>
   <div className="weekdays">{week.map((s,i)=>{
      const progress=status(d,s);
      return <button key={s} onClick={()=>go("Today",s)}><span>{days[i]}</span><strong>{progress.pct}%</strong><div className="track"><i style={{width:progress.pct+"%"}}/></div></button>
   })}</div>
  </section>
 </div>
}

const areas=["Body","Mind","Work","Money","Love","Family","Fun","Growth"];
function Radar(){
 const {d,patch}=usePlan();
 const values=areas.map(a=>d["rating:2027:"+a]??5);
 const point=(i:number,r:number)=>[175+Math.sin(i*Math.PI/4)*r,149-Math.cos(i*Math.PI/4)*r];
 const pts=(f:(i:number)=>number)=>range(8).map(i=>point(i,f(i)).join(",")).join(" ");
 return <section className="card radarcard">
  <Head icon={Orbit} title="Life balance"><span className="count">{(values.reduce((v,n)=>v+n,0)/8).toFixed(1)} / 10</span></Head>
  <div className="radarbody">
   <div>
    <p className="sub">Rate each area from 0 to 10. Start at the midpoint and adjust.</p>
    <div className="sliders">{areas.map((name,i)=><label key={name}>
      <span>{name}<b>{values[i]}</b></span>
      <input type="range" min={0} max={10} step={1} aria-label={name} value={values[i]} style={{background:"linear-gradient(to right, var(--orange) "+values[i]*10+"%,#ffffff1f 0)"}} onChange={e=>patch({["rating:2027:"+name]:+e.target.value})}/>
    </label>)}</div>
   </div>
   <svg viewBox="0 0 350 300" className="radar" role="img" aria-label="Life balance radar chart">
    {range(5).map(i=><polygon key={i} points={pts(()=>(i+1)*21)} fill="none" stroke="#ffffff20"/>)}
    {range(8).map(i=><path key={i} d={"M175 149L"+point(i,105).join(" ")} stroke="#ffffff18"/>)}
    <polygon points={pts(i=>10.5*values[i])} fill="#ff641d55" stroke="#ff793d" strokeWidth="2"/>
    {areas.map((a,i)=><g key={a}><circle cx={point(i,values[i]*10.5)[0]} cy={point(i,values[i]*10.5)[1]} r="3.6" fill="#ffe6d3"/><text x={point(i,134)[0]} y={point(i,134)[1]+5} textAnchor="middle" fill="#f4dcd3" fontSize="14">{a}</text></g>)}
   </svg>
  </div>
 </section>
}
function Simulator(){
 const {d,patch}=usePlan();
 const n=d["pace:days"]??5,h=d["pace:minutes"]??60,p=d["pace:pages"]??goal(d,"read");
 const daily=d["pace:move"]??goal(d,"move");
 const total=52*n+(n===7?1:0);
 const mins=(a:number)=>Math.round(a*total/60).toLocaleString("en-IN");
 return <section className="card simulator">
  <Head icon={ChartNoAxesCombined} title="2027 simulator"><span className="count">{total} days</span></Head>
  <div className="pace">
   {([["days","Days a week",n,1,7,1],["minutes","Focus minutes",h,0,360,5],["pages","Pages per day",p,0,150,1],["move","Active minutes",daily,0,180,5]] as const).map(([key,name,num,min,max,step])=><label key={key}><span>{name}<b>{num}</b></span><input aria-label={name} type="range" min={min} max={Math.max(max,num)} step={step} value={num} style={{background:"linear-gradient(to right, var(--orange) "+(num-min)/(Math.max(max,num)-min)*100+"%,#ffffff1f 0)"}} onChange={e=>patch({["pace:"+key]:+e.target.value})}/></label>)}
  </div>
  <div className="outcomes"><div><Clock3/>{mins(h)}<small>focus hours</small></div><div><BookOpen/>{(total*p).toLocaleString("en-IN")}<small>pages</small></div><div><Footprints/>{mins(daily)}<small>active hours</small></div></div>
  <p className="sub">Projected over 2027 at this pace. Adjusting these sliders leaves your daily targets unchanged.</p>
 </section>
}
function YearGrid(){
 const {d,real,go}=usePlan();
 const year=useMemo(()=>{
    const es=events(d),hs=rows<Habit>(d,"habit");
    return span("2027-01-01",365).map(s=>{
      const data=status(d,s,es,hs);
      return {s,pct:data.pct};
    });
 },[d]);
 const jump=weekday("2027-01-01");
 return <section className="card heat">
   <Head icon={CalendarDays} title="2027 at a glance"><span className="count">Daily scores</span></Head>
   <div className="heatscroll">
    <div className="heatwrap">
     <div className="monthlabels">{months.map((name,i)=><button key={name} onClick={()=>go("Today","2027-"+pad(i+1)+"-01")}>{name.slice(0,3)}</button>)}</div>
     <div className="heatgrid">
       {range(jump).map(i=><i key={i}/>)}
       {year.map(({s,pct})=><button title={fmt(s,{dateStyle:"medium"})+" · "+pct+"%"} key={s} onClick={()=>go("Today",s)} className={s===real?"is-today":""} style={pct?{background:"rgba(255,112,45,"+(.22+pct*.0078)+")"}:{}} aria-label={fmt(s,{dateStyle:"full"})+", "+pct+"%"}/>)}
     </div>
    </div>
   </div>
   <div className="heatfoot"><span>Tap a day to open its plan.</span><div>0%{range(5).map(i=><i key={i} style={{background:i?"rgba(255,112,45,"+(.2+i*.2)+")":"#ffffff1a"}}/>)}100%</div></div>
 </section>
}
export function Year(){
 const {d,show,patch,go}=usePlan(),goals=rows<Goal>(d,"goal").filter(g=>g.year===2027);
 const add=()=>show({kind:"goal"});
 return <div className="full-year">
  <section className="card year-intro">
    <div><h1>20<span>27</span></h1><button className="btn" onClick={()=>go("Today","2027-01-01")}><CalendarDays size={16}/>Plan January</button></div>
    <div className="year-text"><label>Word of the year<input aria-label="Word of the year" value={d["word:2027"]??""} maxLength={60} placeholder="Choose your word…" onChange={e=>patch({"word:2027":e.target.value})}/></label>
    <textarea aria-label="Vision for 2027" rows={3} maxLength={2000} value={d["theme:2027"]||""} onChange={e=>patch({"theme:2027":e.target.value})} placeholder="What would make this a good year?"/></div>
  </section>
  <section className="card goals"><Head icon={Target} title="Yearly goals"><span className="count">{goals.filter(g=>g.done).length} / {goals.length}</span><IconButton label="New goal" onClick={add}><Plus size={18}/></IconButton></Head>
   <div className="goal-list">{goals.map(g=><div key={g.id} className={"list-row"+(g.done?" complete":"")}>
     <CheckButton done={g.done} label={"Complete "+g.title} onClick={()=>patch({["goal:"+g.id]:{...g,done:!g.done}})}/>
     <button className="fill" onClick={()=>show({kind:"goal",goal:g})}>{g.title}</button>
     <IconButton label={"Edit "+g.title} onClick={()=>show({kind:"goal",goal:g})}><Pencil size={15}/></IconButton>
   </div>)}</div>
   <button className="addrow" onClick={add}><Plus size={17}/>Add {goals.length?"a":"your first"} goal</button>
  </section>
  <Radar/><Simulator/><YearGrid/>
 </div>
}

export function Notes(){
 const {d,show,patch}=usePlan();
 const [query,setQuery]=useState("");
 const q=query.trim().toLowerCase();
 const list=rows<Note>(d,"note").filter(n=>(n.title+" "+n.body).toLowerCase().includes(q)).sort((a,b)=>Number(b.pin)-Number(a.pin)||b.updated.localeCompare(a.updated));
 const entries=Object.keys(d).filter(k=>k.startsWith("line:")&&d[k]?.trim()&&(d[k]+" "+fmt(k.slice(5),{dateStyle:"long"})).toLowerCase().includes(q)).sort().reverse();
 return <div className="notes">
  <div className="pagehead"><h1>Notes</h1><div className="button-row"><div className="search"><Search size={17}/><input type="search" aria-label="Search notes and journal" placeholder="Search notes…" value={query} onChange={e=>setQuery(e.target.value)}/></div><button className="btn accent" onClick={()=>show({kind:"note"})}><Plus size={17}/>New note</button></div></div>
  <div className="notesbody">
   <div className="notegrid">
    {list.map(n=><section className="card notecard" key={n.id}>
     <button className="notetext" onClick={()=>show({kind:"note",note:n})}><h3>{n.title||"Untitled"}</h3><p>{n.body}</p></button>
     <div className="between"><span className="sub">{fmt(iso(new Date(n.updated)),{dateStyle:"medium"})}</span><IconButton label={n.pin?"Unpin note":"Pin note"} aria-pressed={n.pin} onClick={()=>patch({["note:"+n.id]:{...n,pin:!n.pin}})}><Pin size={16}/></IconButton></div>
    </section>)}
    {!list.length&&<section className="card notesempty"><NotebookPen size={32}/><h3>{q?"No matching notes":"Your notebook"}</h3><p className="sub">{q?"Try another search.":"Keep ideas, plans and reminders together."}</p>{!q&&<button className="btn" onClick={()=>show({kind:"note"})}><Plus size={16}/>Write a note</button>}</section>}
   </div>
   <section className="card entries">
    <Head icon={PenLine} title="One line a day"/>
    {!entries.length&&<p className="sub">{q?"No matching entries.":"Your daily reflections will appear here."}</p>}
    {entries.map(k=><button key={k} onClick={()=>show({kind:"journal",day:k.slice(5)})}><time>{fmt(k.slice(5),{dateStyle:"medium"})}</time><span>{d[k]}</span></button>)}
   </section>
  </div>
 </div>
}
