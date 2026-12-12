const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const CPO = { esc: s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), addGlossary(){}, registerSection(){} };
const context = {window:{CPO},CPO};
vm.runInNewContext(fs.readFileSync(path.join(root,'js/equations.js'),'utf8'),context);
vm.runInNewContext(fs.readFileSync(path.join(root,'js/sections/kpis.js'),'utf8'),context);
const equations=context.window.CPO_EQUATIONS, keys=context.window.CPO_EQUATION_KEYS;
test('each course equation section and each lab has a complete local parameter key',()=>{
  let sections=0;
  const groups={...equations,'systems-lab':Object.fromEntries(CPO.systemsLab.lessons.map(l=>[l.id,l.equations]))};
  assert.deepEqual(Object.keys(keys).sort(),Object.keys(groups).sort());
  for(const [course,steps] of Object.entries(groups)){
    assert.deepEqual(Object.keys(keys[course]).sort(),Object.keys(steps).sort(),course);
    for(const [step,eqs] of Object.entries(steps)){
      sections++;
      const entry=keys[course][step];
      assert.ok(Array.isArray(entry.params)&&entry.params.length>0,course+'/'+step);
      const names=new Set();
      for(const row of entry.params){
        assert.equal(row.length,4,course+'/'+step);
        row.slice(0,3).forEach(v=>assert.ok(typeof v==='string'&&v.trim(),course+'/'+step));
        assert.equal(typeof row[3],'boolean');
        assert.ok(!names.has(row[0]),'Repeated parameter '+course+'/'+step+'/'+row[0]);names.add(row[0]);
        assert.ok(!/\b(TODO|TBD|placeholder|unknown units)\b/i.test(row.join(' ')),course+'/'+step);
      }
      assert.ok(Array.isArray(entry.important));
      entry.important.forEach(i=>assert.ok(Number.isInteger(i)&&i>=0&&i<eqs.length,course+'/'+step+': '+i));
      if(entry.important.length)assert.ok(entry.why&&entry.why.trim());
      assert.ok(Array.isArray(entry.notes));
      const html=CPO.equationKeyHTML(course,step);
      assert.ok(html.includes('Parameter meanings &amp; units'));
      assert.equal((html.match(/scope="row"/g)||[]).length,entry.params.length);
    }
  }
  assert.equal(sections,260);
});
test('priority badges follow explicit relevance choices rather than flagging every equation',()=>{
  let flagged=0,unflagged=0;
  for(const [course,steps] of Object.entries(equations))for(const [step,eqs]of Object.entries(steps))eqs.forEach((_,i)=>{
    const badge=CPO.equationPriorityHTML(course,step,i);
    if(keys[course][step].important.includes(i)){assert.match(badge,/CPO SE priority/);flagged++;}
    else {assert.equal(badge,'');unflagged++;}
  });
  assert.ok(flagged>0&&unflagged>0);
  assert.equal(CPO.equationKeyHTML('missing','missing'),'');
});
test('parameter meanings and unit text are escaped before rendering',()=>{
  keys.example={safe:{params:[['<symbol>','Meaning & <script>','A/W',true]],important:[0],why:'A < B',notes:['<note>']}};
  const html=CPO.equationKeyHTML('example','safe');
  assert.ok(html.includes('&lt;symbol&gt;'));
  assert.ok(html.includes('Meaning &amp; &lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
  delete keys.example;
});
