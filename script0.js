
// v9.79.2 MAIN: preserve the TEST interface while routing API and uploaded assets to MAIN API.
(function(){
  const API='https://api.mamburaotalipapa.com';
  const nativeFetch=window.fetch.bind(window);
  const toApiUrl=(value)=>{
    if(typeof value!=='string') return value;
    if(value.startsWith('/api/') || value.startsWith('/uploads/')) return API+value;
    return value;
  };
  window.fpApiUrl=toApiUrl;
  window.fetch=function(input,init){
    const raw=typeof input==='string'?input:(input instanceof URL?input.href:(input&&input.url));
    const target=toApiUrl(raw);
    if(target!==raw){
      const options={...(init||{}),credentials:'include'};
      if(input instanceof Request) return nativeFetch(new Request(target,input),options);
      return nativeFetch(target,options);
    }
    return nativeFetch(input,init);
  };
})();
