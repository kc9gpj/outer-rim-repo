const Doctrine=(()=>{
  const list=[
    {id:"shiiCho",n:1,name:"Shii-Cho",subtitle:"The Way of the Saber",effect:"crit",world:0,x:2200,y:-1800,text:"Critical hits are enabled for every weapon and critical damage is doubled."},
    {id:"niman",n:2,name:"Niman",subtitle:"The Balance",effect:"empty",world:0,x:-2400,y:1900,text:"Gain +20% damage and -8% cooldown for each weapon slot left empty. Gain 3 rerolls, skips and banishes."},
    {id:"soresu",n:3,name:"Soresu",subtitle:"The Resilience",effect:"heal",world:0,x:0,y:2600,text:"Healing is doubled. Recovering health damages nearby enemies for the same amount."},
    {id:"ataru",n:4,name:"Ataru",subtitle:"The Acrobat",effect:"move",world:1,x:2300,y:0,text:"Weapon cooldowns fall by 25% while you are moving."},
    {id:"shien",n:5,name:"Shien",subtitle:"The Deflection",effect:"bounce",world:1,x:-2500,y:-1700,text:"Your projectiles bounce up to 3 times off enemies and walls."},
    {id:"djemSo",n:6,name:"Djem So",subtitle:"The Counterstrike",effect:"reflect",world:1,x:3600,y:0,text:"Armor also adds to weapon damage. Reflect 25% of damage taken back at the attacker."},
    {id:"juyo",n:7,name:"Juyo",subtitle:"The Ferocity",effect:"fury",world:2,x:2400,y:-2000,text:"Deal 25% more damage and take 15% more damage."},
    {id:"vaapad",n:8,name:"Vaapad",subtitle:"The Fury",effect:"execute",world:2,x:-2300,y:2100,text:"Deal 50% more damage to enemies below 30% health."},
    {id:"valor",n:9,name:"Force Valor",subtitle:"The Lesson",effect:"revive",world:2,x:2600,y:0,text:"Gain 1 revival. Each revival raises max health, armor, damage, area, duration and projectile speed."},
    {id:"meditation",n:10,name:"Battle Meditation",subtitle:"The Breathing Battle",effect:"duration",world:3,x:0,y:2700,text:"Weapon duration rises and falls between -50% and +50% over 10 seconds."},
    {id:"affinity",n:11,name:"Force Affinity",subtitle:"The Expanding Field",effect:"area",world:3,x:-233,y:-2600,text:"Weapon area rises and falls between -25% and +25% over 10 seconds."},
    {id:"telekinesis",n:12,name:"Telekinesis",subtitle:"The Current",effect:"speed",world:3,x:233,y:3200,text:"Projectile speed rises and falls between -50% and +50% over 10 seconds."},
    {id:"sense",n:13,name:"Force Sense",subtitle:"The Call",effect:"magnet",world:4,x:0,y:-2600,text:"Every 2 minutes, pull XP, supplies and field upgrades toward you. Relics, doctrines, ciphers and guarded upgrades stay put."},
    {id:"alchemy",n:14,name:"Sith Alchemy",subtitle:"The Appetite",effect:"season",world:4,x:2400,y:1900,text:"XP gain, luck, credit gain and enemy strength double for 2 minutes out of every 4."},
    {id:"creed",n:15,name:"Mandalorian Creed",subtitle:"The Resource",effect:"gold",world:5,x:-2500,y:0,text:"Coins restore health as you collect them, and coin bags trigger Gold Fever."},
    {id:"resonance",n:16,name:"Kyber Resonance",subtitle:"The Echo",effect:"zones",world:5,x:2500,y:0,text:"Weapons leave damaging zones around you. Their size follows pickup range and their damage follows projectile count."},
    {id:"shatterpoint",n:17,name:"Shatterpoint",subtitle:"The Seam",effect:"amount",world:6,x:0,y:2600,text:"Weapons fire one extra projectile and your starting weapon fires three. Force pulse, Force Push, Force Surge and Force Stasis cast once and gain nothing."},
    {id:"twins",n:18,name:"Twin Blades",subtitle:"The Counterpart",effect:"pairs",world:6,x:2300,y:-2300,text:"Weapons with a counterpart come with it, at no extra slot."}
  ];
  const byId=new Map(list.map(d=>[d.id,d]));
  const effects=new Map(list.map(d=>[d.effect,d]));
  function unlocked(journal){return new Set((Array.isArray(journal?.doctrines)?journal.doctrines:[]).filter(id=>byId.has(id)))}
  function slots(journal,inverse=false){const n=unlocked(journal).size;return (n>=12?3:n>=6?2:1)+(inverse?1:0)}
  function selectable(profile){
    const owned=unlocked(profile?.journal);
    return list.filter(d=>owned.has(d.id));
  }
  function chosen(profile,inverse=false){
    const owned=unlocked(profile?.journal),limit=slots(profile?.journal,inverse);
    return [...new Set(Array.isArray(profile?.doctrines)?profile.doctrines:[])].filter(id=>owned.has(id)).slice(0,limit);
  }
  function toggleSelection(profile,id,inverse=false){
    if(!unlocked(profile?.journal).has(id))return chosen(profile,inverse);
    const set=new Set(chosen(profile,inverse));
    if(set.has(id))set.delete(id);
    else{
      if(set.size>=slots(profile?.journal,inverse))set.delete(set.values().next().value);
      set.add(id);
    }
    return [...set];
  }
  function has(run,effect){return !!run?.doctrineEffects?.has?.(effect)}
  function mods(run){
    const active=run?.doctrineEffects;
    if(!active||!active.size)return {};
    const slotsLeft=run.survivor?Math.max(0,6-run.slotCount(true)):0;
    const out={might:1,cooldown:1,taken:1,crit:0,critMult:1,amount:0,startAmount:0,bounce:0,heal:1,reflect:0,area:1,duration:1,speed:1,gold:1,growth:1,luck:0,greed:1,curse:1};
    if(active.has("empty")){out.might+=slotsLeft*.2;out.cooldown*=Math.max(.4,1-slotsLeft*.08)}
    if(active.has("fury")){out.might*=1.25;out.taken*=1.15}
    if(active.has("crit")){out.crit+=.12;out.critMult*=2}
    if(active.has("heal"))out.heal*=2;
    if(active.has("amount"))out.amount+=1;
    if(active.has("sense"))out.magnetEvery=120;
    return out;
  }
  function reset(journal){
    journal.doctrines=Array.isArray(journal.doctrines)?journal.doctrines.filter(id=>byId.has(id)):[];
    return journal;
  }
  function grant(journal,id){
    if(!byId.has(id))return false;
    if(!Array.isArray(journal.doctrines))journal.doctrines=[];
    if(journal.doctrines.includes(id))return false;
    journal.doctrines.push(id);return true;
  }
  function hint(id){const d=byId.get(id);return d?"Search "+Galaxy.worlds[d.world][0]:"Unknown doctrine"}
  return {list,byId,effects,unlocked,slots,selectable,chosen,toggleSelection,mods,reset,grant,hint,total:list.length};
})();
if(typeof module!=="undefined")module.exports=Doctrine;
