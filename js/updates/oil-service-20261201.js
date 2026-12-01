/* Confirmed Dec 1 DIY service. Add once, preserve later edits and mileage. */
(function(){
  'use strict';
  const key='vz_migration_20261201_oil_73026_v1', id=2026120173026;
  function apply(){
    // Stop reusing the retired Venza sign-in without touching service data.
    localStorage.removeItem('venza-cloud-auth');
    if(localStorage.getItem(key))return;
    const data=getData();
    const existing=data.find(e=>String(e.id)===String(id)||(e.type==='oil'&&e.date==='2026-12-01'&&Number(e.mi)===73026));
    if(!existing){
      const inventory=getInventory();
      const oil=inventory.find(p=>p.id==='oil_mobil1_0w16_20260410');
      const filter=inventory.find(p=>String(p.partNum).trim()==='3311');
      const oilCost=oil&&Number(oil.unitCost)>0?Number(oil.unitCost):18.36;
      const filterCost=filter&&Number(filter.unitCost)>0?Number(filter.unitCost):5.74;
      const items=[
        {name:'Mobil 1 Advanced Fuel Economy Full Synthetic 0W-16',category:'engine_oil',partNum:'B07Y5MG3MX',store:oil?.store||'Amazon',price:oilCost,qty:1,useInOilAvg:true,note:'Previously purchased stock. Cost allocated per 5-quart jug from saved purchase records; actual refill volume not confirmed.'},
        {name:'Bosch 3311 Premium Oil Filter',category:'oil_filter',partNum:'3311',store:filter?.store||'RockAuto',price:filterCost,qty:1,useInOilAvg:true,note:'Identified from owner photo. Landed stock cost includes the original order allocation.'}
      ];
      data.push({id,date:'2026-12-01',mi:73026,type:'oil',shop:'DIY · Previously purchased supplies',desc:'DIY engine oil and filter change completed at 73,026 miles. Mobil 1 Advanced Fuel Economy full synthetic SAE 0W-16 from previously purchased stock; Bosch 3311 Premium Oil Filter confirmed by photo. Existing ValvoMax drain valve retained. Actual refill quantity not confirmed. Cost allocates previously purchased supplies, not a new purchase today.',cost:Math.round((oilCost+filterCost)*100)/100,items,inventoryUses:[],builtin:false});
      save(data);
      [oil,filter].filter(Boolean).forEach(part=>{
        part.qtyOnHand=Math.max(0,Number(part.qtyOnHand||0)-1);
        part.note=(part.note||'')+' Used one for DIY oil service Dec 1, 2026 at 73,026 miles.';
      });
      saveInventory(inventory);
      if(typeof syncMasterPartsFromInventory==='function')syncMasterPartsFromInventory();
    }
    // This is a historical service baseline, never a reason to lower a newer reading.
    if(getMi()<73026)setMi(73026,{source:'entry',entryId:existing?.id||id,allowLower:false});
    localStorage.setItem(key,'1');
    if(typeof renderAll==='function')renderAll();
    if(typeof renderParts==='function')renderParts();
  }
  if(document.readyState==='complete')apply();else window.addEventListener('load',apply,{once:true});
})();
