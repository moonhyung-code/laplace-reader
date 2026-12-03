// Decifrador de fontes sem mapa de caracteres: aprende código→letra comparando com OCR.
const Cipher=(()=>{
  const PUA=0xF0000;
  const ctrl=c=>c<32||(c>=0x7f&&c<0xa0)||(c>=0xe000&&c<0xf900);
  function newState(){return {fs:{},fm:{},sp:{}}}
  function stat(st,items){
    for(const it of items){const s=st.fs[it.fontName]||(st.fs[it.fontName]={c:0,t:0});
      for(const ch of it.str){const c=ch.codePointAt(0);if(c===32||c>=PUA)continue;s.t++;if(ctrl(c))s.c++}}
  }
  const isC=(st,f)=>{const s=st.fs[f];return !!s&&s.t>=6&&s.c/s.t>0.12};
  // troca o texto das fontes cifradas pelos códigos originais (lidos da lista de glifos)
  function recode(st,items,glyphs){
    // glyphs: [{f,u,c,op}] na ordem do conteúdo; um ponteiro por fonte
    const by={},ptr={},ly={};for(const g of glyphs)(by[g.f]||(by[g.f]=[])).push(g);
    const ws=u=>/^\s$/.test(u||''),P=c=>String.fromCodePoint(PUA+c);
    return items.map(it=>{
      if(!isC(st,it.fontName)||!it.str)return it;
      const G=by[it.fontName]||[];let g=ptr[it.fontName]||0,s='';
      const y=it.transform[5],h=Math.abs(it.transform[3])||10,same=ly[it.fontName]!=null&&Math.abs(ly[it.fontName]-y)<h*0.5;
      for(const ch of it.str){
        if(ch===' '){if(g<G.length&&ws(G[g].u)){s+=P(G[g].c);g++}else s+=' ';continue}
        let k=g;while(k<G.length&&k-g<40&&G[k].u!==ch)k++;
        if(k<G.length&&G[k].u===ch){for(let q=g;q<k;q++)if(ws(G[q].u))s+=P(G[q].c);s+=P(G[k].c);g=k+1}
        else s+=P(ch.codePointAt(0));
      }
      ptr[it.fontName]=g;ly[it.fontName]=y;
      return {...it,str:s};
    });
  }
  function lines(items){
    const L=[];let cur=null;
    for(const it of items){
      const y=it.transform[5],h=Math.abs(it.transform[3])||it.height||10;
      if(cur&&Math.abs(y-cur.y)>h*0.5){L.push(cur);cur=null}
      if(!cur)cur={y,items:[]};
      cur.items.push(it);
      if(it.hasEOL){L.push(cur);cur=null}
    }
    if(cur)L.push(cur);
    return L;
  }
  function units(line){
    const u=[];
    for(const it of line.items)for(const ch of it.str){const c=ch.codePointAt(0);
      if(c>=PUA)u.push({f:it.fontName,c:c-PUA});else if(!/\s/.test(ch))u.push({k:ch})}
    return u;
  }
  function vote(st,f,c,ch){const m=st.fm[f]||(st.fm[f]={});const v=m[c]||(m[c]={});v[ch]=(v[ch]||0)+1}
  function win(st,f,c){const v=st.fm[f]?.[c];if(!v)return null;let b=null,n=0,t=0;for(const k in v){t+=v[k];if(v[k]>n){n=v[k];b=k}}return n/t>=0.5?b:null}
  // aprende com uma página: linhas extraídas × linhas do OCR
  function ocrLines(t){return t.split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).map(x=>({sp:[...x],ns:[...x.replace(/ /g,'')]}))}
  function variants(st,u){
    const isSp=x=>x.f&&win(st,x.f,x.c)===' ';
    let a=0,b=u.length;while(a<b&&isSp(u[a]))a++;while(b>a&&isSp(u[b-1]))b--;
    const t=u.slice(a,b);
    const v=[{seq:t,o:'sp'},{seq:t.filter(x=>!isSp(x)),o:'ns'}];
    if(tops){const tp=tops;v.push({seq:t.filter(x=>!(x.f&&tp[x.f]===x.c)),o:'ns',top:1,tops:tp})}
    return v;
  }
  let tops=null;
  // código mais frequente de cada fonte na página: candidato a espaço enquanto o espaço não é conhecido
  function pageTops(st,E){
    const q={};for(const u of E)for(const x of u)if(x.f){(q[x.f]||(q[x.f]={}))[x.c]=(q[x.f][x.c]||0)+1}
    const r={};let any=false;
    for(const f in q){if(Object.keys(st.fm[f]||{}).some(c=>win(st,f,+c)===' '))continue;
      let b=null,n=0,t=0;for(const c in q[f]){t+=q[f][c];if(q[f][c]>n){n=q[f][c];b=+c}}
      if(t>=20&&n/t>0.1){r[f]=b;any=true}}
    return any?r:null;
  }
  function pair(st,E,O){
    const vars=E.map(u=>variants(st,u)),n=E.length,m=O.length,INF=1e9;
    const cost=(i,j)=>Math.min(6,...vars[i].map(v=>Math.abs(v.seq.length-O[j][v.o].length)));
    const D=Array.from({length:n+1},()=>new Float64Array(m+1).fill(INF)),P=Array.from({length:n+1},()=>new Int8Array(m+1));
    D[0][0]=0;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      if(i&&j){const c=D[i-1][j-1]+cost(i-1,j-1);if(c<D[i][j]){D[i][j]=c;P[i][j]=1}}
      if(i){const c=D[i-1][j]+4;if(c<D[i][j]){D[i][j]=c;P[i][j]=2}}
      if(j){const c=D[i][j-1]+4;if(c<D[i][j]){D[i][j]=c;P[i][j]=3}}
    }
    const out=[];for(let i=n,j=m;i||j;){const p=P[i][j];if(p===1){out.push([i-1,j-1]);i--;j--}else if(p===2)i--;else j--}
    return {pairs:out.reverse(),vars};
  }
  function learn(st,items,ocrText){
    const E=lines(items).map(units);
    const O=ocrLines(ocrText);
    if(!E.length||!O.length)return 0;
    tops=pageTops(st,E);
    const {pairs,vars}=pair(st,E,O);
    tops=null;
    let used=0;
    for(const [i,j] of pairs){
      if(!E[i].some(x=>x.f))continue;
      let pick=null,ps=-1,po=null;
      for(const v of vars[i]){const o=O[j][v.o];if(v.seq.length!==o.length)continue;
        let s=0,bad=0;v.seq.forEach((x,k)=>{const w=x.k||win(st,x.f,x.c);if(w){if(w===o[k])s++;else bad++}});
        if(bad<=Math.max(1,v.seq.length*0.08)&&s-bad*3>ps){ps=s-bad*3;pick=v;po=o}}
      if(!pick)continue;
      used++;
      pick.seq.forEach((x,k)=>{if(x.f)vote(st,x.f,x.c,po[k])});
      if(pick.top)for(const x of E[i])if(x.f&&pick.tops[x.f]===x.c)vote(st,x.f,x.c,' ');
    }
    return used;
  }
  function decode(st,items){
    let unknown=0,total=0;
    const out=items.map(it=>{
      if(![...it.str].some(ch=>ch.codePointAt(0)>=PUA))return it;
      const f=it.fontName;let s='',unk=0;
      for(const ch of it.str){const c=ch.codePointAt(0);
        if(c<PUA){s+=ch;continue}
        total++;const w=win(st,f,c-PUA);
        if(w)s+=w;else{unknown++;unk++;s+='◌'}
      }
      return {...it,str:s.replace(/ {2,}/g,' '),unk};
    });
    return {items:out,unknown,total};
  }
  // linhas que ainda têm códigos desconhecidos recebem o texto da linha correspondente do OCR
  function patch(st,items,ocrText){
    const L=lines(items),E=L.map(units),O=ocrLines(ocrText);
    const {pairs}=pair(st,E,O),map={};for(const [i,j] of pairs)map[i]=j;
    const dec=decode(st,items),idx=new Map(items.map((it,k)=>[it,k]));
    L.forEach((l,i)=>{
      const ks=l.items.map(it=>idx.get(it));
      if(!ks.some(k=>dec.items[k].unk))return;
      const j=map[i];
      const x0=l.items[0].transform[4],x1=Math.max(...l.items.map(t=>t.transform[4]+(t.width||0)));
      ks.forEach((k,n)=>{dec.items[k]={...dec.items[k],str:n===0&&j!=null?O[j].sp.join(''):'',unk:0,lineW:n===0?x1-x0:undefined}});
    });
    return dec.items;
  }
  return {newState,stat,isC,recode,learn,decode,patch,win};
})();
if(typeof module!=='undefined')module.exports=Cipher;
