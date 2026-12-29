// Compara arranjos das três antenas do Spectre no modelo 3D do estudo do Apex 5".
// Uso: node scripts/spectre-antenas.mjs <assembly.glb>
// ESTIMATIVA, com base em:
//  [1] Badi, Rajan e Camp, IEEE Trans. Veh. Technol. 69(12), 2020, doi 10.1109/TVT.2020.3031872: medições a 2,5 GHz num drone com placas e braços de carbono.
//  [2] ITU-R P.526-16, itens 4.1 (eq. 29 e 31) e 5.1 (eq. 72): sinal que contorna um obstáculo de tamanho finito.
// Antena: dipolo de meia onda. Carbono, metal e placas: opacos. O sinal contorna o obstáculo pelos quatro lados [2], com ângulos maiores que os 12 graus
// para os quais a norma foi feita, e perto da antena: por isso o resultado é conferido com [1]. Espalhamento do corpo: piso de -14 dB ([1] e o artigo
// anterior do grupo mediram 13 a 16 dB entre polarizações cruzadas sem o corpo no caminho). Serve para comparar posições, não para prever alcance.
import fs from 'node:fs';
const b=fs.readFileSync(process.argv[2]),jl=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+jl)),bin=b.subarray(20+jl+8),r=Math.PI/180;
const mul=(a,c)=>{const o=Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*c[j*4+k];return o};
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const loc=n=>{if(n.matrix)return n.matrix;const[t,q,s]=[n.translation||[0,0,0],n.rotation||[0,0,0,1],n.scale||[1,1,1]],[x,y,z,w]=q;
 return[(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,...t,1]};
const pecas={};
const le=(i)=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],o=(v.byteOffset||0)+(a.byteOffset||0),c={SCALAR:1,VEC3:3}[a.type],T={5126:[4,'readFloatLE'],5125:[4,'readUInt32LE'],5123:[2,'readUInt16LE']}[a.componentType],st=v.byteStride||c*T[0],r=[];
 for(let k=0;k<a.count;k++)for(let j=0;j<c;j++)r.push(bin[T[1]](o+k*st+j*T[0]));return r};
const anda=(i,m,nome)=>{const n=g.nodes[i],mm=mul(m,loc(n)),nm=(n.name&&!/^(=|mesh|solid)/i.test(n.name))?n.name.split('.')[0]:nome;
 if(n.mesh!=null)for(const p of g.meshes[n.mesh].primitives){const v=le(p.attributes.POSITION),ix=le(p.indices),w=[];for(let k=0;k<v.length;k+=3){const[x,y,z]=[v[k],v[k+1],v[k+2]],q=[0,1,2].map(e=>mm[e]*x+mm[4+e]*y+mm[8+e]*z+mm[12+e]);w.push([q[0],-q[2],q[1]])}
  (pecas[nm]??=[]).push(...Array.from({length:ix.length/3},(_,k)=>[w[ix[3*k]],w[ix[3*k+1]],w[ix[3*k+2]]]))}
 for(const c of n.children||[])anda(c,mm,nm)};
for(const i of g.scenes[g.scene||0].nodes)anda(i,I,'?');
const vs=new Set();for(const t of Object.values(pecas))for(const q of t)for(const p of q)vs.add(p);let mx=0;for(const p of vs)mx=Math.max(mx,...p.map(Math.abs));if(mx<5)for(const p of vs)for(let e=0;e<3;e++)p[e]*=1000;
const cx=n=>{const l=[1e9,1e9,1e9],h=[-1e9,-1e9,-1e9];for(const q of pecas[n])for(const p of q)for(let e=0;e<3;e++){l[e]=Math.min(l[e],p[e]);h[e]=Math.max(h[e],p[e])}return[l,h]};
const D=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2],X=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]],M=(a,c)=>[a[0]-c[0],a[1]-c[1],a[2]-c[2]],N=a=>{const m=Math.hypot(...a);return a.map(x=>x/m)};
// tapam: carbono (braços também), metal e eletrônica. Colunas, hélices, cabos e plástico impresso ficam de fora.
const tri=Object.entries(pecas).filter(([n])=>/^(placa_|braco_|bateria|esc|controladora|eu2|gps|motor|chapa|dissip|camera_|lente|chave)/.test(n)).flatMap(([,t])=>t).map(t=>({t,e:M(t[1],t[0]),f:M(t[2],t[0]),c:[0,1,2].map(k=>(t[0][k]+t[1][k]+t[2][k])/3)}));
const no=(l)=>{const a=[1e9,1e9,1e9],h=[-1e9,-1e9,-1e9];for(const q of l)for(const p of q.t)for(let k=0;k<3;k++){a[k]=Math.min(a[k],p[k]);h[k]=Math.max(h[k],p[k])}if(l.length<=6)return{a,h,l};
 const w=h.map((x,k)=>x-a[k]),k=w.indexOf(Math.max(...w)),o=[...l].sort((x,y)=>x.c[k]-y.c[k]),m=o.length>>1;return{a,h,e:no(o.slice(0,m)),d:no(o.slice(m))}};
const raiz=no(tri);
const dist=(o,d)=>{let melhor=Infinity;const iv=d.map(x=>1/(Math.abs(x)<1e-12?1e-12:x)),pilha=[raiz];while(pilha.length){const n=pilha.pop();let u=0,v=melhor;for(let k=0;k<3;k++){const p=(n.a[k]-o[k])*iv[k],q=(n.h[k]-o[k])*iv[k];u=Math.max(u,Math.min(p,q));v=Math.min(v,Math.max(p,q))}if(u>v)continue;
 if(n.l){for(const{t,e,f}of n.l){const h=X(d,f),k=D(e,h);if(Math.abs(k)<1e-9)continue;const s=M(o,t[0]),a=D(s,h)/k;if(a<0||a>1)continue;const z=X(s,e),c=D(d,z)/k;if(c<0||a+c>1)continue;const w=D(f,z)/k;if(w>.5&&w<melhor)melhor=w}}else pilha.push(n.e,n.d)}return melhor};
const J=v=>v<=-.78?0:6.9+20*Math.log10(Math.sqrt((v-.1)**2+1)+v-.1);                      // [2] eq. 31
const PASSO=4;
// perda (fração de potência) para o piloto longe, na direção d: ângulo até a borda do obstáculo em quatro sentidos
const perda=(o,d,lam)=>{const u=N(Math.abs(d[2])<.9?X(d,[0,0,1]):X(d,[0,1,0])),w=X(d,u),t0=dist(o,d);let soma=0,pior=0;
 for(const q of[u,w,u.map(x=>-x),w.map(x=>-x)]){let t=t0;for(let a=PASSO;a<=90;a+=PASSO){const e=d.map((x,k)=>x*Math.cos(a*r)+q[k]*Math.sin(a*r)),k=dist(o,e);
  if(t0<Infinity){if(k===Infinity||a>90-PASSO){soma+=10**(-J((a-PASSO/2)*r*Math.sqrt(2*t/lam))/10);break}t=k}                 // [2] eq. 29, com o piloto no infinito
  else{if(a>48)break;if(k<Infinity){pior=Math.max(pior,J(-(a-PASSO/2)*r*Math.sqrt(2*k/lam)));break}}}}
 return t0<Infinity?Math.min(1,soma):10**(-pior/10)};                                         // [2] eq. 72: soma das potências
const corpo=(v,p)=>{const c=Math.cos(p*r),s=Math.sin(p*r);return[v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c]}; // do mundo para o corpo, com o nariz p graus para baixo
const caso=(p,az,el)=>({p,az,el,d:corpo([Math.sin(az*r)*Math.cos(el*r),Math.cos(az*r)*Math.cos(el*r),-Math.sin(el*r)],p),z:corpo([0,0,1],p)});
const casos=[];for(const p of[0,10,20,30])for(let az=0;az<360;az+=15)for(const el of[5,15,30,45,60])casos.push(caso(p,az,el));
const PISO=10**-1.4;
const pot=(a,k,sombra=true)=>{const e=a.eixo,c=D(e,k.d),s=Math.sqrt(Math.max(1e-6,1-c*c));let G=Math.cos(Math.PI/2*c)/s;
 if(a.linear){const q=N(e.map((x,i)=>x-c*k.d[i])),zz=D(k.z,k.d),v=N(k.z.map((x,i)=>x-zz*k.d[i]));G*=D(q,v)}
 let L=0;for(const t of[-1/3,0,1/3])L+=sombra?perda(a.c.map((x,i)=>x+e[i]*t*a.comp),k.d,a.lam)/3:1/3;return G*G*L+PISO};
const dB=x=>10*Math.log10(x),media=v=>v.reduce((a,c)=>a+c,0)/v.length;
const setor=c=>{const a=Math.min(c.az,360-c.az);return a<=45?'volta':a>=135?'embora':'lado'};
const avalia=(nome,ants)=>{const v=casos.map(c=>dB(Math.max(...ants.map(a=>pot(a,c))))),o=[...v].sort((a,c)=>a-c),m=s=>media(v.filter((_,k)=>setor(casos[k])===s)).toFixed(1);
 console.log(nome.padEnd(46),'media',media(v).toFixed(1),' pior 10%',o[Math.floor(v.length*.1)].toFixed(1),' embora',m('embora'),' lado',m('lado'),' voltando',m('volta'))};
const inc=(tras,lado=0)=>N([Math.sin(lado*r)*Math.cos(tras*r),-Math.sin(tras*r),Math.cos(lado*r)*Math.cos(tras*r)]);
const C=(c,e)=>({c,eixo:e,comp:40,linear:true,lam:122}),V=(c,e)=>({c,eixo:e,comp:12,lam:52});
const P=(s,p,e,L)=>[0,1,2].map(i=>[s*p[0],p[1],p[2]][i]+e[i]*L);
const par=(tras,lado,p,L)=>[1,-1].map(s=>{const e=inc(tras,s*lado);return V(P(s,p,e,L),e)});
const controle={'atrás, junto da cauda, para baixo':[C([0,-87.3,23.9],inc(0))],'atrás, recuada 31 mm (a do desenho)':[C([0,-118,23.9],inc(0))],'junto da cauda, ponta 35 para trás':[C([0,-98.8,27.5],inc(-35))],
 'torre: haste de 80 a 120 mm':[C([0,-87.3,100],inc(0))],'torre: haste de 110 a 150 mm':[C([0,-87.3,130],inc(0))],'ao lado da placa do celular':[C([46,0,15],inc(0))],'em cima, na frente da bateria':[C([0,52,74],inc(0))]};
const video={'V a 35 para trás (a do desenho)':par(35,35,[13,-77,32],33),'V a 20 para trás':par(20,35,[13,-77,32],33),'V na torre, cabeças a ~100 mm':[1,-1].map(s=>{const e=inc(20,s*35);return V([s*18,-100,100],e)})};
const parte=process.argv[3];
if(!parte||parte==='conferir'){
 console.log('controle do método: antena 400 mm abaixo, perda',dB(media(casos.map(c=>perda([0,0,-400],c.d,122)))).toFixed(1),'dB; parede sem fim, no rasante (v=0):',J(0).toFixed(1),'dB (norma: 6,0)');
 console.log('girar o drone de costas, só o efeito do corpo, antena em pé atrás (dB). Medido em [1]: 1 a 2,5 a 3 graus e 5 a 7,5 a 55 graus');
 for(const[n,a]of[...Object.entries(controle).slice(0,2),['para cima, na borda de trás (como em [1])',[C([0,-78,68],inc(0))]]]){const f=(az,el)=>media([-20,-10,0,10,20].map(x=>dB([-1/3,0,1/3].reduce((s,t)=>s+perda(a[0].c.map((q,i)=>q+a[0].eixo[i]*t*40),caso(0,az+x,el).d,122)/3,0))));
  console.log('  '+n.padEnd(38),[3,23,55].map(el=>el+' graus: '+(f(180,el)-f(0,el)).toFixed(1)).join('   '))}}
if(!parte||parte==='controle'){console.log('CONTROLE 2,4 GHz (dB)');for(const[n,a]of Object.entries(controle))avalia(n,a)}
if(!parte||parte==='video'){console.log('VÍDEO 5,8 GHz, a melhor das duas (dB)');for(const[n,a]of Object.entries(video))avalia(n,a)}
