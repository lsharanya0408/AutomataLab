'use strict';
const EPS='ε';
const words=s=>String(s??'').trim().split(/\s+/).filter(Boolean);
function parseMachine(c){
 const mode=c.mode, states=words(c.states), alphabet=words(c.alphabet), accepting=words(c.accept), initial=c.start.trim();
 if(!['DFA','NFA','NPDA','DPDA','TM'].includes(mode))throw Error('Select a supported machine model.');
 if(!states.length||new Set(states).size!==states.length)throw Error('State names must be non-empty and unique.');
 if(!states.includes(initial))throw Error('Start state must be in the state list.');
 if(accepting.some(x=>!states.includes(x)))throw Error('Every accepting state must be in the state list.');
 if(new Set(alphabet).size!==alphabet.length||alphabet.some(x=>Array.from(x).length!==1))throw Error('Use unique, single-character input symbols.');
 const edges=new Map(states.map(s=>[s,[]]));
 const lines=c.transitions.split(/\r?\n/);
 lines.forEach((line,i)=>{const p=words(line);if(!p.length)return;
  if(mode==='DFA'||mode==='NFA'){
   if(p.length!==3||!edges.has(p[0])||!edges.has(p[2])||!(alphabet.includes(p[1])||(mode==='NFA'&&p[1]===EPS)))throw Error(`Line ${i+1}: expected "from input to" with known states and symbols.`);
   edges.get(p[0]).push({input:p[1],to:p[2]});
  }else if(mode==='NPDA'||mode==='DPDA'){
   if(p.length!==5||!edges.has(p[0])||!edges.has(p[3])||!(alphabet.includes(p[1])||p[1]===EPS))throw Error(`Line ${i+1}: expected "from input stackTop to pushString".`);
   const stackAlpha=words(c.stackAlphabet), push=p[4]===EPS?'':p[4];
   if(!stackAlpha.includes(p[2])||Array.from(push).some(ch=>!stackAlpha.includes(ch)))throw Error(`Line ${i+1}: stack symbols must be in the stack alphabet.`);
   edges.get(p[0]).push({input:p[1],top:p[2],to:p[3],push});
  }else{
   if(p.length!==5||!edges.has(p[0])||!edges.has(p[2])||p[4]&&!['L','R','S'].includes(p[4]))throw Error(`Line ${i+1}: expected "from read to write L|R|S".`);
   const blank=c.blank||'_';if(Array.from(p[1]).length!==1||Array.from(p[3]).length!==1)throw Error(`Line ${i+1}: TM read/write must be one character.`);
   if(!(alphabet.includes(p[1])||p[1]===blank)||!(alphabet.includes(p[3])||p[3]===blank))throw Error(`Line ${i+1}: TM read/write symbol must be in input alphabet or be blank (${blank}).`);
   edges.get(p[0]).push({read:p[1],to:p[2],write:p[3],move:p[4]});
  }
 });
 if(mode==='DFA')for(const s of states)for(const a of alphabet)if(edges.get(s).filter(e=>e.input===a).length!==1)throw Error(`DFA needs exactly one transition from ${s} on ${a}.`);
 if(mode==='DPDA'){
  for(const s of states)for(const top of words(c.stackAlphabet)){
   const es=edges.get(s).filter(e=>e.top===top);const eps=es.some(e=>e.input===EPS);if(eps&&es.length>1)throw Error(`DPDA conflict at state ${s}, stack top ${top}: epsilon and input transitions cannot both be enabled.`);
   const seen=new Set();for(const e of es){if(seen.has(e.input))throw Error(`DPDA has multiple transitions for ${s}, input ${e.input}, stack top ${top}.`);seen.add(e.input);}
  }
 }
 if(mode==='TM')for(const s of states){const seen=new Set();for(const e of edges.get(s)){if(seen.has(e.read))throw Error(`TM is nondeterministic at ${s} reading ${e.read}.`);seen.add(e.read);}}
 return {mode,states,alphabet,initial,accepting:new Set(accepting),edges,stackAlphabet:words(c.stackAlphabet),stackStart:(c.stackStart||'').trim(),blank:c.blank||'_',maxSteps:Math.max(1,Math.min(5000,Number(c.maxSteps)||100))};
}
function closure(m,seed){const out=new Set(seed), todo=[...seed];while(todo.length){const s=todo.pop();for(const e of m.edges.get(s))if(e.input===EPS&&!out.has(e.to)){out.add(e.to);todo.push(e.to);}}return [...out];}
function simulateFinite(m,input){const chars=Array.from(input);for(const ch of chars)if(!m.alphabet.includes(ch))throw Error(`Input symbol "${ch}" is outside the alphabet.`);let active=new Set(m.mode==='NFA'?closure(m,[m.initial]):[m.initial]);const steps=[{action:'Start / epsilon-closure',configuration:[...active].join(', ')||'∅'}];for(const ch of chars){const next=new Set();for(const s of active)for(const e of m.edges.get(s))if(e.input===ch)next.add(e.to);active=new Set(m.mode==='NFA'?closure(m,[...next]):next);steps.push({action:`Read ${ch}`,configuration:[...active].join(', ')||'∅'});}return {accepted:[...active].some(s=>m.accepting.has(s)),steps,detail:[...active].filter(s=>m.accepting.has(s)).join(', ')};}
function simulatePda(m,input){const chars=Array.from(input);for(const ch of chars)if(!m.alphabet.includes(ch))throw Error(`Input symbol "${ch}" is outside the alphabet.`);const limit=5000, start={state:m.initial,pos:0,stack:m.stackStart,via:'Start'};if(!start.stack||!m.stackAlphabet.includes(start.stack[0]))throw Error('Initial stack symbol must be in the stack alphabet.');const queue=[start],seen=new Set(),steps=[];let accepted=false,head=0;while(head<queue.length&&seen.size<limit){const c=queue[head++],key=`${c.state}|${c.pos}|${c.stack}`;if(seen.has(key))continue;seen.add(key);steps.push({action:c.via,configuration:`state=${c.state}; input position=${c.pos}/${chars.length}; stack(top first)=${c.stack||'∅'}`});if(c.pos===chars.length&&m.accepting.has(c.state)){accepted=true;break;}if(!c.stack)continue;const top=c.stack[0];for(const e of m.edges.get(c.state)){if(e.top!==top)continue;if(e.input!==EPS&&(c.pos>=chars.length||chars[c.pos]!==e.input))continue;const pos=c.pos+(e.input===EPS?0:1),stack=e.push+c.stack.slice(1);queue.push({state:e.to,pos,stack,via:`${e.input===EPS?'ε':e.input}, pop ${top}, push ${e.push||'ε'}`});if(m.mode==='DPDA')break;}}
 return {accepted,steps,detail:accepted?'Accepting state reached after all input was consumed.':seen.size>=limit?'Configuration limit reached; result is inconclusive.':'No accepting configuration was found.',inconclusive:seen.size>=limit&&!accepted};}
function simulateTM(m,input){const chars=Array.from(input);for(const ch of chars)if(!m.alphabet.includes(ch))throw Error(`Input symbol "${ch}" is outside the alphabet.`);const tape=new Map(chars.map((ch,i)=>[i,ch]));let head=0,state=m.initial;const steps=[];for(let n=0;n<=m.maxSteps;n++){const read=tape.get(head)||m.blank;steps.push({action:n===0?'Initial tape':`Read ${read}; head ${head}`,configuration:`state=${state}; head=${head}; tape=${tapeView(tape,head,chars.length,m.blank)}`});if(m.accepting.has(state))return {accepted:true,steps,detail:`Machine entered accepting state ${state}.`};if(n===m.maxSteps)return {accepted:false,steps,detail:`Step limit (${m.maxSteps}) reached; result is inconclusive.`,inconclusive:true};const e=m.edges.get(state).find(x=>x.read===read);if(!e)return {accepted:false,steps,detail:`No transition from ${state} on ${read}; machine halted without accepting.`};tape.set(head,e.write);if(e.move==='L')head--;else if(e.move==='R')head++;state=e.to;}return {accepted:false,steps,detail:'Step limit reached.',inconclusive:true};}
function tapeView(tape,head,inputLength,blank){const lo=Math.min(-2,head-3),hi=Math.max(inputLength+2,head+3);const cells=[];for(let i=lo;i<=hi&&cells.length<24;i++)cells.push(i===head?`[${tape.get(i)||blank}]`:(tape.get(i)||blank));return cells.join(' ');}
function simulate(m,input){if(m.mode==='DFA'||m.mode==='NFA')return simulateFinite(m,input);if(m.mode==='NPDA'||m.mode==='DPDA')return simulatePda(m,input);return simulateTM(m,input);}
function convertNfaToDfa(m){if(m.mode!=='NFA')throw Error('Choose NFA before converting.');const start=closure(m,[m.initial]),key=a=>[...a].sort().join(','),names=new Map([[key(start),'D0']]),sets=[start],trans=[],accept=[];for(let i=0;i<sets.length;i++){const set=sets[i],name=names.get(key(set));if(set.some(s=>m.accepting.has(s)))accept.push(name);for(const sym of m.alphabet){const move=new Set();for(const s of set)for(const e of m.edges.get(s))if(e.input===sym)move.add(e.to);const dest=closure(m,[...move]),k=key(dest);if(!names.has(k)){names.set(k,`D${names.size}`);sets.push(dest);}trans.push(`${name} ${sym} ${names.get(k)}`);}}return {states:[...names.values()].join(' '),alphabet:m.alphabet.join(' '),start:'D0',accept:accept.join(' '),transitions:trans.join('\n'),subsets:[...names.entries()].map(([k,v])=>`${v} = {${k||'∅'}}`).join('\n')};}
const AutomataEngine={parseMachine,simulate,convertNfaToDfa,closure};
if(typeof module!=='undefined'&&module.exports)module.exports=AutomataEngine;
else globalThis.AutomataEngine=AutomataEngine;
