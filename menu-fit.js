(()=>{
  for(const [id,containerSelector,contentSelector] of [
    ["menu",".briefing",":scope > section"],["shop",".shop-scroll","#shop-content"],["modal","#modal",".dialog"]
  ]){
    const screen=document.getElementById(id);
    let frame=0;
    function fit(){
      frame=0;
      const container=containerSelector==="#modal"?screen:screen.querySelector(containerSelector);
      if(!container.clientHeight)return;
      const content=[...container.querySelectorAll(contentSelector)].find(el=>el.getClientRects().length);
      if(!content)return;
      const style=getComputedStyle(container);
      const available=container.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
      if(available<1)return;
      content.style.zoom=1;
      if(id==="menu"){
        container.classList.remove("compact-setup");
        container.classList.toggle("compact-setup",content.offsetHeight>available*1.2);
      }
      if(id==="shop"){
        container.classList.remove("compact-shop");
        container.classList.toggle("compact-shop",content.offsetHeight>available);
      }
      let zoom=1;
      for(let attempt=0;attempt<3;attempt++){
        const height=content.offsetHeight;
        if(height*zoom<=available+1)break;
        zoom=Math.min(1,(available-1)/height);
        content.style.zoom=zoom;
      }
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(fit)}
    const observer=new MutationObserver(changes=>{if(changes.some(c=>c.type!=="attributes"||!c.target.matches(".shop-scroll,.briefing")))schedule()});
    observer.observe(screen,{subtree:true,childList:true,attributes:true,attributeFilter:["open","hidden","class"]});
    new ResizeObserver(schedule).observe(id==="menu"?screen.querySelector(containerSelector):screen);
    screen.addEventListener("toggle",schedule,true);
    window.addEventListener("resize",schedule);
    schedule();
  }
})();
