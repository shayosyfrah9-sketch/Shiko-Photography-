/* Shiko: tells which channel a lead came from, by adding one line to the visitor's own WhatsApp message.
   The visitor sees the line and can delete it. Kept for this tab only: no cookies, nothing sent to any service. */
(function(){
  var KEY="shiko-src";
  var NAMES={gbp:["פרופיל Google","Google profile"],google:["חיפוש Google","Google search"],chatgpt:["ChatGPT","ChatGPT"],gemini:["Gemini","Gemini"],
    claude:["Claude","Claude"],perplexity:["Perplexity","Perplexity"],bing:["Bing","Bing"],instagram:["אינסטגרם","Instagram"],
    facebook:["פייסבוק","Facebook"],oldsite:["האתר הישן","Old website"]};
  var HOSTS=[["chatgpt.com","chatgpt"],["chat.openai.com","chatgpt"],["gemini.google.com","gemini"],["claude.ai","claude"],["perplexity.ai","perplexity"],
    ["bing.com","bing"],["instagram.com","instagram"],["facebook.com","facebook"],["myportfolio.com","oldsite"]];
  function byHost(h){
    for(var i=0;i<HOSTS.length;i++) if(h===HOSTS[i][0]||h.slice(-HOSTS[i][0].length-1)==="."+HOSTS[i][0]) return HOSTS[i][1];
    return /^(www\.)?google\.(com|co\.[a-z]{2}|[a-z]{2})$/.test(h)?"google":"";
  }
  function find(){
    var s=(new URLSearchParams(location.search).get("utm_source")||"").toLowerCase();
    if(NAMES.hasOwnProperty(s)) return s;
    if(byHost(s)) return byHost(s);
    try{ return byHost(new URL(document.referrer).hostname); }catch(e){ return ""; }
  }
  var src=find();
  try{ if(src) sessionStorage.setItem(KEY,src); else src=sessionStorage.getItem(KEY)||""; }catch(e){}
  if(!NAMES.hasOwnProperty(src)) return;
  function tag(ev){
    var a=ev.target.closest&&ev.target.closest('a[href^="https://wa.me/"]'); if(!a) return;
    var u=new URL(a.href), en=document.documentElement.lang==="en", line=(en?"Found you via: ":"הגעתי דרך: ")+NAMES[src][en?1:0], m=u.searchParams.get("text")||"";
    if(m.indexOf(line)<0) a.href=u.origin+u.pathname+"?text="+encodeURIComponent((m?m+"\n":"")+line);
  }
  document.addEventListener("click",tag,true);
  document.addEventListener("auxclick",tag,true);
})();
