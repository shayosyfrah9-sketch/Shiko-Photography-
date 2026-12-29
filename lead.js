/* Shiko: sends a booking form straight to Shay (email + MASTER CONTROL, as a hot lead). Used by index, world and classic.
   LEAD_URL = the "Web app" address of the Google Apps Script. It is a public address, not a secret. */
(function(){
  var LEAD_URL="";
  var id="";
  function src(){ try{ return sessionStorage.getItem("shiko-src")||""; }catch(e){ return ""; } }
  /* d: {name,phone,email,type,date,place,msg}. Resolves only when the server confirms the lead was saved. */
  window.shikoLead=function(d){
    if(!LEAD_URL) return Promise.reject(new Error("LEAD_URL missing"));
    /* the same id is kept until a send succeeds, so pressing Send again never creates a second lead */
    id=id||Date.now().toString(36)+Math.random().toString(36).slice(2,10);
    var b={id:id,lang:document.documentElement.lang,page:location.pathname,src:src()}, k;
    for(k in d) b[k]=d[k];
    var c=new AbortController(), t=setTimeout(function(){ c.abort(); },30000);
    /* text/plain keeps this a simple request: Apps Script does not answer CORS preflights */
    return fetch(LEAD_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(b),signal:c.signal})
      .then(function(r){ return r.json(); })
      .then(function(j){ if(!j||!j.ok) throw new Error("not saved"); id=""; })
      .then(function(){ clearTimeout(t); },function(e){ clearTimeout(t); throw e; });
  };
})();
