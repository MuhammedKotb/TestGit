/* فيلم «ساعتين» ٢٤ ثانية. frame(t,W,H) بترجع الكادر كـ SVG، بالعرض أو بالطول. */
const DUR=24,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),seg=(t,a,b)=>cl((t-a)/(b-a)),out=x=>1-(1-x)**3,back=x=>{const c=1.9;return 1+(c+1)*(x-1)**3+c*(x-1)**2},mix=(a,b,k)=>a+(b-a)*k;
function frame(t,W,H){
 const P=H>W,g=P?1010:H*.9,k=P?.95:1,cx=W/2,ty=P?330:170,big=P?150:138;let o='';
 const pop=(s,x,y,z,a,f,sh)=>{const p=seg(t,a,a+.3);return p?`<g transform="translate(${x} ${y}) scale(${Math.max(.01,back(p))})">${title(s,0,0,z,f,sh)}</g>`:''};
 const road=(c=C.ink)=>rect(0,g,W,H-g,c)+`<path d="M0 ${g+34}H${W}" stroke="${C.paper}" stroke-width="7" stroke-dasharray="60 44" stroke-dashoffset="${0}"/>`;
 const bricks=(sp,h,cols)=>{let s='';const w=P?210:236;const off=(sp%(w*4)+w*4)%(w*4);for(let i=-4;i<9;i++){const x=i*w-off+w*4*0;const j=((i%4)+4)%4;s+=at(x,g,1,block(w-26,h+[40,-60,90,0][j],cols[j][0],cols[j][1],j))}return s};
 const warm=[[C.red,'#A82213'],[C.sand,'#C79A3C'],[C.paper,'#CFCBB8'],[C.sea,C.deep]];
 if(t<1.9){/* عدّاد السينما: العجلة هي الساعة */
  const n=3-Math.floor(t/.5),u=(t%.5)/.5,a=t*Math.PI*4-Math.PI/2,R=P?230:220,y=P?620:H/2-10;
  o+=rect(0,0,W,H,C.lime);
  if(n>0){const q=u*Math.PI*2-Math.PI/2;o+=path(`M${cx} ${y}L${cx} ${y-1400}A1400 1400 0 ${u>.5?1:0} 1 ${cx+1400*Math.cos(q)} ${y+1400*Math.sin(q)}Z`,'#BDD62B')+line(`M0 ${y}H${W}M${cx} 0V${H}`,C.ink,4)+wheel(cx,y,u*360,R)+circ(cx,y,R*.52,C.paper,`stroke="${C.ink}" stroke-width="8"`)+txt(['','١','٢','٣'][n],cx,y+62,190,C.ink,'','Lalezar')}
  else o+=`<svg x="${cx-210}" y="${y-170}" width="420" height="215" viewBox="12 31 470 240"><path d="${AR}" fill="${C.ink}"/></svg>`+txt('بتقدّم',cx,y+150,90);
 }else if(t<6.6){/* فيلم المغسلة */
  const u=t-1.9,sh=u*26;
  o+=rect(0,0,W,H,C.sand)+rays(P?W*.5:W*.5,P?330:190,1500,C.sand,'#F3D98B',16,u*.12)+circ(W*(P?.8:.86),P?300:150,P?70:78,C.red);
  o+=bricks(0,P?330:225,[[C.paper,'#CFCBB8'],[C.red,'#A82213'],[C.sea,C.deep],[C.paper,'#CFCBB8']]);
  o+=road();
  const s=P?.62:.66;o+=at(W*(P?.62:.72)-sh,g+14,s,micro())+at(W*(P?.1:.38)-sh,g+14,s,car(C.red,'#A82213'))+at(W*(P?-.42:.04)-sh,g+14,s,car(C.sea,C.deep))+at(W*(P?1.16:1.06)-sh,g+14,s,car(C.paper,'#CFCBB8'));
  o+=u<2.1?pop('كل جمعة…',cx,ty-(P?20:55),big*.84,2,C.paper)+pop('نفس الفيلم.',cx,ty+(P?120:65),big*.8,2.9,C.paper,C.red)
   :pop(u<2.75?'مشوار':u<3.45?'طابور':'وشاي رابع.',cx,ty+(P?60:50),big*1.15,u<2.75?4:u<3.45?4.65:5.35,C.paper,C.red);
  if(u>2)for(let i=0;i<4;i++){const p=seg(t,4+i*.42,4.25+i*.42);if(p)o+=at(cx+(1.5-i)*(P?150:170),P?H-90:H-18,(P?1.05:.9)*back(p),tea(t+i))}
 }else if(t<8.8){/* ستوب */
  const u=t-6.6,sh=u<.3?Math.sin(u*90)*12*(1-u/.3):0,ang=-26*(1-seg(u,.05,.22));
  o+=rect(0,0,W,H,C.red)+rays(cx,P?640:H/2,1600,C.red,'#C32A17',20);
  const z=P?1:.92,cy=P?560:300;
  o+=`<g transform="translate(${cx+sh} ${cy}) scale(${z}) rotate(-4)">${rect(-290,-90,580,330,C.ink,14)}${rect(-290,-128,580,56,C.paper,6)}${[0,1,2,3,4].map(i=>path(`M${-280+i*120}-128h56l-34 56h-56Z`,C.ink)).join('')}<g transform="rotate(${ang} -290 -130)">${rect(-290,-190,580,56,C.paper,6)}${[0,1,2,3,4].map(i=>path(`M${-280+i*120}-190h56l34 56h-56Z`,C.ink)).join('')}</g>
  ${u<.95?title('ستوب!',0,140,210,C.lime,C.red):title('غيّر الفيلم.',0,120,150,C.lime,C.red)}</g>`;
 }else if(t<13){/* واشو على كورنيش دمياط الجديدة */
  const u=t-8.8,sp=u*560,hz=P?700:400;
  o+=rect(0,0,W,H,C.lime)+rays(W*.5,hz,1600,C.lime,'#C4DB2E',22,u*.1)+circ(W*(P?.5:.16),hz-10,P?150:110,C.paper);
  o+=sea(W,hz,g-hz,u);
  for(let i=0;i<7;i++)o+=at(((i*390-sp*.55)%(390*5)+390*5)%(390*5)-200,g,P?1.15:1.05,palm());
  o+=`<g transform="translate(${-(sp%46)} 0)">${rail(W+100,g)}</g>`+rect(0,g,W,H-g,C.ink)+`<path d="M0 ${g+40}H${W}" stroke="${C.paper}" stroke-width="8" stroke-dasharray="80 60" stroke-dashoffset="${sp%140}"/>`;
  const s=P?.62:.5,x=mix(-700,cx-(P?345:280),out(seg(u,0,.9)))+mix(0,1100,seg(u,3.75,4.2)**2);
  o+=at(x,g+18-800*s,s,bike(u*900,1,Math.sin(u*26)*4));
  for(let i=0;i<4;i++)o+=line(`M${x-40-i*34} ${g-60-i*52}h${-90-40*Math.abs(Math.sin(u*9+i))}`,C.paper,8);
  o+=u<1.7?pop('واشو',cx,ty+20,big*1.35,8.95,C.paper,C.red)+'':pop('المغسلة جاية لك.',cx,ty-(P?20:30),big*.72,9.3+1.2,C.paper,C.red)+pop('دمياط الجديدة',cx,ty+(P?100:80),big*.56,11.5,C.ink,C.lime);
 }else if(t<15.8){/* الغسيل */
  const u=t-13,w=seg(u,.35,1.8),s=P?1.12:1.25,x=cx-280*s,y=g+10;
  o+=rect(0,0,W,H,C.sea)+rays(cx,y-120,1600,C.sea,'#0F8D87',20,u*.15)+rect(0,g,W,H-g,C.deep);
  o+=at(x,y,s,car(C.dust,'#8F7B55',{glass:'#5b5342'}))+`<clipPath id="w"><rect x="${x-30}" y="0" width="${(600*s+40)*w}" height="${H}"/></clipPath><g clip-path="url(#w)">${at(x,y,s,car(C.red,'#A82213'))}</g>`;
  const fx=x+600*s*w;if(w>0&&w<1){let d='';for(let i=0;i<9;i++)d+=`M${W+20} ${P?520:210+i*3}Q${mix(W,fx,.6)} ${P?470+i*14:170+i*14} ${fx+12*Math.sin(t*40+i)} ${y-270*s+i*31*s}`;o+=line(d,C.paper,7,'opacity=".9"');for(let i=0;i<14;i++)o+=circ(fx-20+70*Math.sin(i*7+t*13),y-30-i*20*s,4+i%4*3,C.paper)}
  if(w>=1)for(const [i,j] of [[.12,-190],[.55,-300],[.93,-170]]){const q=back(seg(u,1.8,2.1));o+=at(x+560*s*i,y+j*s,q*s,path('M0-44Q6-6 44 0Q6 6 0 44Q-6 6-44 0Q-6-6 0-44Z',C.paper))}
  o+=u<1.25?pop('بالمية.',cx,ty+(P?40:20),big,13.15,C.lime):pop('من جوه ومن بره.',cx,ty+(P?40:10),big*.78,14.25,C.lime);
 }else if(t<19.5){/* ليك عندنا ساعتين */
  const u=t-15.8;
  if(u<1.95){o+=rect(0,0,W,H,C.red)+rays(cx,P?640:H*.55,1600,C.red,C.sand,20,u*.25);
   const r=P?138:140,yy=P?860:H-190;o+=wheel(cx-r*1.35,yy,u*500,r)+wheel(cx+r*1.35,yy,u*500,r);
   o+=(u<.75?pop('وإنت؟',cx,ty+(P?110:50),big*1.3,15.9,C.paper):pop('ليك عندنا',cx,ty-(P?10:40),big*.8,16.5,C.paper)+pop('ساعتين.',cx,ty+(P?190:130),big*1.35,16.75,C.lime));
  }else{const i=Math.min(2,Math.floor((u-1.95)/.6)),n=['الماتش من أوله','نومة العصر','قعدة البحر'][i],bg=[C.lime,C.deep,C.sand][i],f=[C.red,C.sea,C.red][i];
   o+=rect(0,0,W,H,bg)+rays(cx,g-120,1600,bg,['#C4DB2E','#0A5356','#F3D98B'][i],20)+scene(i,cx,g,P?(i==1?.96:1.15):1.05,W,H,t)+pop(n,cx,ty+(P?40:0),big*.8,17.75+i*.6,C.paper,f)}
 }else{/* التذكرة */
  const u=t-19.5;o+=rect(0,0,W,H,C.lime)+rays(cx,P?560:H/2,1600,C.lime,'#C4DB2E',24,u*.08);
  if(P){o+=pop('عرض الافتتاح',cx,290,104,19.6,C.paper,C.red)+pop('١٥٠ جنيه',cx,450,170,20.3,C.paper);
   o+=txt('غسيل داخلي وخارجي',cx,545,50,C.ink,'font-weight="700"','Readex')+txt('+ أكياس دواسات وحافظات وفوّاحة',cx,605,36,C.ink,'font-weight="600"','Readex');
   o+=rect(0,1010,W,270,C.ink)+at(mix(-700,90,out(seg(u,.2,1))),1030-800*.5,.5,bike(mix(-700,0,out(seg(u,.2,1))),1));
   o+=u>1.9?txt('واتساب',cx,1080,38,C.lime,'font-weight="600"','Readex')+`<text x="${cx}" y="1150" font-size="66" font-weight="700" font-family="Readex" fill="${C.paper}" text-anchor="middle">01033236699</text>`:'';
  }else{const q=W*.68;o+=rect(0,g,W,H-g,C.ink)+at(mix(-700,20,out(seg(u,.2,1))),g+16-800*.54,.54,bike(mix(-700,0,out(seg(u,.2,1))),1));
   o+=pop('عرض الافتتاح',q,130,88,19.6,C.paper,C.red)+pop('١٥٠ جنيه',q,290,160,20.3,C.paper);
   o+=txt('غسيل داخلي وخارجي',q,375,44,C.ink,'font-weight="700"','Readex')+txt('+ أكياس دواسات وحافظات وفوّاحة',q,430,32,C.ink,'font-weight="600"','Readex');
   if(u>1.9)o+=rect(q-270,470,540,104,C.ink,52)+`<text x="${q}" y="541" font-size="54" font-weight="700" font-family="Readex" fill="${C.lime}" text-anchor="middle">01033236699</text>`+txt('احجز على واتساب. دمياط الجديدة.',q,625,28,C.ink,'font-weight="600"','Readex')}
 }
 const j=Math.floor(t*8);/* حبر الطباعة بيتهز سنة صغيرة */
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${defs}${o}<g transform="translate(${j*5%9-9} ${j*7%9-9})">${grain(W+20,H+20,.055)}</g></svg>`}
