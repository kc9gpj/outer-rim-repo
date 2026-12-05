(()=>{
  const screens=[
    ["menu",".briefing"],["shop",".shop-scroll"],["lobby","#lobby-rooms"],["modal",".dialog"]
  ];
  for(const [id,selector] of screens){
    const screen=document.getElementById(id);
    const nav=document.createElement("nav");
    nav.className="view-pages";nav.hidden=true;nav.setAttribute("aria-label","Pages");
    nav.innerHTML='<button class="secondary" type="button" aria-label="Previous page">Previous</button><span aria-live="polite"></span><button class="secondary" type="button" aria-label="Next page">Next</button>';
    const [prev,next]=nav.querySelectorAll("button"),label=nav.querySelector("span");
    let panel,page=0,total=1,frame=0,section="";
    function turn(index){
      page=Math.max(0,Math.min(index,total-1));
      panel.scrollLeft=page*panel.clientWidth;
      panel.scrollTop=0;
      prev.disabled=page===0;next.disabled=page===total-1;
      const count=(page+1)+" / "+total;
      if(label.textContent!==count)label.textContent=count;
    }
    function layout(){
      frame=0;
      const current=screen.querySelector(selector);
      if(screen.hidden||!current?.getClientRects().length){nav.hidden=true;page=0;return}
      const key=id==="menu"?screen.className:"";
      if(panel!==current||section!==key)page=0;
      section=key;panel=current;
      if(nav.previousElementSibling!==panel)panel.after(nav);
      panel.classList.remove("paged-view");nav.hidden=true;
      if(panel.scrollHeight<=panel.clientHeight+1){panel.scrollLeft=0;page=0;return}
      nav.hidden=false;panel.classList.add("paged-view");
      total=Math.max(1,Math.round(panel.scrollWidth/panel.clientWidth));
      turn(page);
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(layout)}
    nav.addEventListener("click",e=>e.stopPropagation());
    nav.addEventListener("keydown",e=>{
      if(e.key==="Enter"||e.key===" ")e.stopPropagation();
    });
    prev.onclick=()=>turn(page-1);next.onclick=()=>turn(page+1);
    screen.addEventListener("focusin",e=>{
      if(!panel?.contains(e.target)||nav.hidden)return;
      const box=panel.getBoundingClientRect(),item=e.target.getBoundingClientRect();
      const rotated=matchMedia("(pointer:coarse) and (orientation:portrait)").matches;
      const offset=rotated?item.top-box.top:item.left-box.left;
      turn(Math.floor((panel.scrollLeft+offset+1)/panel.clientWidth));
    });
    screen.addEventListener("toggle",schedule,true);
    screen.addEventListener("load",schedule,true);
    new MutationObserver(changes=>{
      if(changes.some(c=>!nav.contains(c.target)&&
        !(c.type==="attributes"&&c.attributeName==="class"&&c.target===panel)&&
        (c.type!=="childList"||[...c.addedNodes,...c.removedNodes].some(n=>n!==nav))))schedule();
    }).observe(screen,{subtree:true,childList:true,attributes:true,attributeFilter:["class","hidden","open"]});
    new ResizeObserver(schedule).observe(screen);
    window.addEventListener("resize",schedule);
    window.visualViewport?.addEventListener("resize",schedule);
    schedule();
  }
})();
