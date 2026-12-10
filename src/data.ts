export type Point = [number, number]
export type Box = {x:number,y:number,w:number,h:number}
export type Status = 'Reported'|'Assigned'|'Needs clarification'|'Awaiting verification'|'Verified'
export type Entry = {status:Status, note:string, time:string, photo?:string}
export type Report = {id:string,type:string,photo:string,point:Point,note:string,box?:Box,source:string,status:Status,history:Entry[]}
export const lagoon:Point=[24.1086,53.4808]
export const example='Face the channel from the footpath. Look for the orange net draped over the exposed roots at the water’s edge.'
export const sampleID='QW-001'
export const entry=(status:Status,note:string,photo?:string):Entry=>({status,note,photo,time:new Date().toISOString()})
export function sample():Report {
  return {id:sampleID,type:'Fishing net',photo:'/images/before.jpg',point:lagoon,note:example,box:{x:.25,y:.50,w:.54,h:.44},source:'Sample highlight',status:'Reported',history:[entry('Reported',example)]}
}
const db=new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('qurm-watch',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('reports',{keyPath:'id'})
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
})
export async function reports():Promise<Report[]>{
  const req=(await db).transaction('reports').objectStore('reports').getAll()
  return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
}
export async function save(r:Report){
  const tx=(await db).transaction('reports','readwrite')
  tx.objectStore('reports').put(r)
  await new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)})
}
