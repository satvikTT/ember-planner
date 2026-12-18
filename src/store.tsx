"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { defaults, type Data, type Item, type Habit, type Metric, type Goal, type Note } from "./model";

export type Tab="Today"|"Week"|"2027"|"Notes";
export type Modal=
  | {kind:"event",event:Item,day:string,create?:boolean}
  | {kind:"habit",habit?:Habit}
  | {kind:"metric",metric:Metric,day:string}
  | {kind:"goal",goal?:Goal}
  | {kind:"note",note?:Note}
  | {kind:"journal",day:string}
  | {kind:"settings"|"date"|"score"|"capture"|"streaks"|"account"};
type Context={
  d:Data,patch:(x:Data)=>void,day:string,real:string,tab:Tab,go:(t:Tab,day?:string)=>void,
  show:(m:Modal|null)=>void,notify:(text:string,undo?:Data)=>void,sync:()=>void,state:string
};
export const PlanContext=createContext<Context|null>(null);
export function usePlan(){return useContext(PlanContext)!}
export function useRecords(owner:string){
 const [d,set]=useState<Data>(defaults),[state,status]=useState("Connecting");
 const [retry,sync]=useState(0);
 const db=window.firebase.firestore(),col=db.collection("users").doc(owner).collection("entries");
 useEffect(()=>col.onSnapshot({includeMetadataChanges:true},snap=>{
   const data={...defaults};
   snap.forEach(row=>data[row.id]=JSON.parse(row.data().v));
   set(data);status(snap.metadata.hasPendingWrites?"Saving":snap.metadata.fromCache?"Connecting":"Synced")
 },()=>status("Access denied")),[owner,retry]);
 function patch(values:Data){
   const b=db.batch();
   for(const [k,v] of Object.entries(values))b.set(col.doc(k),{v:JSON.stringify(v)});
   status("Saving");set(old=>({...old,...values}));
   b.commit().catch(()=>status("Save failed"));
 }
 return {d,state,patch,sync:()=>sync(x=>x+1)}
}
