// Spectre: quanto do resultado do ar simulado é sorte. Repete cada caso 40 vezes por 10 s, só na conta (ar.h), e conta os
// quadros que chegam inteiros depois da correção de erros 8/12, sem o efeito do LTR. Resultados: docs/09.
//   na pasta radio: g++ -std=c++20 -O2 -I. teste/ar_sorte.cpp -o /tmp/ar_sorte && /tmp/ar_sorte
#include "estacao/ar.h"
#include <cstdio>
#include <vector>
double um(double dist,double obs,int mcs,double mbps,int fps,double pot,uint64_t sem){
  ArConfig c; c.semente=sem; c.potencia=pot; Ar a(c); a.mudar({dist,obs,5});
  int dados=std::max(1,(int)std::ceil(mbps*1e6/fps/8/1200)), bons=0, total=fps*10;
  for(int q=0;q<total;q++){ int64_t t=int64_t(q)*1000000000LL/fps; bool ok=true;
    for(int r=dados;r>0;r-=8){ int d=std::min(8,r), chegou=0; bool dadosOk=true;
      for(int i=0;i<12;i++){ int b = i<d?1290:(i<8?70:1290); auto v=a.passar(b,mcs,20,t); bool p=v.cheia||v.perdido; if(!p) chegou++; else if(i<d) dadosOk=false; }
      if(!dadosOk && chegou<8) ok=false; }
    bons+=ok; }
  return 100.0*bons/total; }
void caso(const char*n,double d,double o,int m,double mb,int f,double pot=20){ std::vector<double> v; for(int s=1;s<=40;s++) v.push_back(um(d,o,m,mb,f,pot,s)); std::sort(v.begin(),v.end());
  printf("%-34s pior10%% %5.1f  mediana %5.1f  melhor10%% %5.1f\n",n,v[4],v[20],v[35]); }
int main(){
  struct{const char*n;int m;double mb;int f;} k[]={{"60fps 8M MCS3",3,7,60},{"60fps 4M MCS1",1,3.5,60},{"120fps 8M MCS3",3,6.5,120},{"120fps 12M MCS4",4,11.2,120},{"120fps 12M MCS5",5,11.2,120}};
  for(auto&x:k){ for(double d:{200.,300.,400.,600.}){char b[80];snprintf(b,80,"%s %.0f m",x.n,d);caso(b,d,0,x.m,x.mb,x.f);} char b[80]; snprintf(b,80,"%s 100 m parede",x.n);caso(b,100,12,x.m,x.mb,x.f); snprintf(b,80,"%s 100 m arvore",x.n);caso(b,100,20,x.m,x.mb,x.f);}
  puts("-- potência, 120fps 8M MCS3 a 400 m"); for(double p:{14.,17.,20.,23.,26.}){char b[80];snprintf(b,80,"%.0f dBm",p);caso(b,400,0,3,6.5,120,p);}
}
