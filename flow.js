// The two streams are a schematic illustration of mode selection, not simulation data.
(() => {
  'use strict';
  for (const button of document.querySelectorAll('.resources button')) {
    const summary = document.getElementById(button.getAttribute('aria-controls'));
    button.hidden = false;
    button.addEventListener('click', () => {
      summary.hidden = !summary.hidden;
      button.setAttribute('aria-expanded', String(!summary.hidden));
    });
  }

  const field = document.querySelector('#field');
  const tracers = document.querySelector('#tracers');
  const control = document.querySelector('#motion');
  const backdrop = field.getContext('2d');
  const pen = tracers.getContext('2d');
  if (!backdrop || !pen) return;

  const tau = 2 * Math.PI, {sin,cos,exp,sqrt,pow} = Math;
  const smooth = x => x<0 ? 0 : x>1 ? 1 : x*x*(3-2*x);
  const bell = (x,m,s) => exp(-0.5*((x-m)/s)**2);
  const fade = t => smooth((t-.02)*4.1)*smooth((1-t)*7);
  let seed = 2789;
  function random(){
    seed = (1664525*seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const normal = () => sqrt(-2 * Math.log(1-random())) * cos(tau*random());
  const palettes = [
    ['#1e5bfb','#2f85ff','#2eabff','#59d7ff','#b4f2ff'],
    ['#c9461d','#fa5e21','#ff8746','#ffbb78','#fff2d9']
  ];

  // Parameterize a pair of twisted ribbons. Near the left the two
  // distributions overlap. Farther along they resolve into distinct lobes.
  function stream(t,side,a,b) {
    const s=side?1:-1, u=smooth((t-.34)/.49);
    const angle=t*6.1+side*.7;
    const r=a*cos(angle)-b*sin(angle), z=a*sin(angle)+b*cos(angle);
    const neck=bell(t,.435,.094);
    const knot=bell(t,.735,.133);
    const bend = 22*sin(t*7.3-.24) - 15*sin(t*10.3-2.8);
    const spread= (90*(1-u)+43*u)*(1-.78*neck)+11*knot;
    const y=294 + bend + s*(125*u+46*knot + 13*sin(t*14+side))
             +spread*(.75*r+.47*z*z+.18*sin(a*5+t*16+side)) + 15*knot*b;
    const x=t*800 + (36*z + 16*r*r)*knot + z*15*(1-u);
    return [x,y,z];
  }

  function haze(x,y,w,h,color,angle=0){
    backdrop.save();
    backdrop.translate(x,y);
    backdrop.rotate(angle);
    backdrop.scale(w,h);
    const grad=backdrop.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color);
    grad.addColorStop(1,'rgba(0,0,0,0)');
    backdrop.fillStyle=grad;
    backdrop.fillRect(-1,-1,2,2);
    backdrop.restore();
  }

  // Cache the dense part of the illustration. Only the sparse moving
  // layer needs to be redrawn on each animation frame.
  function drawField(){
    const c=backdrop;
    seed=2789;
    c.clearRect(0,0,800,600);
    c.globalCompositeOperation='lighter';
    c.globalAlpha=1;
    haze(452,236,330,145,'#01368065',-.59);
    haze(595,114,188,105,'#085cb651',.12);
    haze(550,406,255,103,'#94260939',.2);
    haze(286,293,175,168,'#284e9138');
    for(let side=0;side<2;side++){
      const colors=palettes[side];
      for(let i=0;i<230;i++){
        const angle=random()*tau;
        const radius= .42+random()*.9;
        const a=cos(angle)*radius, b=sin(angle)*radius;
        c.lineWidth=.25+random()*.51;
        c.globalAlpha=.056+random()*.149;
        const color=colors[1+Math.floor(random()*3)];
        const gradient=c.createLinearGradient(40,0,790,0);
        gradient.addColorStop(0,color+'00');
        gradient.addColorStop(.25,color+'2c');
        gradient.addColorStop(.6,color+'ff');
        gradient.addColorStop(.82,color+'ae');
        gradient.addColorStop(1,color+'00');
        c.strokeStyle=gradient;
        c.beginPath();
        for(let j=0;j<=123;j++){
          const p=stream(j/123,side,a,b);
          c.lineTo(p[0],p[1]);
        }
        c.stroke();
      }
      // Fine filaments trace the high-density portion of each branch.
      for(let i=0;i<62;i++){
        const lane=(i-31)/31;
        const a=.41+.28*lane, b=(side ? .45 : -.66)+.08*sin(i*1.1);
        const color=colors[i%3+1];
        const sheen=c.createLinearGradient(250,0,745,0);
        sheen.addColorStop(0,color+'00');
        sheen.addColorStop(.5,color+'ee');
        sheen.addColorStop(.82,color+'83');
        sheen.addColorStop(1,color+'00');
        c.strokeStyle=sheen;
        c.lineWidth=.48;
        c.globalAlpha=.125;
        c.beginPath();
        for(let j=27;j<=120;j++){
          const p=stream(j/123,side,a,b);
          c.lineTo(p[0],p[1]+lane*11);
        }
        c.stroke();
      }
      for(let group=0;group<3;group++){
        const amount=[33500,15500,4500][group];
        for(let i=0;i<amount;i++){
          const t=(group===2&&random()<.62) ? .735+normal()*.055 : random();
          if(t<=0||t>=1)continue;
          const theta=random()*tau;
          const radius=group===0 ? .86+.12*normal() : 1.12*sqrt(random());
          const p=stream(t,side,cos(theta)*radius,sin(theta)*radius);
          const jitter=[1.4,13,38][group]+pow(1-t,4)*96+32*smooth((t-.77)*5);
          const x=p[0]+normal()*jitter, y=p[1]+normal()*jitter;
          const size=(.31+pow(random(),2.6)*1.16)*(group===2 ? 1.35:1);
          const intensity=.26+random()*.74;
          const gain=[.75,.81,.89][group]*fade(t)*smooth(y/75)*smooth((600-y)/80);
          c.globalAlpha=gain*intensity;
          c.fillStyle=colors[Math.floor(pow(random(),1.3)*5)];
          c.fillRect(x,y,size,size);
        }
      }
    }
    c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
  }

  let elapsed=0, last=0, frameId=0, visible=true;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing=!reduced.matches;
  const motes=Array.from({length:1520},(_,i)=>{
    const angle=random()*tau, radius=.28+.98*random();
    return {side:i%2, a:cos(angle)*radius,b:sin(angle)*radius, offset:random(),
      speed:.025+random()*.069, size:.49+random()**3*1.27, noise:normal()*16,
      color:palettes[i%2][2+Math.floor(random()*3)]};
  });
  function trace(){
    pen.clearRect(0,0,800,600);
    pen.globalCompositeOperation='lighter';
    for(const m of motes){
      const t=(m.offset+m.speed*elapsed)%1;
      const p=stream(t,m.side,m.a,m.b);
      const y=p[1]+m.noise*(.75+.3*sin((t+m.offset)*24));
      pen.globalAlpha=fade(t)*(.6+.37*sin(t*36+m.a*7));
      pen.fillStyle=m.color;
      pen.beginPath();
      pen.arc(p[0],y,m.size,0,tau);
      pen.fill();
    }
  }
  function frame(now){
    if(now-last>=32){
      elapsed+=last ? Math.min(now-last,100)/1000 : 0;
      last=now;
      trace();
    }
    frameId=requestAnimationFrame(frame);
  }
  function sync(){
    cancelAnimationFrame(frameId);
    last=0;
    control.classList.toggle('paused',!playing);
    control.setAttribute('aria-label',playing?'Pause particle motion':'Play particle motion');
    if(playing && visible && !document.hidden)frameId=requestAnimationFrame(frame);
  }
  function size(){
    const width=field.clientWidth, height=field.clientHeight;
    if(!width || !height)return;
    const ratio=Math.min(2,Math.max(1.5,window.devicePixelRatio||1));
    if (field.width===Math.round(width*ratio) && field.height===Math.round(height*ratio))return;
    for(const ctx of [backdrop,pen]){
      ctx.canvas.width=Math.round(width*ratio);
      ctx.canvas.height=Math.round(height*ratio);
      ctx.setTransform(ctx.canvas.width/800,0,0,ctx.canvas.height/600,0,0);
    }
    drawField();
    trace();
  }
  control.addEventListener('click',()=>{playing=!playing;sync()});
  control.parentElement.hidden=false;
  reduced.addEventListener('change',()=>{playing=!reduced.matches;sync()});
  document.addEventListener('visibilitychange',sync);
  const viewer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
  viewer.observe(field);
  size();
  sync();
  let pending;
  new ResizeObserver(()=>{clearTimeout(pending);pending=setTimeout(size,130)}).observe(field);
})();
