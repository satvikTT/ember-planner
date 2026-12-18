"use client";
import { useRef, useState, useEffect } from "react";
import { CalendarDays, CalendarClock, Plus, ChevronDown, Droplet, Moon, Footprints, Repeat, Flame, BookOpen, Smile, PenLine, ListTodo, Target, Pencil, ListChecks, Mic, CircleHelp, Sparkles, Sun, ChevronRight, NotebookPen, Square } from "lucide-react";
import { usePlan } from "./store";
import { IconButton, Head, Step, Score, Activity, PrevNext, Glass, CheckButton, Face } from "./ui";
import { type Data, type Item, type Metric, asDate, shift, fmt, span, status, dayEvents, habits, streak, range, pad, events, clock, once, goal, clamp, parseLine, max, weekday, days, labels } from "./model";

function Hero(){
 const {d,day,real,go,show}=usePlan(),date=asDate(day),hr=new Date().getHours();
 const pct=status(d,day).pct;
 const greeting=hr<12?"Good morning":hr<17?"Good afternoon":"Good evening";
 return <section className="card hero">
  <div className="herotext">
   <div className="date-controls">
    <button className="weekday" onClick={()=>show({kind:"date"})} title="Choose a date">{fmt(day,{weekday:"long"})}, {date.getFullYear()} <ChevronDown size={15}/></button>
    <PrevNext unit="day" move={n=>go("Today",shift(day,n))}/>
   </div>
   <button className="bigdate" aria-label={"Choose date, "+fmt(day,{dateStyle:"full"})} onClick={()=>show({kind:"date"})}>{fmt(day,{month:"short"}).slice(0,3)} <span>{pad(date.getDate())}</span></button>
   {day===real?<div className="hello">{greeting}, <b>{d.name||"Satvik"}</b></div>:<button className="backtoday" onClick={()=>go("Today")}><Sun size={14}/>Back to today</button>}
  </div>
  <button className="gaugebtn" aria-label={"Day score "+pct+"%. View breakdown"} onClick={()=>show({kind:"score"})}><Score pct={pct}/></button>
 </section>
}

function Capture(){
 const {patch,day,real,show,notify}=usePlan();
 const [value,set]=useState(""),[mic,enableMic]=useState(false),[active,setActive]=useState(false);
 const speech=useRef<any>(null),input=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{
   try{set(sessionStorage.getItem("quick-draft")||"")}catch{}
   const w=window as any;
   enableMic(!!(w.SpeechRecognition||w.webkitSpeechRecognition));
   return ()=>speech.current?.abort();
 },[]);
 useEffect(()=>{try{if(value)sessionStorage.setItem("quick-draft",value);else sessionStorage.removeItem("quick-draft")}catch{}},[value]);
 function record(){
   if(active){speech.current?.stop();return}
   try{
     const w=window as any;
     const voice=new (w.SpeechRecognition||w.webkitSpeechRecognition)();
     speech.current=voice;voice.lang="en-IN";voice.interimResults=false;
     voice.onresult=(e:any)=>set(v=>(v?v+"\n":"")+e.results[0][0].transcript);
     voice.onend=()=>setActive(false);
     voice.onerror=()=>notify("Couldn’t hear you. Check microphone access or type here.");
     voice.start();setActive(true);
   }catch{notify("Voice input is unavailable in this browser.")}
 }
 function sort(){
   const lines=value.split("\n").map(s=>s.trim()).filter(Boolean);
   if(!lines.length){input.current?.focus();return}
   if(lines.length>50||lines.some(s=>s.length>250)){notify("Use up to 50 lines and 250 characters per line.");return}
   const items=lines.map(v=>parseLine(v,day,real));
   const add:Data={},undo:Data={};let scheduled=0;
   for(const i of items) {add["event:"+i.id]=i;undo["event:"+i.id]=null;if(i.date)scheduled++}
   patch(add);set("");notify([scheduled?scheduled+" scheduled":"",items.length-scheduled?(items.length-scheduled)+" added to your list":""].filter(Boolean).join(" · "),undo);
 }
 return <section className="card capture">
  <Head icon={Sparkles} title="Quick capture"><IconButton label="How to quick capture" onClick={()=>show({kind:"capture"})}><CircleHelp size={17}/></IconButton></Head>
  <textarea ref={input} aria-label="Quick capture" value={value} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();sort()}}} placeholder={"What’s on your mind?\nTry “Gym tomorrow at 7am”"} rows={2}/>
  <div className="capture-foot">
    {mic&&<IconButton className={active?"recording":"microphone"} label={active?"Stop listening":"Dictate a task"} onClick={record}>{active?<Square size={14}/>:<Mic size={16}/>}</IconButton>}
    <span className="sub">{active?"Listening…":"One task per line"}</span>
    <button className="btn accent" onClick={sort}>Sort it <ListChecks size={17}/></button>
  </div>
 </section>
}

function Priorities(){
 const {d,day,patch}=usePlan();
 const count=range(3).filter(i=>d["pcheck:"+day+":"+i]&&d["priority:"+day+":"+i]?.trim()).length;
 return <section className="card priorities">
  <Head icon={Target} title="Top 3"><span className="count">{count} / 3</span></Head>
  {range(3).map(i=>{
    const k="priority:"+day+":"+i,ck="pcheck:"+day+":"+i;
    return <div className={"priority"+(d[ck]?" complete":"")} key={k}>
      <CheckButton done={d[ck]} label={"Complete priority "+(i+1)} disabled={!d[k]?.trim()} onClick={()=>patch({[ck]:!d[ck]})}/>
      <input aria-label={"Priority "+(i+1)} placeholder={["Set your first priority","Add a second priority","Add a third priority"][i]} value={d[k]||""} maxLength={140} onChange={e=>patch({[k]:e.target.value,...(!e.target.value.trim()?{[ck]:false}:{})})} onKeyDown={e=>{if(e.key==="Enter"){const inputs=e.currentTarget.closest("section")!.querySelectorAll("input");if(i<2)inputs[i+1].focus();else e.currentTarget.blur()}}}/>
    </div>
  })}
 </section>
}

function Schedule(){
 const {d,day,real,patch,show}=usePlan(),items=dayEvents(d,day);
 const count=items.filter(item=>d["done:"+day+":"+item.id]).length;
 const add=()=>show({kind:"event",event:once(day),day,create:true});
 return <section className="card schedule">
  <Head icon={CalendarClock} title={day===real?"Today’s plan":"Day plan"}><span className="count">{count} / {items.length}</span><IconButton label="Add a scheduled task" onClick={add}><Plus size={20}/></IconButton></Head>
  <div className="times">
   {!items.length&&<button className="emptyslot" onClick={add}><CalendarDays size={29}/>Add your first time block</button>}
   {items.map((item,i)=>{
     const ck="done:"+day+":"+item.id;
     return <div key={item.id} className={"time-row"+(d[ck]?" complete":"")}>
      <button className="task-info" onClick={()=>show({kind:"event",event:item,day})} title={"Edit "+item.title}>
       <time>{clock(item.time)}</time><span className="thread"><i/></span>
       <span className="task-copy"><b>{item.title}</b>{item.time&&<small>{item.duration} min{item.days.length>0&&<Repeat size={12}/>}</small>}</span>
      </button>
      <CheckButton done={d[ck]} onClick={()=>patch({[ck]:!d[ck]})} label={"Complete "+item.title}/>
     </div>
   })}
  </div>
  <button className="addrow" onClick={add}><Plus size={17}/>Add to plan</button>
 </section>
}
function Inbox(){
 const {d,day,show,patch}=usePlan();
 const list=events(d).filter(item=>!item.date);
 const [txt,set]=useState("");
 function add(){
   if(!txt.trim())return;
   const event=once("","",txt.trim());
   patch({["event:"+event.id]:event});set("");
 }
 return <section className="card inbox">
   <Head icon={ListTodo} title="The list"><span className="count">{list.filter(t=>!d["done:inbox:"+t.id]).length} open</span></Head>
   <form onSubmit={e=>{e.preventDefault();add()}} className="quickadd">
    <input aria-label="New unscheduled task" placeholder="Add a task for later…" value={txt} onChange={e=>set(e.target.value)} maxLength={250}/>
    <IconButton label="Add to the list" onClick={add}><Plus size={18}/></IconButton>
   </form>
   <div className="list-items">{!list.length&&<p className="sub">Undated tasks from Quick capture land here.</p>}
   {list.sort((a,b)=>Number(!!d["done:inbox:"+a.id])-Number(!!d["done:inbox:"+b.id])).map(item=>{
     const key="done:inbox:"+item.id;
     return <div className={"list-row"+(d[key]?" complete":"")} key={item.id}>
       <CheckButton label={"Finish "+item.title} done={d[key]} onClick={()=>patch({[key]:!d[key]})}/>
       <button className="fill" onClick={()=>show({kind:"event",event:item,day})}>{item.title}</button>
       <IconButton label={"Schedule "+item.title} onClick={()=>show({kind:"event",event:{...item,date:day},day})}><CalendarDays size={16}/></IconButton>
     </div>
   })}</div>
 </section>
}

function Tracker({m}:{m:Metric}){
 const {d,patch,day,show}=usePlan();
 const k=m+":"+day,v=d[k]??0,limit=goal(d,m),pct=clamp(v/limit,1),edit=()=>show({kind:"metric",metric:m,day});
 const set=(val:number)=>patch({[k]:clamp(Math.round(val*100)/100,max[m])});
 const increment=m==="sleep"?.5:m==="move"||m==="read"?5:1;
 const step=<Step name={m} lo={!v} hi={v>=max[m]} minus={()=>set(v-increment)} plus={()=>set(v+increment)}/>;
 const title= <Head icon={({water:Droplet,sleep:Moon,move:Footprints,read:BookOpen})[m]} title={labels[m]}>
    <IconButton label={"Edit "+labels[m].toLowerCase()+" and goal"} onClick={edit}><Pencil size={15}/></IconButton>
 </Head>;
 if(m==="water")return <section className="card tracker water">{title}
   <div className="meter-body"><button className="glassbtn" onClick={()=>set(v+1)} aria-label="Log a glass of water"><Glass amount={pct}/></button>
     <div className="water-info"><button onClick={edit} className="bigval" aria-label="Water log">{v}<small> / {limit}</small></button><div className="unit">glasses</div>{step}</div>
   </div>
 </section>;
 if(m==="sleep"){
  const week=span(shift(day,-6),7);
  const top=Math.max(limit+1,...week.map(date=>d["sleep:"+date]||0));
  return <section className="card tracker sleep">{title}
    <div className="sleep-row"><button className="bigval" onClick={edit} aria-label="Sleep log">{d[k]??"–"}<small> h</small></button>{step}</div>
    <div className="bars"><i style={{bottom:"calc(18px + (100% - 18px) * "+(limit/top)+")"}}/>
      {week.map((date,i)=>{
        const recorded=d["sleep:"+date];
        return <button key={date} aria-label={fmt(date)+(recorded!=null?" · "+recorded+" h":" · Log sleep")} title={fmt(date)+(recorded!=null?" · "+recorded+" h":" · Log sleep")} onClick={()=>show({kind:"metric",metric:m,day:date})}>
           <span><b style={{height:(recorded||0)/top*100+"%"}}/></span><small>{days[weekday(date)][0]}</small></button>
      })}
    </div>
  </section>
 }
 if(m==="move")return <section className="card tracker move">{title}
   <div className="meter-body"><button className="movebtn" onClick={edit} aria-label="Movement log"><Activity pct={pct*100}><strong>{v}</strong><small>min</small></Activity></button>
    <div className="move-info"><span className="sub">Goal {limit}m</span><button className="minadd" onClick={()=>set(v+15)}>+15 min</button>{step}</div>
   </div>
 </section>;
 return <section className="card tracker reading">{title}
   <button onClick={edit} className={"bookname"+(d.book?"":" muted")}>{d.book||"Set current book"} <ChevronRight size={16}/></button>
   <div className="readstat"><button className="bigval" onClick={edit} aria-label="Reading log">{v}<small> / {limit} pages</small></button>{step}</div>
   <div className="segments">{range(22).map(i=><i key={i} className={pct*22>i?"lit":""}/>)}</div>
 </section>
}

function Habits(){
 const {d,day,real,show,patch}=usePlan(),list=habits(d,day);
 const week=span(shift(day,-6),7);
 return <section className="card habits">
   <Head icon={Repeat} title="Habits"><span className="count">{list.filter(h=>d["tick:"+day+":"+h.id]).length} / {list.length}</span><IconButton label="Add habit" onClick={()=>show({kind:"habit"})}><Plus size={19}/></IconButton></Head>
   <div className="habit-labels"><span/><div>{week.map(x=><small key={x}>{days[weekday(x)][0]}</small>)}</div><button title="View streaks" aria-label="View streaks" onClick={()=>show({kind:"streaks"})}><Flame size={15}/></button></div>
   <div className="habit-list">
    {!list.length&&<button className="addrow" onClick={()=>show({kind:"habit"})}><Plus size={17}/>Add a daily habit</button>}
    {list.map(h=>{
      const k="tick:"+day+":"+h.id;
      return <div className={"habit"+(d[k]?" complete":"")} key={h.id}>
        <div><CheckButton label={"Complete habit "+h.title} done={d[k]} onClick={()=>patch({[k]:!d[k]})}/>
         <button className="fill" title={"Edit "+h.title} onClick={()=>show({kind:"habit",habit:h})}>{h.title}</button>
        </div>
        <div className="dots" aria-hidden="true">{week.map(x=><i key={x} className={d["tick:"+x+":"+h.id]?"lit":x<h.start?"before":""}/>)}</div>
        <button className="streak" onClick={()=>show({kind:"streaks"})} title="Habit streaks">{streak(d,h,day,real)}d</button>
      </div>
    })}
   </div>
 </section>
}

function CheckIn(){
 const {d,day,patch}=usePlan();
 const mood="mood:"+day,energy="energy:"+day;
 const moods=["Rough","Low","Okay","Good","Great"],levels=["Drained","Low","Steady","High","Energised"];
 return <section className="card checkin">
  <Head icon={Smile} title="Check-in"/>
  <div className="check-label">Mood<span>{moods[d[mood]-1]}</span></div>
  <div className="faces">{moods.map((m,i)=><button key={m} title={m} aria-label={"Mood: "+m} aria-pressed={d[mood]===i+1} onClick={()=>patch({[mood]:d[mood]===i+1?0:i+1})}><Face level={i+1}/></button>)}</div>
  <div className="check-label">Energy<span>{levels[d[energy]-1]}</span></div>
  <div className="levels">{levels.map((m,i)=><button key={m} title={m} aria-label={"Energy: "+m} aria-pressed={d[energy]===i+1} onClick={()=>patch({[energy]:d[energy]===i+1?0:i+1})} className={d[energy]>i?"lit":""}><i/></button>)}</div>
 </section>
}

function Line(){
 const {d,day,patch,go}=usePlan(),key="line:"+day;
 return <section className="card journal">
   <Head icon={PenLine} title="One line a day"><IconButton label="Open notes" onClick={()=>go("Notes")}><NotebookPen size={17}/></IconButton></Head>
   <textarea aria-label="Daily journal" placeholder="What’s worth remembering today?" rows={3} maxLength={2000} value={d[key]||""} onChange={e=>patch({[key]:e.target.value})}/>
   <div className="sub line-foot">{fmt(day,{day:"numeric",month:"long",year:"numeric"})}<button onClick={()=>go("Notes")}>All entries</button></div>
 </section>
}

export default function Today(){
 return <div className="dashboard">
   <Hero/><Capture/><Priorities/>
   <Schedule/><div className="meters"><Tracker m="water"/><Tracker m="sleep"/><Tracker m="move"/></div>
   <Habits/><CheckIn/>
   <Inbox/><Line/><Tracker m="read"/>
 </div>
}
