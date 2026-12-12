// Orthographic pixel renderer. Model coordinates are right, forward, up.
// Evaluate the visible surface of each ellipsoid along the camera ray.
#include <algorithm>
#include <cmath>
#include <vector>
#include <cstdint>
struct Part {float x,y,z,a,b,c; int color;};
extern "C" void draw(const Part* parts,int count,int w,int h,unsigned char* out){
 const float s=.5f,t=std::sqrt(.75f);
 for(int dir=0;dir<8;++dir){
  const float angle=dir*std::acos(-1.f)/4, u=std::cos(angle),v=std::sin(angle);
  std::vector<float> depth(w*h,-1000);
  auto px=out+dir*w*h*4;
  for(int i=0;i<count;i++){
   auto p=parts[i];
   float X=w*.5f+p.x*u+p.y*v,Y=h-30+s*(p.y*u-p.x*v)-p.z*t,Z=t*(p.y*u-p.x*v)+s*p.z;
   float r=std::max({p.a,p.b,p.c});
   float ax=1/(p.a*p.a),ay=1/(p.b*p.b),az=1/(p.c*p.c);
   float dx=-v*t,dy=u*t,dz=s,A=dx*dx*ax+dy*dy*ay+dz*dz*az;
   for(int y=std::max(0,int(Y-r));y<=std::min(h-1,int(Y+r));++y)
   for(int x=std::max(0,int(X-r));x<=std::min(w-1,int(X+r));++x){
    float a=(x-X)*u-(y-Y)*s*v,b=(x-X)*v+(y-Y)*s*u,c=-(y-Y)*t;
    float B=a*dx*ax+b*dy*ay+c*dz*az,C=a*a*ax+b*b*ay+c*c*az-1,D=B*B-A*C;
    if(D<0)continue;
    float z=(std::sqrt(D)-B)/A;
    int j=y*w+x;
    if(Z+z<=depth[j])continue;
    depth[j]=Z+z;
    float nx=(a+dx*z)*ax,ny=(b+dy*z)*ay,nz=(c+dz*z)*az;
    float lum=(-.55f*(nx*u+ny*v)+.28f*(-nx*v+ny*u)+.79f*nz)/std::sqrt(nx*nx+ny*ny+nz*nz);
    // Warm key, cool ambient light and narrow glints on mail and polished edges.
    float grain=(((x*73+y*193+x*y*31)&31)-15)*.003f;
    bool metal=p.color==0x526379||p.color==0xc9d9df||p.color==0xe8ae46;
    float bright=.58f+.54f*lum+.18f*std::max(0.f,lum)+grain;
    if(metal)bright+=.65f*std::pow(std::max(0.f,lum),12);
    bright=std::clamp(bright,.28f,1.8f);
    for(int k=0;k<3;k++)px[j*4+k]=std::min(255,int(((p.color>>(16-8*k))&255)*bright)+3);
    px[j*4+3]=255;
   }
  }
  for(int j=w+1;j<w*(h-1)-1;++j){
   float near=std::max({depth[j-1],depth[j+1],depth[j+w],depth[j-w]});
   if(near-depth[j]>12){
    if(depth[j]<-900){px[j*4]=27;px[j*4+1]=21;px[j*4+2]=31;px[j*4+3]=117;}
    else for(int k=0;k<3;++k)px[j*4+k]=px[j*4+k]*.53;
   }
  }
 }
}
