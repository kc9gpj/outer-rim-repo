(()=>{
  const groups=["Operatives","Sectors","Weapons","Passives","Relics","Doctrines","Shop"];
  let current=groups[0];
  function rows(group){
    const p=Campaign.profile(),j=p.journal;
    const owns=id=>j.owned.includes(id)||Campaign.bank().crew.includes(id);
    const counter=(value,goal,unit)=>Math.min(value||0,goal).toLocaleString("en-US")+" / "+goal.toLocaleString("en-US")+" "+unit;
    if(group==="Operatives")return rosterOrder.map(id=>{
      const hint=Campaign.unlockHint(id,p,false);
      const counts={5:[1,1000,"HP recovered"],16:[2,3000,"troopers defeated"],17:[3,3000,"horned sentries defeated"]};
      const metric=counts[id];
      return [pilots[id].name,!hint,!hint?"Recruited":metric&&!j.eligible.includes(id)?counter(j.totals[metric[0]],metric[1],metric[2]):hint];
    });
    if(group==="Sectors")return sectorOrder.map(id=>{
      const done=j.maps.includes(id),progress=done?"":Campaign.sectorUnlockPlan(id,j).progress;
      return [worlds[id][0],done,[Campaign.sectorType(id),Campaign.sectorProgress(id,j),progress].filter(Boolean).join(" · ")];
    });
    if(group==="Relics"){
      const hints=["Find on Hoth or Death Star","Find on Endor","Find on Endor","Find on Geonosis","Find on Geonosis","Find on Ord Mantell","Buy from the merchant for 10,000 credits","Follow the passage on Ilum","Defeat the Dathomir guardian","Defeat the Mustafar testament keeper with the Kyber Signet",counter(j.collection.filter(k=>!k.startsWith("supply/")).length,50,"equipment entries")];
      return Campaign.relicNames.map((name,id)=>[name,j.relics.includes(id),j.relics.includes(id)?"Recovered":hints[id]]);
    }
    if(group==="Doctrines")return Doctrine.list.map(d=>[d.name+" · "+d.subtitle,j.doctrines.includes(d.id),j.doctrines.includes(d.id)?"Recovered":"Search "+Galaxy.worlds[d.world][0]]);
    if(group==="Shop"){
      const recall=Campaign.forceRecallSteps(j);
      const rows=[
        ...["redraw","skip","prism"].map(id=>[Campaign.upgrades[id].name,Campaign.shopCap(id,j)>0,Campaign.shopRequirement(id,0)]),
        ["Force Recall",recall.every(step=>step.done),recall.map(step=>(step.done?"✓ ":"○ ")+step.text).join(" · ")],
        ...Campaign.banishMilestones.map((goal,i)=>[Campaign.upgrades.banish.name+" rank "+(i+1),Campaign.shopCap("banish",j)>i,counter(j.collection.length+j.relics.length,goal,"collection entries")])
      ];
      return rows.map(([name,earned,hint])=>[name,earned,earned?"Unlocked":hint]);
    }
    const hints={
      stasisBeam:"Find an Ion charge",throw:"Find a seismic charge or a Geonosis gunship pickup",pulse:counter(j.totals[5],5,"bacta pickups"),rockets:counter(j.totals[4],20,"caches opened"),lightning:counter(j.totals[0],5000,"enemies defeated"),disc:counter(j.totals[2],3000,"troopers defeated"),booma:counter(j.totals[3],3000,"horned sentries defeated"),
      mind:"Survive 20 minutes",goldWing:"Survive 10 minutes",redWing:"Reach Gold Squadron VII",caster:"Survive 5 minutes with Chewbacca",fault:"Survive 15 minutes with Kit Fisto",staff:"Survive 15 minutes with Maul",sundering:"Survive 15 minutes with Anakin",dl44:"Survive 10 minutes with Han",holdout:"Survive 15 minutes with Han",
      core:"Survive 1 minute",bacta:"Survive 5 minutes with Ahsoka",cell:"Hold six different weapons",emitter:"Reach Incendiary Grenade IV",accelerator:"Reach Voltaic Orbit IV",stasis:"Reach Bowcaster VII",splitter:"Reach E-11 VII",boots:"Reach operative level 5",archive:"Reach operative level 10",magnet:"Find a tractor beacon",luck:"Find a lucky clover",ration:"Find a Salvage Contract",beacon:"Survive 30 minutes with Grievous",rescue:"Survive 20 minutes with Luke",vault:"Hold six evolved weapons"
    };
    const items=group==="Weapons"?Galaxy.data.weaponIDs:Galaxy.data.passiveIDs;
    return Object.keys(items).map(id=>{
      let earned=Galaxy.startingDraft.includes(id)||j.draftUnlocks?.includes(id),hint=hints[id];
      if(["silverFocus","goldFocus","wardShard","wrathShard"].includes(id)){earned=j.relics.includes(7);hint="Recover the Kyber Signet for field pickups"}
      if(id==="vault")earned||=j.vaultUnlocked;
      if(id==="darts"){earned=owns(18);hint="Recruit Jango Fett"}
      if(id==="handBlades"){earned=owns(19)||j.collection.includes(id)||j.collection.includes("twins+");hint="Recruit Mara Jade or evolve Ahsoka’s Fulcrum blades"}
      if(id==="flechettes"||id==="plasmaDarts"){earned=j.collection.includes(id);hint="Upgrade "+gear[id==="flechettes"?"darts":"flechettes"][0]+" to VI, then open a chest"}
      return [gear[id][0],!!earned,earned?"Available":hint];
    });
  }
  function render(){
    const entries=rows(current),earned=entries.filter(([,done])=>done).length;
    const remaining=$("remaining-only").getAttribute("aria-pressed")==="true";
    $("unlock-count").textContent=earned+" / "+entries.length+" unlocked";
    $("unlock-progress").max=entries.length;$("unlock-progress").value=earned;
    $("unlock-list").replaceChildren(...entries.filter(([,done])=>!remaining||!done).map(([name,done,hint])=>{
      const li=document.createElement("li"),label=document.createElement("strong"),detail=document.createElement("small");
      label.textContent=name;detail.textContent=hint;
      li.classList.toggle("earned",done);li.append(label,detail);return li;
    }));
    if(!$("unlock-list").children.length){
      const li=document.createElement("li");li.textContent="All "+current.toLowerCase()+" unlocked.";$("unlock-list").append(li);
    }
    $("unlock-space").scrollTop=0;
    for(const b of $("unlock-groups").children)b.setAttribute("aria-pressed",String(b.textContent===current));
  }
  $("remaining-only").onclick=()=>{
    const button=$("remaining-only");
    button.setAttribute("aria-pressed",button.getAttribute("aria-pressed")!=="true");render();
  };
  for(const group of groups){
    const b=document.createElement("button");b.className="secondary";b.textContent=group;
    b.onclick=()=>{current=group;render()};$("unlock-groups").append(b);
  }
  $("title-unlocks").onclick=()=>{$("menu").hidden=true;$("unlocks").hidden=false;render();$("unlock-groups").querySelector('[aria-pressed="true"]').focus()};
  $("unlocks-back").onclick=()=>{$("unlocks").hidden=true;$("menu").hidden=false;$("title-unlocks").focus()};
  window.addEventListener("campaignchange",()=>{if(!$("unlocks").hidden)render()});
})();
