"""Tremor das câmeras do Spectre (ESTIMATIVA de 29/12/2026): vibração medida em outros drones + modelo das nossas peças.

Uso, com o Python do plugin de CAD no WSL (numpy, scipy, build123d), nesta pasta:
  tremor.py viga                                             controle: viga de resposta conhecida (~10 s)
  tremor.py pecas <pasta>                                    tira nariz, berço e suporte da tele do build.py (~45 s)
  tremor.py modos <pasta> nariz|tele <malha mm> <aperto mm> solto|pontas|firme <nariz>,<berço>    dureza em relação ao TPU; PETG = 24 (~30 s)
  tremor.py batida <pasta> [24,24]                            força de uma batida de frente (~40 s)
  tremor.py pixels <pasta>                                   balanço em pixels de todos os casos já calculados (~10 s)

Fontes: vibração pairando, Verma e outros, J. of Vibration and Control 2020, doi 10.1177/1077546320905494 (eq. 1: pico em 184 Hz);
nível calmo, 3,26 m/s2, arXiv 2606.19929; 5 polegadas com pico em 180 Hz, documentação do ArduPilot (IMU batch sampling);
PETG impresso, 0,5 a 1,65 GPa (PMC6680790, PMC12694470, PMC7918060; uso 1,2); TPU 95A impresso, ~45 MPa a 10 Hz e amortecimento ~0,10, doi 10.1002/elsc.70078 (50 MPa a ~180 Hz é extrapolação);
rotação da hélice 5x4,3x3, miniquadtestbench.com (110 a 610 Hz do mínimo ao máximo).
Limites: drone rígido, câmeras sem folga no encaixe, vibração igual nos três eixos, giro tirado de forças soltas nos quatro motores.
Não inclui a lente do estabilizador nem a do foco, que balançam dentro da câmera."""
import json, os, sys, time
# Elementos finitos em cubos (8 nós, modos incompatíveis) + corpos rígidos nas câmeras. mm, tonelada, s, N, MPa.
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sla

NU=0.45
SG=np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],float)
def hexa(h,nu=NU):
    """Ke para E=1 e Me para densidade 1, cubo de lado h."""
    lam=nu/((1+nu)*(1-2*nu)); mu=1/(2*(1+nu))
    D=np.diag([2*mu]*3+[mu]*3); D[:3,:3]+=lam
    g=1/np.sqrt(3); Kdd=np.zeros((24,24)); Kda=np.zeros((24,9)); Kaa=np.zeros((9,9)); Me=np.zeros((24,24))
    def Bm(dN):
        B=np.zeros((6,3*len(dN)))
        for i,(a,b,c) in enumerate(dN):
            B[:,3*i:3*i+3]=[[a,0,0],[0,b,0],[0,0,c],[b,a,0],[0,c,b],[c,0,a]]
        return B
    for x in (-g,g):
        for y in (-g,g):
            for z in (-g,g):
                p=np.array([x,y,z]); f=1+SG*p
                dN=np.stack([SG[:,0]*f[:,1]*f[:,2],SG[:,1]*f[:,0]*f[:,2],SG[:,2]*f[:,0]*f[:,1]],1)/8*(2/h)
                B=Bm(dN); G=Bm(np.diag(-2*p)*(2/h)); w=(h/2)**3
                Kdd+=B.T @ D @ B*w; Kda+=B.T @ D @ G*w; Kaa+=G.T @ D @ G*w
                N=np.kron((f[:,0]*f[:,1]*f[:,2]/8)[None,:],np.eye(3)); Me+=N.T @ N*w
    return Kdd-Kda @ np.linalg.solve(Kaa,Kda.T),Me
def preenche(v,t,org,h,n,sub=3):
    """fração de cada cubo ocupada por uma malha fechada (raios em z)."""
    nx,ny,nz=n; hs=h/sub; fr=np.zeros((nx*sub,ny*sub,nz)); ev={}
    P=v[t]; ox,oy=org[0]+hs*0.50013,org[1]+hs*0.49987
    for a,b,c in P:
        i0=max(0,int(np.ceil((min(a[0],b[0],c[0])-ox)/hs))); i1=min(nx*sub-1,int(np.floor((max(a[0],b[0],c[0])-ox)/hs)))
        j0=max(0,int(np.ceil((min(a[1],b[1],c[1])-oy)/hs))); j1=min(ny*sub-1,int(np.floor((max(a[1],b[1],c[1])-oy)/hs)))
        if i1<i0 or j1<j0: continue
        d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-12: continue
        X,Y=np.meshgrid(ox+hs*np.arange(i0,i1+1)-a[0],oy+hs*np.arange(j0,j1+1)-a[1],indexing='ij')
        u=(X*(c[1]-a[1])-(c[0]-a[0])*Y)/d; w=((b[0]-a[0])*Y-X*(b[1]-a[1]))/d
        I,J=np.nonzero((u>=0)&(w>=0)&(u+w<=1))
        for i,j in zip(I,J): ev.setdefault((i+i0,j+j0),[]).append(a[2]+u[i,j]*(b[2]-a[2])+w[i,j]*(c[2]-a[2]))
    zb=org[2]+h*np.arange(nz+1)
    for (i,j),z in ev.items():
        z=np.sort(z)
        if len(z)%2: z=z[:-1]
        for a,b in zip(z[::2],z[1::2]): fr[i,j]+=np.clip(np.minimum(b,zb[1:])-np.maximum(a,zb[:-1]),0,None)/h
    return fr.reshape(nx,sub,ny,sub,nz).mean((1,3))
class Modelo:
    def __init__(s,org,h,frac,dens,Erel=None,corte=0.25):
        """frac: ocupação de cada cubo; Erel: rigidez relativa (1 = TPU)."""
        s.h=h; s.org=np.array(org,float); n=frac.shape; Ke,Me=hexa(h)
        el=np.argwhere(frac>corte); s.el=el; f=frac[tuple(el.T)]; dens=dens[tuple(el.T)] if np.ndim(dens) else np.full(len(f),dens); e=f if Erel is None else f*Erel[tuple(el.T)]
        cant=((SG+1)/2).astype(int); N=(el[:,None,:]+cant[None]); idn=N[...,0]*(n[1]+1)*(n[2]+1)+N[...,1]*(n[2]+1)+N[...,2]
        u,inv=np.unique(idn,return_inverse=True); inv=inv.reshape(idn.shape); s.nn=len(u)
        s.xyz=s.org+h*np.stack([u//((n[1]+1)*(n[2]+1)),(u//(n[2]+1))%(n[1]+1),u%(n[2]+1)],1)
        g=(inv[:,:,None]*3+np.arange(3)).reshape(len(el),24); r=np.repeat(g,24,1).ravel(); c=np.tile(g,(1,24)).ravel()
        s.K=sp.csr_matrix((np.outer(e,Ke.ravel()).ravel(),(r,c)),shape=(3*s.nn,)*2)
        s.M=sp.csr_matrix((np.outer(f*dens,Me.ravel()).ravel(),(r,c)),shape=(3*s.nn,)*2)
        s.massa=(f*dens).sum()*h**3
    def monta(s,rig,fixo):
        """rig: [(mascara de nós, centro, massa, inércia 3x3)]; fixo: mascara nós x 3. Monta T: u = T q."""
        dono=-np.ones(s.nn,int)
        for k,(m,*_) in enumerate(rig): dono[m]=k
        livre=(~fixo)&(dono[:,None]<0); idx=-np.ones((s.nn,3),int); idx[livre]=np.arange(livre.sum()); nl=livre.sum()
        R,C,V=[],[],[]; I,J=np.nonzero(livre); R.append(3*I+J); C.append(idx[I,J]); V.append(np.ones(len(I)))
        for k,(m,c,_,_) in enumerate(rig):
            i=np.nonzero(m)[0]; d=s.xyz[i]-c; b=nl+6*k; o=np.ones(len(i))
            for a in range(3): R.append(3*i+a); C.append(np.full(len(i),b+a)); V.append(o)
            for (a,q,val) in ((0,4,d[:,2]),(0,5,-d[:,1]),(1,3,-d[:,2]),(1,5,d[:,0]),(2,3,d[:,1]),(2,4,-d[:,0])):
                R.append(3*i+a); C.append(np.full(len(i),b+q)); V.append(val)
        nq=nl+6*len(rig); T=s.T=sp.csr_matrix((np.concatenate(V),(np.concatenate(R),np.concatenate(C))),shape=(3*s.nn,nq))
        s.Kr=(T.T @ s.K @ T).tocsc(); M=(T.T @ s.M @ T).tolil(); s.nl=nl
        # influência do movimento da base (3 translações + 3 rotações em torno da origem do drone)
        x=s.xyz; Z=np.zeros(s.nn); RB=np.zeros((3*s.nn,6))
        for a in range(3): RB[a::3,a]=1
        RB[0::3,4]=x[:,2]; RB[0::3,5]=-x[:,1]; RB[1::3,3]=-x[:,2]; RB[1::3,5]=x[:,0]; RB[2::3,3]=x[:,1]; RB[2::3,4]=-x[:,0]
        F=T.T @ (s.M @ RB); s.rb=[]
        for k,(m,c,mm,In) in enumerate(rig):
            b=nl+6*k; Mb=np.zeros((6,6)); Mb[:3,:3]=mm*np.eye(3); Mb[3:,3:]=In
            Q=np.eye(6); X,Y,Zc=c; Q[:3,3:]=[[0,Zc,-Y],[-Zc,0,X],[Y,-X,0]]      # base -> corpo k
            for i in range(6):
                for j in range(6):
                    if Mb[i,j]: M[b+i,b+j]+=Mb[i,j]
            F[b:b+6]+=Mb @ Q; s.rb.append(Q)
        s.Mr=M.tocsc(); s.F=F; s.nrig=len(rig)
    def modos(s,n=24,E=1.0):
        t=time.time(); lu=sla.splu(s.Kr,permc_spec='MMD_AT_PLUS_A',diag_pivot_thresh=0.0,options=dict(SymmetricMode=True))
        op=sla.LinearOperator(s.Kr.shape,lu.solve); w,V=sla.eigsh(s.Kr,k=n,M=s.Mr,sigma=0,OPinv=op,which='LM'); o=np.argsort(w); s.w2,s.V=w[o],V[:,o]
        s.est=lu.solve(s.F); s.P=s.V.T @ s.F; s.t=time.time()-t; return np.sqrt(s.w2*E)/(2*np.pi)
    def resposta(s,f,E,eta,k):
        """movimento TOTAL do corpo k (6) por unidade de deslocamento da base (6), na frequência f; soma modal com correção estática."""
        w=2*np.pi*f; b=slice(s.nl+6*k,s.nl+6*k+6); lam=s.w2*E*(1+1j*eta); Vb=s.V[b]
        q=(Vb*(1/(lam-w*w)-1/lam)) @ s.P+s.est[b]/(E*(1+1j*eta)); return s.rb[k]+w*w*q


def viga():
    """Viga engastada de 40 x 4 x 4 mm, sozinha e com 6 g na ponta, contra a teoria."""
    E,rho,L,b=40.0,1.21e-9,40.0,4.0
    for h in (1.0,0.8):
        n=(round(L/h),round(b/h),round(b/h)); m=Modelo((0,-b/2,-b/2),h,np.ones(n),rho); fx=np.repeat((m.xyz[:,0]<1e-6)[:,None],3,1)
        m.monta([],fx); f=m.modos(4,E); I=b**4/12; A=b*b; f1=(1.8751**2)/(2*np.pi*L**2)*np.sqrt(E*I/(rho*A))
        ponta=np.abs(m.xyz[:,0]-L)<1e-6; mm=6e-6; m2=Modelo((0,-b/2,-b/2),h,np.ones(n),rho); m2.monta([(ponta,np.array([L,0,0.]),mm,np.eye(3)*1e-12)],fx); g=m2.modos(4,E)
        G=E/(2*(1+NU)); comp=L**3/(3*E*I)+L/(5/6*G*A); f2=np.sqrt(1/(comp*(mm+0.2357*rho*A*L)))/(2*np.pi)
        r=m2.resposta(1.0,E,0.1,0); print(f'h={h}: viga {f[0]:.2f} Hz (teoria {f1:.2f}); com 6 g na ponta {g[0]:.2f} Hz (teoria {f2:.2f}); a 1 Hz a ponta segue a base: {abs(r[2,2]):.4f}')


def pecas(saida):
    t0=time.time(); aqui=os.path.dirname(os.path.abspath(__file__)); saida=os.path.abspath(saida); os.chdir(aqui); sys.path.insert(0,aqui)
    s=open('build.py',encoding='utf-8').read(); c=s.index('# ------------------------------------------------------------------ conferências')
    sys.argv=['build.py','nada','--tele']; g={'__name__':'__main__','__file__':os.path.join(aqui,'build.py')}; exec(compile(s[:c],'build.py','exec'),g); fixas,eletronica,bateria,motores,helices,massa,MASSAS,M_BAT,DENS=[g[k] for k in ('fixas','eletronica','bateria','motores','helices','massa','MASSAS','M_BAT','DENS')]; print('montado',round(time.time()-t0),flush=True)
    os.makedirs(saida,exist_ok=True)
    tudo={x.label:x for x in list(fixas)+list(eletronica)+list(bateria)+list(motores)+list(helices)}
    for n in ('nariz','berco_principal','para_choque','camera_principal','camera_grande_angular','lente_kenko','suporte_tele','camera_teleobjetiva','janela_tele'):
        if n not in tudo: print('falta',n,[k for k in tudo][:60]); continue
        v,t=tudo[n].tessellate(0.03,0.2)
        np.savez(f'{saida}/{n}.npz',v=np.array([(p.X,p.Y,p.Z) for p in v]),t=np.array(t))
        b=tudo[n].bounding_box(); print(n,len(t),'vol',round(tudo[n].volume),'x',round(b.min.X,2),round(b.max.X,2),'y',round(b.min.Y,2),round(b.max.Y,2),'z',round(b.min.Z,2),round(b.max.Z,2),flush=True)
    # inércia do drone: cada peça como caixa cheia do tamanho dela
    I=np.zeros((3,3)); lista=[]
    for x in tudo.values():
        m=massa.get(x.label, MASSAS.get(x.label))
        if m is None: m=M_BAT if x.label=='bateria' else 0
        b=x.bounding_box(); lista.append((x.label,m,[(b.min.X+b.max.X)/2,(b.min.Y+b.max.Y)/2,(b.min.Z+b.max.Z)/2],[b.size.X,b.size.Y,b.size.Z]))
    lista.append(('fios',29.0,[0,-5,15],[60,60,20]))
    M=sum(l[1] for l in lista); cg=sum(l[1]*np.array(l[2]) for l in lista)/M
    for n,m,c,d in lista:
        r=np.array(c)-cg; d=np.array(d); I+=m*((r @ r)*np.eye(3)-np.outer(r,r))+m/12*np.diag([d[1]**2+d[2]**2,d[0]**2+d[2]**2,d[0]**2+d[1]**2])
    print('massa',round(M),'cg',cg.round(1),'I diag g.mm2',np.diag(I).round(),'raios de giro mm',np.sqrt(np.diag(I)/M).round(1),'bateria',[l for l in lista if 'bat' in l[0]])
    json.dump({'M':M,'cg':cg.tolist(),'I':I.tolist(),'dens':DENS,'XG':(g['nk'].BERCO_X+g['nk'].ORELHA_X[0])/2,'z_sup':g['nk'].Z_SUP},open(f'{saida}/drone.json','w')); print('s',round(time.time()-t0))


TUBO=4.4                                                   # raio do tubo do nariz nas colunas, com folga de malha


def modos(D,peca,h0,rc,base,dureza='1,1',so_batida=False):
    h0,rc,t0=float(h0),float(rc),time.time(); mn,mb=[float(v) for v in dureza.split(',')]
    le=lambda n:(lambda z:(z['v'],z['t']))(np.load(f'{D}/{n}.npz')); dr=json.load(open(f'{D}/drone.json')); rho=dr['dens']['tpu']*1e-9
    cont=lambda n:(lambda v:(v.min(0)+v.max(0))/2)(le(n)[0])
    def rotx(g): a=np.radians(g); return np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])
    def caixa(p,c,R,d): q=np.abs((p-c) @ R)-np.array(d)/2; return np.linalg.norm(np.clip(q,0,None),axis=1)
    def cil(p,c,R,r,L): q=(p-c) @ R; return np.hypot(np.clip(np.hypot(q[:,0],q[:,2])-r,0,None),np.clip(np.abs(q[:,1])-L/2,0,None))
    ibox=lambda m,d,R:R @ (m/12*np.diag([d[1]**2+d[2]**2,d[0]**2+d[2]**2,d[0]**2+d[1]**2])) @ R.T
    if peca=='nariz':
        XG=dr.get('XG',14.5); zs=dr.get('z_sup',45.5); h=XG/(round(XG/h0-0.5)+0.5); org=np.array([-h*np.ceil(18/h),65.0,-h*0.0]); n=(2*int(np.ceil(18/h)),int(np.ceil(40/h)),int(np.ceil(63/h)))
        fa,fb=preenche(*le('nariz'),org,h,n),preenche(*le('berco_principal'),org,h,n); fc=preenche(*le('para_choque'),org,h,n) if os.path.exists(f'{D}/para_choque.npz') else 0*fa
        fr=np.clip(fa+fb+fc,0,1); q=np.argmax([fa,fb,fc],0); Er=np.array([mn,mb,1.])[q]; rho=np.array([(dr['dens']['petg'] if v>1 else dr['dens']['tpu'])*1e-9 for v in (mn,mb,1.)])[q]
        ce=[org[i]+h*(np.arange(n[i])+.5) for i in range(3)]; X,Y,Z=np.meshgrid(*ce,indexing='ij'); pv=cont('camera_principal'); r=np.hypot(Y-pv[1],Z-pv[2])
        vao=(np.abs(np.abs(X)-XG)<h*.4)&(r<9); fr[vao]=np.where(r[vao]<rc,1.0,0.0)
        off=h*(np.arange(4)-1.5)/4; rod=np.mean([[np.hypot(Y+a-pv[1],Z+b-pv[2])<1.0 for a in off] for b in off],(0,1))*((np.abs(X)>11.6)&(np.abs(X)<17.4)); fr=np.maximum(fr,rod)
        m=Modelo(org,h,fr,rho,Er+2000*rod); x=m.xyz; R=rotx(25); g=0.5*h
        cp,cg_,ck=pv,cont('camera_grande_angular'),cont('lente_kenko')
        mk=cil(x,ck,R,13.0,14.8)<=.2+g; mg=(caixa(x,cg_,R,(11,6,11))<=.35+g)&~mk; mp=(caixa(x,cp,R,(22,8,20))<=.35+g)
        a=(3*13**2+14.8**2)/12; Ik=14e-6*R @ np.diag([a,13**2/2,a]) @ R.T
        rig=[(mp,cp,6e-6,ibox(6e-6,(22,8,20),R)),(mg,cg_,3e-6,ibox(3e-6,(11,6,11),R)),(mk,ck,14e-6,Ik)]
        rr=np.minimum(np.hypot(x[:,0]-12,x[:,1]-70),np.hypot(x[:,0]+12,x[:,1]-70)); fx=np.zeros((m.nn,3),bool)
        fx[(rr<=2.5+g)&(x[:,2]>27.5-g)&(x[:,2]<29.5+g)]=True
        if base=='pontas': fx[(rr<=TUBO)&((x[:,2]<1e-6)|(x[:,2]>zs-.3))]=True          # tubos apertados entre as duas placas
        if base=='firme': fx[(rr<=2.7+g)&(x[:,2]<zs)]|=np.array([True,True,False]); fx[(x[:,2]<1e-6)&(x[:,1]<=73)]|=np.array([False,False,True])
        nomes=['principal','grande-angular','kenko']; eixo=R @ np.array([0,1.,0]); eixos=[eixo]*3
    else:
        h=h0; org=np.array([-h*np.ceil(13.4/h),-62.4,-8.0]); n=(2*int(np.ceil(13.4/h)),int(np.ceil(33/h)),int(np.ceil(14/h)))
        # o teto do suporte cai numa face de cubo
        org[2]=5.45-h*n[2]; fr=preenche(*le('suporte_tele'),org,h,n); m=Modelo(org,h,fr,rho); x=m.xyz; R=rotx(15); g=.5*h
        v=le('camera_teleobjetiva')[0]; c=np.array([0,-49.5,np.nan]); c[2]=5.3-7.5/2*np.cos(np.radians(15))-5.5*np.sin(np.radians(15))
        mt=caixa(x,c,R,(11,11,7.5))<=.3+g; ja=cont('janela_tele'); mj=(caixa(x,ja,R,(12.4,12.4,1.0))<=.1+g)&~mt
        rig=[(mt,c,3e-6,ibox(3e-6,(11,11,7.5),R)),(mj,ja,.2e-6,ibox(.2e-6,(12.4,12.4,1),R))]
        fx=np.zeros((m.nn,3),bool); topo=x[:,2]>5.45-1e-6
        rf=np.min([np.hypot(x[:,0]-a,x[:,1]-b) for a in(-10,10) for b in(-39.5,-59.5)],0); fx[(rf<=rc)&(x[:,2]>3.3)]=True
        if base=='firme': fx[topo]|=np.array([False,False,True])
        nomes=['tele','janela']; eixos=[R @ np.array([0,0,-1.])]*2
    m.monta(rig,fx)
    if so_batida: return m,R,Er,h
    f1=m.modos(24,1.0)
    print(f'{peca} h={h:.3f} aperto={rc} base={base} dureza nariz/berço={mn:g}/{mb:g}: nós {m.nn}, nós presos às câmeras {[int(r[0].sum()) for r in rig]}, fixos {int(fx.any(1).sum())}, peças {m.massa*1e6:.1f} g, {time.time()-t0:.0f} s')
    print('  modos (Hz) com TPU de 50 MPa:',(f1[:9]*50**.5).round(0))
    np.savez(f'{D}/res-{peca}-{h0}-{rc}-{base}-{mn:g}-{mb:g}.npz',w2=m.w2,P=m.P,Vb=np.stack([m.V[m.nl+6*k:m.nl+6*k+6] for k in range(len(rig))]),est=np.stack([m.est[m.nl+6*k:m.nl+6*k+6] for k in range(len(rig))]),rb=np.stack(m.rb),eixos=np.stack(eixos),nomes=nomes)


def batida(D,dureza='24,24',h0='1.0'):
    """100 N na frente do para-choque, para trás: quanto cede e onde o nariz fica mais forçado. Conta linear, com os tubos apertados."""
    m,R,Er,h=modos(D,'nariz',h0,'5.0','pontas',dureza,True); E=50.0; kz=np.load(f'{D}/lente_kenko.npz')['v']; kz=(kz.min(0)+kz.max(0))/2; yl,zl=(m.xyz-kz) @ R[:,1],(m.xyz-kz) @ R[:,2]; perto=np.abs(zl)<15; frente=perto&(yl>yl[perto].max()-1.5)          # so o para-choque
    f=np.zeros(3*m.nn); f[3*np.nonzero(frente)[0]+1]=-100/frente.sum(); q=sla.splu(m.Kr,permc_spec='MMD_AT_PLUS_A',diag_pivot_thresh=0.0,options=dict(SymmetricMode=True)).solve(m.T.T @ f)/E
    u=(m.T @ q).reshape(-1,3); cede=-u[frente,1].mean(); el=m.el; e=Er[tuple(el.T)]; no={tuple(k):i for i,k in enumerate(np.rint((m.xyz-m.org)/h).astype(int))}
    ue=u[np.array([[no[tuple(k)] for k in a+((SG+1)/2).astype(int)] for a in el])]; G=np.einsum('nia,ib->nab',ue,SG/(4*h)); eps=(G+G.transpose(0,2,1))/2
    mu=E*e/(2*(1+NU)); dev=eps-np.trace(eps,axis1=1,axis2=2)[:,None,None]*np.eye(3)/3; vm=2*mu*np.sqrt(1.5*(dev**2).sum((1,2))); nz=(e>1)&(e<100) if e.max()>1.5 else e<100
    pico=np.quantile(vm[nz],.999); i=np.nonzero(nz)[0][np.argsort(vm[nz])[-15:]]; onde=(m.org+h*(el[i]+.5)).mean(0) if len(i) else 0; k=100/cede
    print(f'100 N na frente: cede {cede:.2f} mm ({k:.0f} N/mm); tensão mais alta {pico:.1f} MPa, em |x|={np.abs(m.org[0]+h*(el[i][:,0]+.5)).mean():.0f} y={onde[1]:.0f} z={onde[2]:.0f}')
    for nome,s in (('ao longo das camadas',31.3),('entre camadas',15.3)): F=100*s/pico; print(f'  PETG {nome}, {s} MPa: ~{F:.0f} N, ou uma queda de ~{F*F/(2*k)/(0.67*9.81)/1000:.2f} m de bico no concreto')


def total(r,k,fr,E,eta):
    w=2*np.pi*fr; lam=r['w2']*E*(1+1j*eta); Vb=r['Vb'][k]; H=r['rb'][k]+w*w*((Vb*(1/(lam-w*w)-1/lam)) @ r['P']+r['est'][k]/(E*(1+1j*eta))); return H
def mede(H,eixo,fr,A,cg,alav):
    """A = aceleração RMS (m/s2) por eixo; devolve giro do eixo óptico (mrad RMS) e deslocamento (um RMS) de lado e ao longo do eixo."""
    w=2*np.pi*fr; B=np.eye(6); X,Y,Z=-cg; B[:3,3:]=[[0,Z,-Y],[-Z,0,X],[Y,-X,0]]; ent=np.diag(np.r_[np.ones(3)*A*1000,A*1000*alav])/w**2; T=H @ B @ ent
    P=np.eye(3)-np.outer(eixo,eixo); return np.sqrt((abs(P @ T[3:])**2).sum())*1e3, np.sqrt((abs(P @ T[:3])**2).sum())*1e3, np.sqrt((abs(eixo @ T[:3])**2).sum())*1e3


def espectro(f):
    """Aceleração vertical medida pairando (m/s2 por raiz de Hz): filtro da eq. 1 de Verma e outros."""
    s=2j*np.pi*f; return np.abs(4.28e10*(s+995.8)**2/((s*s+96.13*s+8e4)*(s*s+87.97*s+7.74e5)*(s*s+16.19*s+1.34e6)))


def pixels(D):
    d=json.load(open(f'{D}/drone.json')); cg=np.array(d['cg']); alav=np.array([67.5,90.0,112.5])*d['M']/np.diag(np.array(d['I']))
    PX={'principal':(2731,'4K'),'grande-angular':(561,'720p'),'tele':(5440,'4K')}; fs=np.arange(100,250,1.0); Gs=espectro(fs)
    ft=np.arange(5,250,.1); gt=espectro(ft); calmo=3.26/np.sqrt((gt**2).sum()*.1); AL=np.sqrt((gt[(ft>=165)&(ft<200)]**2).sum()*.1); fv=np.arange(110,611,5.0)
    print(f'medido pairando, 5 a 250 Hz: {np.sqrt((gt**2).sum()*.1):.1f} m/s2 RMS, pico em {ft[gt.argmax()]:.0f} Hz; o nível calmo é {calmo:.3f} disso')
    for arq in sorted(a for a in os.listdir(D) if a.startswith('res-')):
        r=np.load(f'{D}/{arq}'); mn,mb=[float(v) for v in arq[:-4].split('-')[-2:]]
        eta=.1 if mn==1 else .05 if mb==1 else .03                 # amortecimento: TPU 0,10 (ensaio); PETG, HIPÓTESE
        for k,n in enumerate(map(str,r['nomes'])):
            if n not in PX: continue
            px,q=PX[n]; ex=r['eixos'][k]; h,w,lado=[],[],[]
            for E in ((40,50,70) if mn==1 else (21,50,69))+(None,):      # TPU 40 a 70 MPa; PETG 0,5, 1,2 e 1,65 GPa; None = suporte perfeito
                H=lambda f:r['rb'][k]+0j if E is None else total(r,k,f,E,eta)
                a=np.sqrt((np.array([mede(H(f),ex,f,g,cg,alav) for f,g in zip(fs,Gs)])**2).sum(0)); h.append(a[0]*px/1000); lado.append(a[1])
                if E: w.append(max((mede(H(f),ex,f,AL*(f/183)**2,cg,alav)[0]*px/1000,f) for f in fv))
            print(f'{arq[4:-4]:26s} {n:14s} {q:4s} pairando {min(h[:3]):5.2f} a {max(h[:3]):5.2f} px (suporte perfeito {h[3]:.2f}); calmo {min(h[:3])*calmo:.2f} a {max(h[:3])*calmo:.2f}; '
                  f'acelerando, pior {max(w)[0]:.1f} px a {max(w)[1]:.0f} Hz; câmera anda de lado {min(lado[:3]):.0f} a {max(lado[:3]):.0f} um; 1o balanço {(r["w2"][0]*50)**.5/2/np.pi:.0f} Hz')


if __name__=='__main__':
    {'viga':viga,'pecas':pecas,'modos':modos,'pixels':pixels,'batida':batida}[sys.argv[1]](*sys.argv[2:])
