// World units coincide with the photograph at the tree's focal plane.
const W=1672, H=941, SUN=[1346,145]
const {sin,cos,exp,PI,min,max,abs,sqrt}=Math
const clamp=(n,a=0,b=1)=>max(a,min(b,n))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const mix=(a,b,t)=>a+(b-a)*t
const autumn={hour:7.5,temperature:4850,humidity:.55,fog:.38,wind:1,
  direction:1,light:1,leafTone:1,interval:[12,25],fallChance:.85}
function noise(x){
  const hash=n=>{let a=sin(n*312.77)*10534.77;return a-Math.floor(a)}
  const n=Math.floor(x)
  return mix(hash(n),hash(n+1),smooth(x-n))*2-1
}

// A stem is a sequence of joints [x,y,diameter]. Forks start on an existing
// joint. Each attached leaf records its own pitch, roll, scale and depth.
// All twigs start at a fork in the photograph. The bottom right is clear.
const paths=[
 [[121,441],[104,359],[145,286],[201,275],[254,231]],
 [[302,384],[262,344],[231,295],[188,279]],
 [[420,302],[377,263],[348,199],[303,163]],
 [[523,253],[542,173],[510,103],[474,54]],
 [[660,165],[617,130],[600,76],[542,48]],
 [[686,80],[741,94],[774,131],[835,144]],
 [[754,195],[805,218],[879,224],[935,205]],
 [[913,143],[945,100],[1012,76],[1087,23]],
 [[1084,107],[1151,103],[1183,65],[1260,32]],
 [[1243,90],[1297,97],[1323,121]],
 [[1592,224],[1550,169],[1484,129],[1433,143]],
 [[1584,225],[1631,184],[1650,143]],
 [[1510,360],[1501,306],[1456,288],[1433,233]],
 [[1216,362],[1242,308],[1292,279],[1340,234]],
 [[1103,319],[1132,269],[1174,241]],
 [[839,352],[815,291],[768,265]],
 [[691,262],[635,289],[603,333],[559,348]],
 [[460,416],[505,389],[547,395],[593,361]],
 [[482,481],[454,455],[401,464],[365,492]],
 [[629,495],[662,449],[699,419],[736,405]],
 [[719,551],[774,527],[826,467],[864,460]],
 [[901,338],[938,410],[975,439],[978,503],[1023,534]],
 [[997,316],[1042,366],[1092,379],[1134,410]],
 [[1140,350],[1164,393],[1176,440],[1211,469]],
 [[1273,399],[1289,440],[1332,463]],
 [[1390,392],[1431,417],[1469,425]],
 [[1537,354],[1587,364],[1610,340]],
 [[201,618],[205,574],[180,515],[135,495]],
 [[301,560],[360,530],[394,528]],
 [[456,556],[508,570],[550,615],[606,632]],
 [[621,498],[668,538],[685,584],[707,603]],
 [[807,594],[859,603],[911,576],[940,598]],
 [[157,615],[120,679],[60,703],[32,756]],
 [[333,657],[304,723],[268,747],[219,809]],
 [[440,769],[490,801],[513,834]],
 [[531,725],[566,701],[607,699],[659,723]],
 [[442,773],[379,795],[334,859],[308,894]]
]
const stems=paths.map(path=>path.map(([x,y],i)=>[x,y,2.6-1.9*i/(path.length-1)]))
const near=[[-24,19],[151,-78],[-102,188],[142,-92],[-106,757],[105,979],[1588,-108]]
const foliage=[
 [-1,0,119,264,0,.2,.23,3.9],[-1,1,147,270,2,.1,.19,4],
 [-1,2,118,306,2,.21,-.32,4.3],[-1,3,91,275,0,.4,.06,3.8],
 [-1,4,106,285,2,.12,.14,3.9],[-1,5,35,289,0,-.13,.32,4.5],
 [-1,6,187,221,3,.45,.36,3.1]
]
// Different sizes and side angles at each internode keep the branch lines visible.
let seedShape=4741
function varied(){seedShape=(1664525*seedShape+1013904223)>>>0;return seedShape/4294967296}
stems.forEach((line,i)=>{
  for(let j=1;j<line.length;j++){
    const [x,y]=line[j],last=j===line.length-1
    const back=x>1020&&x<1480
    const edge=y>760-.23*x
    const size=(edge?90:114)+varied()*49
    const roll=varied()*1.64-.82, tilt=varied()*1.4-.7
    const atlas=varied()<(back?.45:.16)?(varied()<.5?1:3):(varied()<.53?0:2)
    const angle=(j%2?127:215)+varied()*66-33
    const focus=i<3||i===32||i===33?.98:varied()*.4
    foliage.unshift([i,j,angle,size,atlas,tilt,roll,focus])
    if(last&&varied()<.57)foliage.unshift([i,j,angle-107,size*.86,back?3:0,-tilt,.38-roll*.6,focus+.25])
  }
})
// Full-frame 200 mm prime. Camera distance and circle of confusion are in mm.
const lens={focal:200,fNumber:2.8,subject:5600,sensor:36}
function fallFocus(d,p){
  const {focal:f,fNumber:N,subject:s,sensor}=lens
  const z=s-520*smooth(p)
  const circle=f*f*abs(z-s)/(N*z*(s-f))
  d.size=d.base*(s-f)/(z-f)
  d.focus=Math.log2(1+circle*W/sensor*.62)
}
function cat(a,b,c,d,t){
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
class Maple {
  constructor(weather){
    this.weather=weather
    this.time=0
    this.gusts=[]
    this.tips=[]
    this.drops=[]
    this.dust=[]
    this.next=1.6
    let seed=38179
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    this.leaves=foliage.map(([branch,joint,angle,size,atlas,tilt,roll,focus=0])=>{
      const [x,y]=branch<0?near[joint]:stems[branch][joint]
      const leaf={x,y,branch,joint,size,atlas,phase:rand()*6.28,yaw:angle*PI/180,
        tilt,roll,focus,shade:.75+rand()*.2,hidden:0}
      if(branch>=0 && y>240 && y<595 && size<165 && x>480 && x<1500 && focus<1)this.tips.push(leaf)
      return leaf
    })
    for(let i=0;i<105;i++) this.dust.push({x:rand()*W,y:rand()*H,z:rand(),phase:rand()*6.28})
  }
  gust(manual=false){
    const now=this.time, w=this.weather
    if(this.gusts.some(g=>now-g.start<1))return
    const sign=w.direction, duration=3.1+Math.random()*2.8
    const g={start:now,sign,duration,releases:[]}
    this.gusts.push(g)
    const [lo,hi]=w.interval
    this.next=now+mix(lo,hi,Math.random())
    if(!manual && (Math.random()>w.fallChance||w.wind===0))return
    const visible=this.tips.filter(l=>l.x>this.crop[0]+40&&l.x<this.crop[0]+this.crop[2]-100 && l.hidden===0)
    const count=manual||Math.random()<.48?2:1
    for(let i=0;i<count && visible.length;i++){
      const target=i===0?.44:.76
      const center=this.crop[0]+(target+Math.random()*.19-.095)*this.crop[2]
      visible.sort((a,b)=>abs(a.x-center)-abs(b.x-center))
      const leaf=visible.shift()
      const start=now+.35+duration*.34*(sign>0?leaf.x/W:1-leaf.x/W)+i*.32
      g.releases.push({start,leaf})
    }
  }
  windAt(x){
    let force=0
    for(const g of this.gusts){
      const t=(this.time-g.start)/g.duration-.36*(g.sign>0?x/W:1-x/W)
      if(t>0 && t<1.25){
        force+=g.sign*(sin(PI*clamp(t/.65))**2*(1+.16*sin(t*15))-
          .23*sin(PI*clamp((t-.58)/.58))**2)
      }
    }
    return this.weather.wind*force
  }
  step(dt,draw){
    const t=this.time+=dt
    if(t>=this.next)this.gust(this.next===1.6 && this.weather.wind>0)
    this.gusts=this.gusts.filter(g=>t-g.start<10)
    const breeze=this.weather.wind
    const atSun=this.windAt(SUN[0])
    // This continuous field gives shared joints exactly the same deflection.
    const joint=([x,y,r])=>{
      const flex=.17+.99*clamp((2.6-r)/1.9)+.1*sin(x*.011)
      const push=this.windAt(x)
      return [x+flex*(push*13+3*breeze*noise(.46*t+x*.002)),
        y+flex*(push*(-15+4*sin(2.7*t+x*.003))+breeze*(2*sin(1.5*t+x*.004)+4*noise(.53*t))),r]
    }
    const pose=stems.map(stem=>stem.map(joint))
    for(const line of pose){
      let prev=line[0]
      for(let i=0;i<line.length-1;i++){
        const a=line[max(0,i-1)],b=line[i],c=line[i+1],d=line[min(line.length-1,i+2)]
        const n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/9)+2
        for(let j=1;j<=n;j++){
          const cur=b.map((u,k)=>cat(a[k],u,c[k],d[k],j/n))
          // Taper into each internode. Zero displacement at both ends keeps forks joined.
          const f=j/n, seed=(i+1)*5.91
          cur[1]+=sin(PI*f)*(1.55*sin(6*f+seed)+.8*sin(17*f+seed))
          cur[2]*=1+.21*cos(2*PI*f)+.08*sin(15*f+seed)
          draw.stem(prev[0],prev[1],cur[0],cur[1],(prev[2]+cur[2])/2)
          prev=cur
        }
      }
    }
    for(const l of this.leaves){
      const [x,y]=l.branch<0?near[l.joint]:pose[l.branch][l.joint]
      const f=l.phase, push=this.windAt(x)
      const tremor=breeze*(sin(t*2.3+f)+.5*sin(t*3.9+f*2)+noise(.46*t+f))
      l.x=x;l.y=y
      l.a=l.yaw-.21*push+.027*tremor
      l.b=l.tilt+push*.31*sin(f+t*3.1)+.046*tremor
      l.c=l.roll+.07*tremor+.36*push
      if(l.hidden && l.hidden<t)l.hidden=0
      if(!l.hidden)draw.leaf(l,1)
      else if(t>l.hidden-6)draw.leaf(l,smooth((t-l.hidden+6)/6))
    }
    for(const g of this.gusts) for(const r of g.releases){
      if(!r.done && t>=r.start){
        r.done=true
        const l=r.leaf
        if(l.hidden)continue
        l.hidden=t+18
        const duration=6.5+Math.random()*4.8
        const arm=l.size*.39*cos(l.b)
        this.drops.push({...l,age:0,duration,base:l.size,origin:l.y,
          centerX:l.x+arm*sin(l.a),centerY:l.y-arm*cos(l.a),
          vx:g.sign*15,vy:3,startA:l.a,startB:l.b,startC:l.c,spin:(Math.random()>.5?1:-1)*(.47+Math.random()*.65)})
      }
    }
    for(const d of this.drops){
      const age=d.age+=dt,p=age/d.duration
      const f=d.phase, gust=this.windAt(d.x)
      // Drag tends towards terminal speed. Changes in pitch vary lift and lateral slip.
      const swing=age*(2.1+.19*sin(f))+f
      const lift=sin(swing*1.6)*.65+sin(swing*.74)*.55
      const vy=(H+135-d.origin)/d.duration
      d.vx+=dt*(2.9*(gust*92+sin(swing)*79+17+cos(f+age)*40-d.vx))
      d.vy+=dt*(3.1*(vy*(1-lift)-d.vy))
      d.centerX+=dt*d.vx;d.centerY+=dt*d.vy
      d.a=d.startA+d.spin*age+.66*(cos(swing)-cos(f))
      d.b=d.startB+sin(swing)*smooth(age*2)*1.27
      d.c=d.startC+age*d.spin*.97
      fallFocus(d,p)
      const arm=d.size*.39*cos(d.b)
      d.x=d.centerX-arm*sin(d.a)
      d.y=d.centerY+arm*cos(d.a)
      draw.leaf(d,1)
    }
    this.drops=this.drops.filter(d=>d.centerY<H+260 && d.age<d.duration+6)
    for(const m of this.dust){
      m.x=(m.x+dt*(3+9*m.z+atSun*28)+W)%W
      m.y=(m.y-dt*(4+6*m.z)+H)%H
      const x=m.x+sin(t*.53+m.phase)*9,y=m.y+cos(t*.74+m.phase)*5
      const dist=(y-SUN[1])+.56*(x-SUN[0])
      const a=exp(-dist*dist/30300)*smooth((y-225)/95)*(.5+.5*sin(m.phase+t*1.35))
      draw.mote(x,y,1.2+3.4*m.z,a)
    }
  }
}
