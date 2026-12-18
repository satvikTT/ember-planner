import { test } from "node:test";
import assert from "node:assert/strict";
import {shift, span, monday, weekday, defaults, dayEvents, parseLine, status, habits, streak, events} from "../src/model.ts";
const today="2026-12-18", january="2027-01-01";
test("2027 calendar is complete and the first week crosses New Year",()=>{
 assert.equal(monday(january),"2026-12-28");
 assert.equal(weekday(january),4);
 const year=span(january,365);
 assert.equal(new Set(year).size,365);
 assert.equal(year.at(-1),"2027-12-31");
 assert.equal(shift("2027-02-28",1),"2027-03-01");
});
test("capture rules handle clock formats, relative dates, new year and inbox",()=>{
 const parse=s=>parseLine(s,today,today);
 assert.equal(parse("Study Jan 12 9am").date,"2027-01-12");
 assert.equal(parse("Study 2027-12-19 18:45").time,"18:45");
 assert.equal(parse("Study Sat 12pm").time,"12:00");
 assert.equal(parse("Walk tomorrow at 7am").date,"2026-12-19");
 assert.equal(parse("Read for 20 minutes").title,"Read for 20 minutes");
 assert.equal(parse("Read for 20 minutes").date,"");
 assert.equal(parse("Study at 8pm for 45 min").duration,45);
 assert.equal(parse("Study at 8pm for 45 min").title,"Study");
 assert.equal(parse("Call Mom Sat 10am").date,"2026-12-19");
});
test("one skipped occurrence leaves future repeats intact",()=>{
 const e=parseLine("Gym every Mon Wed Fri 7am",today,today);
 assert.deepEqual(e.days,[0,2,4]);assert.equal(e.title,"Gym");
 const data={["event:"+e.id]:e,["skip:2027-01-01:"+e.id]:true};
 assert.equal(dayEvents(data,today).length,1);
 assert.equal(dayEvents(data,january).length,0);
 assert.equal(dayEvents(data,"2027-01-02").length,0);
 assert.equal(dayEvents(data,"2027-01-04").length,1);
});
test("starter items have no recorded progress and can be hidden",()=>{
 assert.equal(status(defaults,january).pct,0);
 assert.equal(events({...defaults,hideRoutine:true}).length,0);
 assert.equal(dayEvents(defaults,january).length,5);
 assert.equal(habits(defaults,january).length,4);
});
test("day score only counts the current day's scheduled tasks, filled priorities, habits and met targets",()=>{
 const d={...defaults,["priority:"+january+":0"]:"Plan",["pcheck:"+january+":0"]:true,["pcheck:"+january+":2"]:true};
 for(const e of dayEvents(d,january))d["done:"+january+":"+e.id]=true;
 for(const h of habits(d,january))d["tick:"+january+":"+h.id]=true;
 for(const [key,v] of Object.entries({sleep:8,read:20,move:30,water:8}))d[key+":"+january]=v;
 assert.equal(status(d,january).pct,100);assert.equal(status(d,january).total,14);
 assert.equal(status(d,shift(january,1)).pct,0);
 assert.equal(streak(d,habits(d,january)[0],shift(january,1),shift(january,1)),1);
});
