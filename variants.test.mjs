import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {pour,sorted} from './src/engine.ts'
const vite=await createServer({server:{middlewareMode:true},appType:'custom'})
try{
 const {newRound,hint,peers}=await vite.ssrLoadModule('/src/variants.ts')
 const date='2026-12-24'
 for(let level=1;level<=1000;level++){
 const g=newRound(1,0,{level},date)
 assert(!g.path[0].includes(g.ice))
 for(let [s,t] of g.path)assert(pour(g.a,s,t))
 assert(sorted(g.a))
 }
 for(let mode of [0,1,2,3])for(let n of [6,9,16])for(let l=0;l<=4;l++){
 let g=newRound(0,l,{mode,n},date)
 for(let i=0;i<g.a.length;i++)assert(!peers(g.n,i,mode===1).some(j=>g.ans[i]===g.ans[j]))
 while(g.a.includes(0)){
 let [i,msg]=hint(g);assert(i>=0&&!g.a[i]&&!msg.startsWith('Для этой'))
 g.a[i]=g.ans[i]
 }
 }
 assert.deepEqual(newRound(0,2,{mode:3},date).a,newRound(0,2,{mode:3},date).a)
 for(let size=0;size<10;size++){
 let g=newRound(2,0,{size,rotate:true},date)
 assert.equal(new Set(g.a).size,g.n*g.rows)
 }
 console.log('1000 liquid levels, 60 sudoku scenarios and 10 puzzle sizes passed')
}finally{await vite.close()}
