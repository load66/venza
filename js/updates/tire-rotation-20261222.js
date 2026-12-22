/* Confirmed no-charge four-wheel tire service, Dec 22, 2026.
   Apply once on this device; leave the existing service log and inventory intact. */
(function(){
  'use strict';
  const key='vz_migration_20261222_rotation_74244_v1', id=2026122274244;
  const date='2026-12-22', miles=74244;
  function apply(){
    // Earlier install patches refer to their original next-rotation target.
    // The recurring schedule always calculates from the newest actual service.
    if(typeof RECURRING_RULES!=='undefined'){
      const rule=RECURRING_RULES.find(r=>r.id==='tires');
      if(rule)rule.note='Rotate every 5,000 mi / 6 mo from the latest recorded rotation or tire installation.';
    }
    try{
      if(!localStorage.getItem(key)){
        // Do not replace damaged data with factory defaults if parsing fails.
        const raw=localStorage.getItem('vz_log');
        const data=raw===null ? getData() : JSON.parse(raw);
        if(!Array.isArray(data))throw Error('Service log is not an array');
        const existing=data.find(e=>e && e.type==='tires' && e.date===date && Number(e.mi)===miles);
        // A collision with an unrelated record is not grounds for overwriting it.
        if(!existing && data.some(e=>e && String(e.id)===String(id)))throw Error('Service entry ID conflict');
        const entry=existing || {
          id,date,mi:miles,type:'tires',shop:"Sam's Club Tire & Battery Center",
          desc:'Four-wheel tire rotation and balance completed at no charge. All four tires recorded at 33 psi, lug torque 76 ft-lb on all wheels. Tread depth: front 11/32 in, rear 12/32 in. TPMS relearn/reset completed; battery and wipers tested good; vehicle stability test stable. Receipt instructs re-torquing lug nuts after the first 50 miles (74,294 mi); completion not recorded.',
          cost:0,link:'',items:[],inventoryUses:[],builtin:false
        };
        if(!existing){
          // Append only; preserve every prior stored entry as-is.
          const next=JSON.stringify([...data,entry]);
          localStorage.setItem('vz_log',next);
          if(localStorage.getItem('vz_log')!==next)throw Error('Service log save verification failed');
        }
        // Never replace a newer mileage, including when a later entry exists.
        const highest=data.reduce((n,e)=>Math.max(n,Number(e?.mi)||0),0);
        if(getMi()<miles && highest<=miles){
          setMi(miles,{source:'entry',entryId:entry.id,allowLower:false});
          if(getMi()<miles)throw Error('Mileage save verification failed');
        }
        localStorage.setItem(key,'1');
      }
    }catch(err){
      console.warn('Dec 22 tire service was not fully applied; existing records retained.',err);
    }
    if(typeof renderAll==='function')renderAll();
  }
  if(document.readyState==='complete')apply();else window.addEventListener('load',apply,{once:true});
})();
