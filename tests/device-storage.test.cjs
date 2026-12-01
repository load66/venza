const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const migration=fs.readFileSync(path.join(root,'js/updates/oil-service-20261201.js'),'utf8');
function garage({mileage=69921,entries=[]}={}){
  const values=new Map([['vz_log','existing records'],['venza-cloud-auth','retired session']]);
  let records=structuredClone(entries),miles=mileage;
  let inventory=[{id:'oil_mobil1_0w16_20260410',qtyOnHand:1,unitCost:18.36},{id:'bosch',partNum:'3311',qtyOnHand:2,unitCost:5.74},{id:'toyota',partNum:'90915-YZZN1',qtyOnHand:1}];
  const context={localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},document:{readyState:'complete'},getData:()=>structuredClone(records),save:d=>{records=structuredClone(d)},getInventory:()=>structuredClone(inventory),saveInventory:d=>{inventory=structuredClone(d)},getMi:()=>miles,setMi:m=>{miles=m}};
  vm.createContext(context);
  return {run:()=>vm.runInContext(migration,context),records:()=>records,miles:()=>miles,stock:()=>inventory,values};
}
test('records confirmed oil/filter service using existing purchase costs',()=>{
 const g=garage();g.run();const e=g.records()[0];assert.equal(e.mi,73026);assert.equal(e.date,'2026-12-01');assert.equal(e.cost,24.10);assert.equal(e.items[1].partNum,'3311');assert.match(e.desc,/quantity not confirmed/);assert.equal(g.miles(),73026);assert.equal(g.stock()[0].qtyOnHand,0);assert.equal(g.stock()[1].qtyOnHand,1);assert.equal(g.stock()[2].qtyOnHand,1);
});
test('reload never duplicates entry or consumes more stock',()=>{const g=garage();g.run();g.run();assert.equal(g.records().length,1);assert.equal(g.stock()[1].qtyOnHand,1)});
test('never lowers a newer mileage reading',()=>{const g=garage({mileage:74000});g.run();assert.equal(g.miles(),74000)});
test('existing or restored matching entry retains owner edits and inventory',()=>{const g=garage({entries:[{id:42,date:'2026-12-01',mi:73026,type:'oil',desc:'owner edit',cost:30}]});g.run();assert.equal(g.records().length,1);assert.equal(g.records()[0].desc,'owner edit');assert.equal(g.stock()[1].qtyOnHand,2)});
test('retires session without deleting vehicle records',()=>{const g=garage();g.run();assert.equal(g.values.has('venza-cloud-auth'),false);assert.equal(g.values.get('vz_log'),'existing records')});
test('entrypoint contains no sign-in or cloud runtime; backup copy is explicit',()=>{const html=fs.readFileSync(path.join(root,'index.html'),'utf8');const shell=fs.readFileSync(path.join(root,'venza.html'),'utf8');assert.doesNotMatch(html,/cloud-auth\.js|cloud\.js|VenzaCloud/);assert.doesNotMatch(shell,/type="password"|cloudSignIn|VenzaCloud/);assert.match(shell,/iCloud backup is manual/);assert.match(shell,/exportData\(\)/);assert.match(shell,/importData\(this\)/)});
