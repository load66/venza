const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'js/updates/tire-rotation-20261222.js'),'utf8');
const prior={id:1,type:'oil',date:'2026-12-01',mi:73026,desc:'owner note',extra:{nested:'preserve'}};
function garage({mileage=73026,entries=[prior],raw,fail=false,loading=false}={}){
  const values=new Map([['vz_log',raw===undefined?JSON.stringify(entries):raw],['vz_inventory','inventory bytes'],['vz_photo_1','photo bytes']]);
  let miles=mileage,rendered=0,loaded,warning=0;
  const context={
    localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>{if(fail&&k==='vz_log')throw Error('quota');values.set(k,v);}},
    document:{readyState:loading?'loading':'complete'},window:{addEventListener:(name,fn)=>{assert.equal(name,'load');loaded=fn;}},
    RECURRING_RULES:[{id:'tires',entryTypes:['tires','tires_new'],milesInterval:5000,monthsInterval:6,note:'old target'}],
    getData:()=>structuredClone(entries),getMi:()=>miles,setMi:(n,options)=>{assert.equal(options.allowLower,false);miles=n;},
    renderAll:()=>rendered++,console:{warn:()=>warning++}
  };
  vm.createContext(context);
  return {run:()=>vm.runInContext(source,context),load:()=>loaded(),entries:()=>JSON.parse(values.get('vz_log')),miles:()=>miles,values,rule:()=>context.RECURRING_RULES[0],rendered:()=>rendered,warning:()=>warning};
}
test('applies confirmed tire rotation once, leaves prior service and inventory untouched',()=>{
  const g=garage();g.run();g.run();const e=g.entries()[1];
  assert.equal(g.entries().length,2);assert.deepEqual(g.entries()[0],prior);assert.equal(e.type,'tires');assert.equal(e.date,'2026-12-22');assert.equal(e.mi,74244);assert.equal(e.cost,0);assert.deepEqual(e.items,[]);assert.deepEqual(e.inventoryUses,[]);
  assert.match(e.desc,/rotation and balance/i);assert.match(e.desc,/33 psi/);assert.match(e.desc,/76 ft-lb/);assert.match(e.desc,/front 11\/32 in, rear 12\/32 in/);assert.match(e.desc,/TPMS relearn\/reset completed/);assert.match(e.desc,/74,294 mi/);assert.equal(g.miles(),74244);assert.equal(g.values.get('vz_inventory'),'inventory bytes');assert.equal(g.values.get('vz_photo_1'),'photo bytes');
  assert.equal(g.rule().milesInterval,5000);assert.equal(e.mi+g.rule().milesInterval,79244);assert.equal(g.rule().monthsInterval,6);assert.match(g.rule().note,/latest recorded/);
});
test('matching existing entry preserves edits; no duplicates',()=>{const e={id:2,date:'2026-12-22',mi:74244,type:'tires',desc:'owner changed',cost:19};const g=garage({entries:[prior,e]});g.run();assert.deepEqual(g.entries(),[prior,e]);assert.equal(g.miles(),74244)});
test('newer manual mileage or later record remains untouched',()=>{const g=garage({mileage:75000});g.run();assert.equal(g.miles(),75000);const later={id:3,mi:76000,date:'2026-12-23',type:'other'};const h=garage({entries:[prior,later]});h.run();assert.equal(h.miles(),73026);assert.deepEqual(h.entries().slice(0,2),[prior,later])});
test('corrupt logs, conflicts and storage failures do not replace prior data or mark completion',()=>{for(const g of [garage({raw:'not-json'}),garage({raw:'{}'}),garage({entries:[{id:2026122274244,date:'2026-12-22',mi:74244,type:'oil'}]}),garage({fail:true})]){const before=g.values.get('vz_log');g.run();assert.equal(g.values.get('vz_log'),before);assert.equal(g.values.has('vz_migration_20261222_rotation_74244_v1'),false);assert.equal(g.warning(),1)}});
test('startup defers to load when app is not ready',()=>{const g=garage({loading:true});g.run();assert.deepEqual(g.entries(),[prior]);g.load();assert.equal(g.entries().length,2);assert.equal(g.rendered(),1)});
test('release loader includes rotation patch then current release version correction',()=>{
  const v=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));const a=v.patches;assert.equal(v.version,'1.8.2');assert(a.includes('./js/updates/tire-rotation-20261222.js'));assert(a.indexOf('./js/updates/tire-rotation-20261222.js')<a.indexOf('./js/updates/cloud-version-20261014.js'));
});
