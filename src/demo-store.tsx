import {createContext,useContext,useState} from "react";
import {defaults,iso,type Data} from "./model";
export const PlanContext=createContext(null);
export const usePlan=()=>useContext(PlanContext);
export function useRecords(){
 const day=iso();
 const [d,set]=useState<Data>({...defaults,name:"Demo",["water:"+day]:4,["sleep:"+day]:7.5,["move:"+day]:15,["done:"+day+":walk"]:true,["tick:"+day+":h0"]:true});
 return {d,state:"Demo",patch:(x:Data)=>set(prev=>({...prev,...x})),sync:()=>location.reload()};
}
