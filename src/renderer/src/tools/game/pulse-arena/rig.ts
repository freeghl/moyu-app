import * as T from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { barrel, eye, inspectTicks, reloadTicks, riflePose, speed, swingTicks, type Pilot } from '@shared/pulseArena'

const V = T.Vector3
const down = new V(0,0,-1)

function gesture(p: Pilot) {
  const u = 1-p.inspect/inspectTicks(p.knife)
  const ramp = (a:number,b:number) => T.MathUtils.smoothstep(u,a,b)
  const lift = p.knife ? ramp(0,.134)-ramp(.866,1) : ramp(0,.22)*(1-ramp(.77,1))
  const turn = lift*Math.sin((u-.22)*Math.PI*2)
  const phase = p.swing ? 1-p.swing/swingTicks : 0
  const cut = Math.sin(Math.PI*Math.pow(phase,.67))
  return {lift,turn,cut,ramp}
}

function instance(source:T.Group,parent:T.Object3D,name:string) {
  const model=clone(source.getObjectByName(name)!)
  parent.add(model)
  model.traverse(node=>{
    if (node instanceof T.Mesh) {
      node.castShadow=node.receiveShadow=true
      if (node instanceof T.SkinnedMesh) node.frustumCulled=false
    }
  })
  return model
}

// 第一、第三人称共用武器挂点。手腕位置供袖口和角色手肘求解。
function loadout(source:T.Group,parent:T.Group,first:boolean,flashMaterial:T.Material) {
  const wrist=new T.Group(), rifle=new T.Group()
  parent.add(wrist,rifle)
  const claw=instance(source,wrist,'Claw')
  const blade=instance(source,wrist,'Blade')
  const guard=instance(source,parent,'Guard')
  const fingers=['Middle','Ring','Little'].map(name=>
    [0,1,2,3].map(i=>claw.getObjectByName('Claw_'+name+i)!))
  const thumb=claw.getObjectByName('Claw_Thumb1')!
  const thumbTip=claw.getObjectByName('Claw_Thumb2')!
  const knuckle=claw.getObjectByName('Claw_Index2')!
  const fingertip=claw.getObjectByName('Claw_Index3')!
  const extend=new T.Quaternion().setFromUnitVectors(fingertip.position.clone().normalize(),new V(1,0,0))
  // 模型末节从 (25,-13,-9) 弯向 (14,-24,-16)，伸指时沿中节方向展开。
  const extendTip=new T.Quaternion().setFromUnitVectors(new V(-11,-11,-7).normalize(),fingertip.position.clone().normalize())
  instance(source,rifle,'Carbine')
  const mag=instance(source,rifle,'Magazine')
  mag.rotation.y=-.12
  const trigger=instance(source,rifle,'Trigger')
  trigger.position.set(-.068,0,-.102)
  const index=trigger.getObjectByName('Trigger_Index1')!
  const support=instance(source,rifle,'Support')
  const flash=new T.Mesh(new T.ConeGeometry(.041,.18,8),flashMaterial)
  flash.position.set(barrel.x+.09,0,barrel.z)
  flash.rotation.z=-Math.PI/2
  rifle.add(flash)
  const arms=first ? ['Cuff','Bare'].map(name=>[-1,1].map(()=>instance(source,parent,name))) : []
  const right=new V(),left=new V()
  const palm=new T.Quaternion(), elbow=new V()
  return (p:Pilot,t:number,side:number,tip?:T.Vector3)=>{
    const {lift,turn,cut,ramp}=gesture(p)
    wrist.visible=guard.visible=p.knife
    rifle.visible=!p.knife
    const walk=Math.min(1,speed(p)/4)
    const breath=Math.sin(t*.002)*.002
    if (p.knife) {
      const bob=Math.sin(p.stride*3)*.011*walk+breath
      // 指尖先松开，刀环滑到食指第二节后才开始转动。
      const open=(delay:number)=>ramp(.038+delay,.094+delay)-ramp(.269-delay,.325-delay)
        +ramp(.686+delay,.742+delay)-ramp(.917-delay,.973-delay)
      const release=open(.018)
      const slide=open(.044)
      const flick=ramp(.13,.233)-ramp(.778,.881)
      const catchBlade=ramp(.17,.236)-ramp(.236,.339)
      const show=ramp(.26,.411)-ramp(.66,.795)
      knuckle.quaternion.identity().slerp(extend,release)
      fingertip.quaternion.identity().slerp(extendTip,.82*release)
      blade.position.x=.028*slide
      blade.rotation.x=2*Math.PI*flick
      // 先翻掌拨刀，接柄时顺势下沉，再抬到视线右侧。
      wrist.position.set((first ? .438-.095*show:.41-.042*show)+cut*.16+.025*release,
        (first ? .037+.131*lift-.038*show:.18-.05*show)-cut*.31-.012*catchBlade,
        (first?-.131:-.25)+bob+.118*lift+.074*show+cut*.095-.071*catchBlade)
      wrist.rotation.set(1.31-cut*.86,-.239+cut*.149,-.098-cut*.872,'ZYX')
      // 刀面法线沿食指轴。接稳后转向镜头，停留时只轻微摆动。
      palm.setFromEuler(new T.Euler(.32+.12*show+.04*turn,-.54+.08*show,
        -1.68-.47*show+.07*turn,'ZYX'))
      wrist.quaternion.slerp(palm,lift)
      fingers.forEach(([base,middle,tip,pad],i)=>{
        // 模型已是握柄姿势，松开时保留指节内弯，靠小指一侧稍晚展开。
        const delay=.006*i
        base.rotation.set(0,.027*i*release,.52*open(.026+delay))
        middle.rotation.z=(.53-i*.035)*open(.018+delay)
        tip.rotation.z=(.46-i*.065)*open(.006+delay)
        pad.rotation.z=(.23-i*.035)*open(delay)
      })
      thumb.rotation.set(0,-.24*release-.12*show,-.19*release+.06*show)
      thumbTip.rotation.y=-.11*release-.08*show
      elbow.set(-1,.12,-.12).applyQuaternion(wrist.quaternion)
      elbow.y+=.31*lift
      elbow.x-=.37+.22*show
      elbow.z-=.48+.31*show
      guard.position.set(first ? .459:.414,(first?-.16:-.197)-cut*.074,(first?-.16:-.239)-bob-lift*.095-.105*show-cut*.052)
      guard.rotation.set(-.135,-.13,.90,'ZYX')
      right.set(-.099,.026,-.047).applyQuaternion(wrist.quaternion).add(wrist.position)
      left.set(-.064,-.015,-.043).applyQuaternion(guard.quaternion).add(guard.position)
    } else {
      const reload=Math.sin(Math.PI*p.reload/reloadTicks)
      const kick=Math.max(0,p.flash-2)/3
      if (first) {
        const phase=p.stride*3.5
        rifle.position.set(.39-.048*kick+lift*.076,.175+Math.sin(phase)*.009*walk+lift*.022,
          -.203+Math.cos(phase*2)*walk*.006+breath-.073*reload+lift*.133)
        rifle.rotation.set(turn*.87,-.052-kick*.04-.39*reload-lift*.2,-.125-.32*reload-lift*.85,'ZYX')
        if (tip) rifle.localToWorld(tip.set(barrel.x,0,barrel.z))
      } else {
        const gun=riflePose(p,lift,breath)
        rifle.position.set(gun.x,gun.y,gun.z)
        rifle.rotation.set(turn*.8,-gun.tilt,gun.yaw,'ZYX')
      }
      flash.visible=p.flash>=4
      index.rotation.z=-kick*.22
      mag.position.set(.084,0,-.043-reload*.24)
      support.position.set(.267-.184*reload,0,-.043-.205*reload)
      right.set(-.071,.063,-.035).add(trigger.position).applyQuaternion(rifle.quaternion).add(rifle.position)
      left.set(-.071,-.063,-.035).add(support.position).applyQuaternion(rifle.quaternion).add(rifle.position)
    }
    for (const [i,pair] of arms.entries()) {
      for (const [j,arm] of pair.entries()) {
        arm.visible=i===(p.knife ? 1 : side)
        if (!arm.visible) continue
        if (p.knife && j) {
          // 从掌根沿手掌纵轴反推肘部，保留向下的自然屈腕角度。
          elbow.setLength(.309).add(right)
          arm.position.set(.11,.183,-.32).lerp(elbow,lift)
        }
        else if (p.knife) arm.position.set(.224,-.382,-.252)
        else arm.position.set(.061,j ? .261:-.242,-.409)
        const dir=(j?right:left).clone().sub(arm.position)
        arm.scale.z=dir.length()/.309
        arm.quaternion.setFromUnitVectors(new V(0,0,1),dir.normalize())
      }
    }
    return [left,right]
  }
}

// 双段逆运动学。骨架静止时肢体均朝 -Z，弯曲方向由膝盖或手肘决定。
function limb(upper:T.Object3D,lower:T.Object3D,length:number) {
  const start=upper.position.clone()
  const rest=lower.position.clone()
  return (target:T.Vector3,pole:T.Vector3)=>{
    const dir=target.clone().sub(start)
    const offset=Math.sqrt(Math.max(.0001,length*length-dir.lengthSq()*.25))
    dir.normalize()
    pole.addScaledVector(dir,-dir.dot(pole)).normalize()
    const joint=start.clone().lerp(target,.5).addScaledVector(pole,offset)
    const delta=joint.clone().sub(start)
    const a=new T.Quaternion().setFromUnitVectors(down,delta.clone().normalize())
    const b=new T.Quaternion().setFromUnitVectors(down,target.clone().sub(joint).normalize())
    upper.quaternion.copy(a)
    lower.position.copy(rest).setLength(delta.length())
    lower.quaternion.copy(a).invert().multiply(b)
    return {joint,b}
  }
}

function character(source:T.Group,parent:T.Group,side:number,flash:T.Material) {
  const root=new T.Group()
  parent.add(root)
  const name=side?'Raider':'Patrol'
  const body=instance(source,root,name)
  const bone=(key:string)=>body.getObjectByName(name+'_'+key)!
  const head=bone('Head')
  const pose=loadout(source,root,false,flash)
  const limbs=['L','R'].map(key=>({
    leg:limb(bone('Thigh'+key),bone('Shin'+key),.405),
    arm:limb(bone('Upper'+key),bone('Fore'+key),.315),
    boot:bone('Boot'+key)
  }))
  return (p:Pilot,t:number,visible:boolean)=>{
    root.visible=visible && !!p.hp
    if (!root.visible) return
    const height=eye(p)-p.z+Math.sin(t*.002)*.004
    root.position.set(p.x,p.y,p.z+height)
    root.rotation.z=p.yaw
    head.rotation.y=-.52*p.tilt
    const hands=pose(p,t,side)
    const velocity=speed(p)
    const step=Math.sin(p.stride*3.5)*Math.min(1,velocity/4)
    const f=(p.vx*Math.cos(p.yaw)+p.vy*Math.sin(p.yaw))/Math.max(.1,velocity)
    const l=(p.vy*Math.cos(p.yaw)-p.vx*Math.sin(p.yaw))/Math.max(.1,velocity)
    limbs.forEach(({leg,arm,boot},i)=>{
      const s=i?1:-1, stride=step*s
      const ankle=new V(stride*.23*f-s*.09,s*(.151+p.crouch*.032)+stride*.096*l,
        .117+Math.max(0,stride)*.108-height)
      const {joint,b}=leg(ankle,new V(1,s*(.28+p.crouch*.39),0))
      boot.position.copy(ankle).sub(joint).applyQuaternion(b.invert())
      boot.quaternion.copy(b).multiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),s*.19))
      arm(hands[i],new V(-.33,s*.61,-1))
    })
  }
}

export function rigs(source:T.Group,world:T.Group,view:T.Group) {
  const flash=new T.MeshBasicMaterial({color:0xffdd90})
  const models=[0,1].map(i=>character(source,world,i,flash))
  const pose=loadout(source,view,true,flash)
  return {models,pose}
}
