import {openDB} from 'idb'
import {initial,type Data} from './model'
export * from './model'
let db:ReturnType<typeof openDB>|undefined
const getDB=()=>db??=openDB('laboratorio-cervecero',1,{upgrade(db){db.createObjectStore('state')}})
export async function load():Promise<Data>{return (await (await getDB()).get('state','main'))??initial}
export async function save(d:Data){await (await getDB()).put('state',d,'main')}
