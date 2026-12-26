const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const assert = require('node:assert/strict');
const {test} = require('node:test');
const vm = require('node:vm');
const model = readFileSync(join(__dirname,'order.js'),'utf8');
const {sequence,initial,apply,balance,checkFill,chart} = vm.runInNewContext(model+';OrderDemo');
const state = n => sequence.slice(0,n).reduce(apply,initial());
const cancel = { action:'cancel', fills:[] };
test('opening reserves exactly the maximum order value',()=>{
  assert.equal(balance(state(1)).reserved,24800);
  assert.equal(balance(state(1)).free,25200);
});
test('partial execution releases price improvement',()=>{
  assert.equal(state(2).filled,4);
  assert.equal(state(2).spent,9860);
  assert.equal(balance(state(2)).free,25260);
});
test('repeated delivery does not debit funds twice',()=>{
  const s = state(2);
  assert.equal(apply(s,sequence[2]),s);
});
test('reconnect merges only unknown fills',()=>{
  assert.equal(state(4).filled,7);
  assert.equal(state(4).spent,17276);
  assert.equal(apply(state(4),sequence[3]).filled,7);
});
test('late messages after cancellation are ignored',()=>{
  for (let i=1;i<5;i++){
    const s = apply(state(i),cancel);
    assert.equal(balance(s).reserved,0);
    assert.equal(balance(s).free,50000-s.spent);
    assert.equal(apply(s,sequence[4]),s);
  }
});
test('final order is immutable and all funds are accounted for',()=>{
  assert.equal(state(5).filled,10);
  assert.equal(state(5).spent,24710);
  const s = state(5);
  assert.equal(apply(s,cancel),s);
  for(let i=1;i<=5;i++){
    const s=state(i);
    const {free,reserved}=balance(s);
    assert.equal(free+reserved+s.spent,50000);
  }
});
test('invalid execution batch is rejected without side effects',()=>{
  for(const [units,price] of [[11,2430],[0,2478],[1,2481],[1.5,2430],[2,NaN],[3,-1]]) {
    const s=state(1);
    assert.throws(()=>apply(s,{action:'fill',fills:[sequence[1].fills[0],{units,price,id:'X'}]}));
    assert.equal(s.filled,0);
    assert.equal(s.ids.length,0);
  }
});
test('playground mirrors integer limit and zero checks',()=>{
  for(const n of [0,-1,0.5,Infinity,NaN]) assert.equal(checkFill(2,n),'invalid');
  assert.equal(checkFill(3,8),'over');
  assert.equal(checkFill(3,7),'ok');
  assert.equal(checkFill(10,1),'over');
});
test('last plotted quote matches the event',()=>{
  for(let i=1;i<=sequence.length;i++){
    const c=chart(sequence.slice(0,i));
    assert.equal(c.price,sequence[i-1].mark);
    assert.ok(c.x<=480 && c.y>=0 && c.y<=135);
  }
});
