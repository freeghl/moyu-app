export type V = [number,number,number]
const linear = Array.from({ length:256 },(_,i) => {
  const c = i/255
  return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4
})
const add = (a: V,b: V): V => [a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const diff = (a: V,b: V): V => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul = (a: V,k: number): V => [k*a[0],k*a[1],k*a[2]]
const unit = (a: V) => mul(a,1/(Math.hypot(...a)||1))
const cross = (a: V,b: V): V => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

export class Mesh {
  data: number[] = []
  private transform = (v: V) => v

  group(pos: V,yaw: number,pitch: number,draw: () => void) {
    const old = this.transform
    const c = Math.cos(yaw), s = Math.sin(yaw), u = Math.cos(pitch), v = Math.sin(pitch)
    this.transform = ([x,y,z]) => old(add(pos,[(u*x-v*z)*c-y*s,(u*x-v*z)*s+y*c,v*x+u*z]))
    draw()
    this.transform = old
  }

  private face(a: V,b: V,c: V,d: V,color: number,material: number) {
    const n = unit(cross(diff(b,a),diff(c,a)))
    const r = linear[color>>16], g = linear[(color>>8)&255], blue = linear[color&255]
    for (const p of [a,b,c,a,c,d]) this.data.push(...p,...n,r,g,blue,material)
  }

  box(x: number,y: number,z: number,w: number,h: number,d: number,color: number,material=0) {
    const p: V[] = []
    for (let i=0;i<8;i++) p.push(this.transform([x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2]))
    for (const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]) {
      this.face(p[a],p[b],p[c],p[d],color,material)
    }
  }

  tube(a: V,b: V,r: number,color: number,end=r,sides=10,material=0) {
    a = this.transform(a)
    b = this.transform(b)
    const axis = unit(diff(b,a))
    const right = unit(cross(axis,Math.abs(axis[2])>.95 ? [0,1,0] : [0,0,1]))
    const up = cross(axis,right)
    const ring = (i: number) => add(mul(right,Math.cos(i)),mul(up,Math.sin(i)))
    for (let i=0;i<sides;i++) {
      const u = ring(i*2*Math.PI/sides), v = ring((i+1)*2*Math.PI/sides)
      const a1 = add(a,mul(u,r)), a2 = add(a,mul(v,r)), b1 = add(b,mul(u,end)), b2 = add(b,mul(v,end))
      this.face(a1,a2,b2,b1,color,material)
      this.face(a,a2,a1,a,color,material)
      this.face(b,b1,b2,b,color,material)
    }
  }
}
