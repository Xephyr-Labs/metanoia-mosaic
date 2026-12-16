import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMessages,estimateTokens} from '../packages/core/dist/context.js';

const message=(content,i)=>({id:String(i),role:i%2?'assistant':'user',content,status:'complete'});
const build=(history,current,limits={})=>buildMessages({
 summary:()=>({content:null,messageCount:0}),messages:()=>history,
 user:()=>({}),prefs:()=>({}),memories:()=>[]
},'app','user','chat',current,'',limits);

test('history retains an older decision and recent dialogue under a separate budget',async()=>{
 const history=Array.from({length:20},(_,i)=>message('Details about other projects. '.repeat(36),i));
 history[0].content='background '.repeat(400)+'Atlas launch agreed for Friday.';
 history[19].content='Latest reply';
 const result=await build(history,'When is Atlas launch?',{historyTokens:800});
 const past=result.messages.slice(1,-1);
 assert.ok(past.reduce((n,m)=>n+estimateTokens(m.content),0)<=800);
 assert.match(past[0].content,/Friday/);
 assert.equal(past[0].role,'user');
 assert.equal(past.at(-1).content,'Latest reply');
 assert.equal(result.messages.at(-1).content,'When is Atlas launch?');
});

test('history limits respect the summary boundary, failed turns and explicit opt out',async()=>{
 const history=[message('old secret',0),message('new',1),{...message('failed',2),status:'failed'}];
 assert.deepEqual((await build(history,'Hi',{recentMessages:1})).messages.slice(1).map(m=>m.content),['new','Hi']);
 assert.equal((await build(history,'Hi',{historyTokens:0})).messages.length,2);
});

test('the latest reply wins over an earlier match when space is tight',async()=>{
 const history=[message('Remember the launch date',0),message('Latest plan. '.repeat(20),1)];
 const {messages}=await build(history,'What about launch?',{historyTokens:75});
 assert.equal(messages.at(-2).content,history[1].content);
 assert.equal(messages.at(-2).sourceId,'1');
});
