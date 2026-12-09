(()=>{
  for(const [id,containerSelector,contentSelector] of [
    ["unlocks",".unlock-space","#unlock-list"],["menu",".briefing",":scope > section"],["shop",".shop-scroll","#shop-content"],["modal","#modal",".dialog"],["lobby",".lobby-content","#lobby-rooms"]
  ]){
    const screen=document.getElementById(id);
    let frame=0;
    function fit(){
      frame=0;
      const container=screen.matches(containerSelector)?screen:screen.querySelector(containerSelector);
      if(!container.clientHeight)return;
      const content=[...container.querySelectorAll(contentSelector)].find(el=>el.getClientRects().length);
      if(!content)return;
      const style=getComputedStyle(container);
      const available=container.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
      if(available<1)return;
      content.style.zoom=1;
      if(id==="menu"&&content.classList.contains("operation"))return;
      if(content.offsetHeight<=available)return;
      let low=0,high=1;
      for(let attempt=0;attempt<9;attempt++){
        const zoom=(low+high)/2;
        content.style.zoom=zoom;
        if(content.offsetHeight*zoom<=available-1)low=zoom;
        else high=zoom;
      }
      content.style.zoom=low||high;
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(fit)}
    const observer=new MutationObserver(schedule);
    observer.observe(screen,{subtree:true,childList:true,attributes:true,attributeFilter:["open","hidden","class"]});
    new ResizeObserver(schedule).observe(id==="menu"?screen.querySelector(containerSelector):screen);
    screen.addEventListener("toggle",schedule,true);
    window.addEventListener("resize",schedule);
    schedule();
  }
})();
