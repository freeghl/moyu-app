import { blocks, height, width } from '@shared/pulseArena'
import { Mesh, type V } from './mesh'

export function yard() {
  const m = new Mesh()
  const box = m.box.bind(m)
  const ivory = 0xead8b2, iron = 0x3e4949, teal = 0x34767b, coal = 0x242c30
  box(width/2,height/2,-.15,width+14,height+14,.3,0xcbbca3,1)
  function arch(base:number,r:number,depth:number) {
    for (let i=0;i<19;i++) {
      const angle=(i+.5)*Math.PI/19
      m.group([depth,r*Math.cos(angle),base+r*Math.sin(angle)],Math.PI/2,angle,()=>{
        box(0,0,0,.32,i===9?.27:.2,r*.169,i%3===0?0xceb28e:ivory,4)
      })
    }
    for (const s of [-1,1]) {
      box(depth,s*r,base/2,.2,.32,base,ivory,4)
      box(depth,s*r,base,.24,.45,.19,0xb79872,4)
      box(depth,s*r,.24,.24,.43,.48,0xbba27e,4)
    }
  }
  function vine(y:number,z:number) {
    for (let i=0;i<9;i++) {
      const length=5+Math.floor(5*(1+Math.sin(i*13+y)))
      for (let k=0;k<length;k++) {
        const a=i*17+k*9.3
        const p:V=[.18+.045*Math.cos(a),y+i*.14+.083*Math.sin(a),z-k*.096]
        m.group(p,a,.54*Math.cos(a),()=>{
          box(0,0,0,.195,.083,.034,k%3===0?0x829344:0x51672e)
          if ((i*7+k)%11===0) box(.07,0,.04,.073,.083,.09,0xba5276)
        })
      }
    }
  }
  for (const [a,b,w,h,z,kind] of blocks) {
    const x = a+w/2, y = b+h/2
    if (kind==='crate') {
      for (let i=.7;i<z;i+=1.4) {
        box(x,y,i,1.34,1.34,1.36,0xb28355,3)
        for (let j=0;j<4;j++) m.group([x,y,i],j*Math.PI/2,0,() => {
          for (const s of [-1,1]) {
            box(.682,s*.62,0,.034,.14,1.38,0x896243,3)
            box(.682,0,s*.61,.035,1.14,.13,0x976b42,3)
            box(.698,s*.48,0,.01,.042,1.4,iron)
          }
          box(.68,.21,.23,.02,.29,.2,ivory)
          for (let k=0;k<5;k++) box(.695,.15+.022*k,.23,.01,.012,.13,coal)
        })
      }
      continue
    }
    if (kind==='cargo') {
      box(x,y,z/2,w,h,z,0xd2b18a,4)
      box(x,y,z-.11,w+.05,h+.05,.19,ivory,4)
      box(x,y,.23,w+.035,h+.035,.46,0x9d8673,4)
      for (const s of [-1,1]) {
        box(x,y+s*2.25,z/2,w+.06,.4,z,ivory,4)
        box(x+s*1.21,y,.52,.03,h,.08,teal)
      }
      continue
    }
    const wall = kind==='wall'
    const plaster = wall ? 0xc9ad86 : x===width/2 ? 0xdbc3a2 : x<width/2 ? 0xe5cda6 : 0xd8bea1
    box(x,y,z/2,w,h,z,plaster,4)
    box(x,y,.36,w+.035,h+.035,.72,wall ? 0x908579 : 0x637674,4)
    box(x,y,z-.22,w+.18,h+.18,.16,ivory,4)
    box(x,y,z+.09,w+.24,h+.24,.16,0x9c543b,3)
    for (let j=0;j<4;j++) {
      const span = j%2 ? w : h
      if (span<2) continue
      m.group([x,y,0],j*Math.PI/2,0,() => m.group([(j%2?h:w)/2,0,0],0,0,() => {
        if (wall) {
          for (let i=-span/2+1;i<span/2;i+=4) {
            box(.05,i,2.5,.14,.35,5,0xb29879,4)
            box(.08,i,4.75,.24,.56,.18,ivory)
          }
          return
        }
        const r=1.25, base=2.1
        box(.021,0,base/2,.045,r*2,base,coal)
        for (let k=-9;k<=9;k++) {
          const t=k*r/9.5
          const top=base+Math.sqrt(r*r-t*t)
          box(.051,t,top/2,.044,.126,top,k%2?0x543828:0x614433,3)
          for (const h of [.52,1.73,2.22]) box(.079,t,h,.025,.132,.092,iron,2)
        }
        arch(base,r,.08)
        for (const s of [-1,1]) {
          const t=s*(span/2-.46)
          box(.013,t,2.93,.04,.28,.64,coal)
          box(.055,t,2.59,.16,.5,.09,ivory)
          box(.041,t,3.29,.11,.48,.09,ivory)
          box(.037,t,1.65,.08,.045,1.22,teal)
        }
        if (j%2===0) vine(-span/2+.16,z+.09)
      }))
    }
    if (!wall) {
      for (const s of [-1,1]) {
        box(x+s*(w/2-.48),y,z+.5,.89,h,.98,plaster,4)
        box(x+s*(w/2-.48),y,z+1.01,1.05,h+.09,.16,ivory,4)
      }
      box(x,y,z+.38,w-.26,h-.22,.64,plaster,4)
    }
  }
  for (let i=0;i*3<=width+3;i++) {
    const z = 6+Math.sin(i*17)*2
    for (const y of [-5,height+5]) {
      box(i*3,y,z/2,3.1,5,z,0xd2bea2,4)
      box(i*3,y,z,3.25,5.1,.24,ivory)
    }
  }
  return m
}
