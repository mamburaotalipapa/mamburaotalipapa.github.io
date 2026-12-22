
(function(){
  function saveVisibleBuyerCart(){
    try{
      if(typeof fpSaveCartForCurrentBuyer==='function') fpSaveCartForCurrentBuyer();
      const tracking=document.getElementById('trackOrderNumber');
      if(tracking&&tracking.value.trim()){localStorage.setItem('fpLastOrderNumber',tracking.value.trim().toUpperCase());}
    }catch(e){console.warn('State checkpoint skipped:',e)}
  }
  window.addEventListener('pagehide',saveVisibleBuyerCart,{capture:true});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')saveVisibleBuyerCart()});
})();

try{fpStartPresenceHeartbeat()}catch(e){console.warn("Presence heartbeat startup",e)}
