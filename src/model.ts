export type Data = Record<string,any>;
export type Item = {id:string,title:string,time:string,date:string,duration:number,days:number[],end?:string};
export type Habit = {id:string,title:string,start:string,end?:string};
export type Goal = {id:string,title:string,done:boolean,year:number};
export type Note = {id:string,title:string,body:string,pin:boolean,updated:string};
export type Metric = "water"|"sleep"|"move"|"read";
export const meters:Metric[]=["water","sleep","move","read"];
export const targets={water:8,sleep:8,move:30,read:20};
export const labels={water:"Water",sleep:"Sleep",move:"Move",read:"Reading"};
export const units={water:"glasses",sleep:"hours",move:"minutes",read:"pages"};
export const max={water:200,sleep:24,move:1440,read:10000};
export const days=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
export const months=["January","February","March","April","May","June","July","August","September","October","November","December"];
export const allDays=[0,1,2,3,4,5,6];
export const pad=(n:number)=>String(n).padStart(2,"0");
export const iso=(x=new Date())=>x.getFullYear()+"-"+pad(x.getMonth()+1)+"-"+pad(x.getDate());
export const asDate=(day:string)=>new Date(day+"T12:00:00");
export function shift(day:string,n:number){const d=asDate(day);d.setDate(d.getDate()+n);return iso(d)}
export const weekday=(day:string)=>(asDate(day).getDay()+6)%7;
export const monday=(day:string)=>shift(day,-weekday(day));
export const range=(n:number)=>Array.from({length:n},(_,i)=>i);
export const span=(day:string,n:number)=>range(n).map(i=>shift(day,i));
export const fmt=(day:string,options:Intl.DateTimeFormatOptions={day:"numeric",month:"short"})=>asDate(day).toLocaleDateString("en-GB",options);
export const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
export const clamp=(n:number,hi:number,lo=0)=>Math.min(hi,Math.max(lo,n));
export function clock(t:string) {
  if (!t) return "Anytime";
  const [h,m]=t.split(":").map(Number);
  return (h%12||12)+":"+pad(m)+(h<12?" am":" pm");
}
export function minute(t:string) {const [h,m]=t.split(":").map(Number);return h*60+m}
export const hhmm=(v:number)=>pad(Math.floor(v/60)%24)+":"+pad(v%60);
export const once=(day:string,time="",title=""):Item=>({id:uid(),date:day,title,time,duration:60,days:[]});
export const routineIds=["walk","dsa","research","workout","review"];
const starter:Data={};
const start="2026-12-18";
[
  ["Morning walk","07:00",30],["DSA practice","09:00",60],["AI research","11:00",90],["Workout","17:30",45],["Plan tomorrow","21:00",15]
].forEach(([title,time,duration],i)=>{
 const id=routineIds[i];
 starter["event:"+id]={id,title,date:start,time,duration,days:allDays};
});
["Read for 20 minutes","Solve a DSA problem","Move for 30 minutes","No phone before bed"].forEach((title,i)=>{
 const id="h"+i;
 starter["habit:"+id]={title,id,start};
});
export const defaults=starter;
export const rows=<T,>(d:Data,prefix:string):T[]=>Object.keys(d).filter(k=>k.startsWith(prefix+":")&&d[k]).map(k=>d[k]);
export const events=(d:Data)=>rows<Item>(d,"event").filter(e=>!(d.hideRoutine&&routineIds.includes(e.id)));
export const occurs=(e:Item,day:string)=>!!e.date&&(e.days.length?e.date<=day&&(!e.end||e.end>=day)&&e.days.includes(weekday(day)):e.date===day);
export function dayEvents(d:Data,day:string,source=events(d)){
  return source.filter(e=>occurs(e,day)&&!d["skip:"+day+":"+e.id])
    .sort((a,b)=>(a.time||"99").localeCompare(b.time||"99")||a.id.localeCompare(b.id))
}
export const habits=(d:Data,day:string,source=rows<Habit>(d,"habit"))=>source.filter(h=>h.start<=day&&(!h.end||h.end>=day)).sort((a,b)=>a.start.localeCompare(b.start)||a.id.localeCompare(b.id));
export function streak(d:Data,h:Habit,day:string,today:string) {
  const key=(s:string)=>"tick:"+s+":"+h.id;
  let cursor=day;
  if(cursor===today&&!d[key(cursor)])cursor=shift(cursor,-1);
  let n=0;
  while(cursor>=h.start&&d[key(cursor)]) {n++;cursor=shift(cursor,-1)}
  return n;
}
export const goal=(d:Data,m:Metric)=>d["target:"+m]||targets[m];
export function status(d:Data,day:string,source=events(d),hs=rows<Habit>(d,"habit")) {
  const blocks=dayEvents(d,day,source);
  const routine=habits(d,day,hs);
  const priorities=range(3).filter(i=>d["priority:"+day+":"+i]?.trim());
  const parts=[
    {name:"Plan",n:blocks.filter(e=>d["done:"+day+":"+e.id]).length,total:blocks.length},
    {name:"Top 3",n:priorities.filter(i=>d["pcheck:"+day+":"+i]).length,total:priorities.length},
    {name:"Habits",n:routine.filter(h=>d["tick:"+day+":"+h.id]).length,total:routine.length},
    {name:"Daily targets",n:meters.filter(k=>d[k+":"+day]>=goal(d,k)).length,total:4}
  ];
  const total=parts.reduce((sum,p)=>sum+p.total,0),count=parts.reduce((sum,p)=>sum+p.n,0);
  return {parts,total,count,pct:Math.round(100*count/total)};
}
const names=["mon(?:day)?","tue(?:sday|s)?","wed(?:nesday)?","thu(?:rsday|rs)?","fri(?:day)?","sat(?:urday)?","sun(?:day)?"];
const weekdays=new RegExp("\\b("+names.join("|")+")\\b","ig");
const monthPattern=new RegExp("\\b("+months.map(m=>m.slice(0,3)+"(?:"+m.slice(3)+")?").join("|")+")\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b","i");

// Local, deterministic quick-capture grammar. Unknown text stays in the title.
export function parseLine(input:string,day:string,real:string):Item {
  let s=input.trim(), date="",time="",duration=60,repeat:number[]=[];
  const cut=(m:string)=>{s=s.replace(m," ").replace(/\s+/g," ").trim()};
  const length=s.match(/\b(?:for\s+)?(\d+)\s*(?:minutes?|mins?)\b/i);
  if(length && s!==length[0]) {duration=clamp(+length[1],1440,5);cut(length[0])}
  const tm=s.match(/\b(?:at\s+)?(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*([ap])\.?m\.?(?!\w)/i);
  if(tm){time=pad(+tm[1]%12+(tm[3].toLowerCase()==="p"?12:0))+":"+(tm[2]??"00");cut(tm[0])}
  else {const raw=s.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/);if(raw){time=pad(+raw[1])+":"+raw[2];cut(raw[0])}}
  const specific=s.match(/\b20\d{2}-\d{2}-\d{2}\b/),md=s.match(monthPattern),relative=s.match(/\b(today|tomorrow|tmrw|tmr)\b/i);
  if(specific&&iso(asDate(specific[0]))===specific[0]) {date=specific[0];cut(specific[0])}
  else if(md) {
    const month=months.findIndex(m=>m.slice(0,3).toLowerCase()===md[1].slice(0,3).toLowerCase())+1;
    const tail="-"+pad(month)+"-"+pad(+md[2]);
    let year=Number(md[3]||day.slice(0,4));
    if(!md[3]&&year+tail<day)year++;
    if(iso(asDate(year+tail))===year+tail){date=year+tail;cut(md[0])}
  } else if(relative) {date=relative[1].toLowerCase()==="today"?real:shift(real,1);cut(relative[0])}
  const everyday=s.match(/\b(?:every\s+day|daily|(?:every\s+)?weekdays?|(?:every\s+)?weekends?)\b/i);
  const ds=s.match(weekdays);
  if(everyday){
    repeat=/weekday/i.test(everyday[0])?[0,1,2,3,4]:/weekend/i.test(everyday[0])?[5,6]:allDays;
    cut(everyday[0]);date=date||day;
  } else if(ds) {
    const indices=[...new Set(ds.map(v=>days.findIndex(n=>n.toLowerCase()===v.slice(0,3).toLowerCase())))];
    if(/\bevery\b/i.test(s)||indices.length>1){repeat=indices;date=date||day}
    else date=shift(day,(indices[0]-weekday(day)+7)%7||(/\bnext\b/i.test(s)?7:0));
    s=s.replace(weekdays," ").replace(/\b(every|next)\b/i," ").trim();
  }
  s=s.replace(/^(?:on|at|and)\s+|\s+(?:on|at|and)$|^[,\s]+|[,\s]+$/gi,"").replace(/\s+/g," ").trim();
  if(!date&&!time)return once("","",input.trim());
  return {...once(date||day,time,s||input.trim()),days:repeat,duration};
}

