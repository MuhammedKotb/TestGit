/* رسومات واشو: كل دالة بترجع SVG. مستخدمة في الفيلم والصفحة والمكتبة. */
const C={lime:'#D6EE3C',ink:'#16130E',red:'#E0341F',sea:'#12A099',deep:'#0B5F62',paper:'#FBFAF2',sand:'#E9C46A',grey:'#8D8B80',skin:'#B97A4E',dust:'#B7A27C'};
const at=(x,y,s,c,r=0)=>`<g transform="translate(${x} ${y}) scale(${s}) rotate(${r})">${c}</g>`;
const rect=(x,y,w,h,f,r=0,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const circ=(x,y,r,f,e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const path=(d,f,e='')=>`<path d="${d}" fill="${f}" ${e}/>`;
const line=(d,c,w,e='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
const txt=(s,x,y,z,f=C.ink,e='',font='Rakkas')=>`<text x="${x}" y="${y}" font-size="${z}" fill="${f}" font-family="${font}" text-anchor="middle" direction="rtl" ${e}>${s}</text>`;
/* عنوان أفيش: ضل سميك مزحلق زي طباعة الأوفست */
const title=(s,x,y,z,f=C.paper,sh=C.ink,e='')=>{const k=z*.055;let o='';for(let i=4;i>0;i--)o+=txt(s,x+k*i/4,y+k*i/4,z,sh,`stroke="${sh}" stroke-width="${z*.05}" stroke-linejoin="round"`);return `<g ${e}>${o}${txt(s,x,y,z,f,`stroke="${sh}" stroke-width="${z*.05}" stroke-linejoin="round" paint-order="stroke"`)}</g>`};
const defs=`<defs><pattern id="dot" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="4.5" cy="4.5" r="2.1" fill="${C.ink}"/></pattern><pattern id="dotw" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="5.5" cy="5.5" r="2.6" fill="#fff"/></pattern></defs>`;
/* شمس الأفيش */
const rays=(x,y,R,a,b,n=18,rot=0)=>{let d='';for(let i=0;i<n;i++){const p=(i+rot)/n*Math.PI*2,q=p+Math.PI/n;d+=`M${x} ${y}L${x+R*Math.cos(p)} ${y+R*Math.sin(p)}L${x+R*Math.cos(q)} ${y+R*Math.sin(q)}Z`}return circ(x,y,R,a)+path(d,b)};
const wheel=(x,y,a=0,r=118)=>at(x,y,r/118,`${circ(0,0,140,C.ink)}${circ(0,0,92,C.paper)}<g transform="rotate(${a})">${line('M0 0V-86M0 0L82-27M0 0L50 70M0 0L-50 70M0 0L-82-27',C.grey,15)}</g>${circ(0,0,86,'none',`stroke="${C.grey}" stroke-width="10"`)}${circ(0,0,25,C.red)}${line('M-112-58A126 126 0 0 1-38-120','#fff',9,'opacity=".28"')}`);
/* الموتسيكل الأصلي بتاع الهوية + سواق وصندوق اتحسّنوا. الأرض عند y=800 */
const bike=(a=0,rider=1,bob=0)=>{const L=C.lime,I=C.ink;return `<g>
${line('M335 650L560 640',C.grey,26)}${wheel(335,650,a)}${wheel(895,650,a)}
<g transform="translate(0 ${bob})">${line('M792 372L895 650',C.grey,28)}${line('M776 610A128 128 0 0 1 985 552',C.red,28)}${line('M640 716H410',C.grey,24)}
${path('M540 520H740L712 690Q708 712 684 712H574Q552 712 548 690Z',I)}${line('M560 572H722M564 604H716M568 636H711','#5d5b52',9)}
${path('M210 478H560V452C600 452 610 384 680 372L800 352L832 440C800 500 760 540 690 546H500C470 512 420 500 335 500C290 500 250 510 214 530Z',L)}
${path('M210 500C300 478 420 480 500 524H690C760 518 800 480 826 424L832 440C800 500 760 540 690 546H500C470 512 420 500 335 500C290 500 250 510 214 530Z','#A9C21F')}
${path('M438 452Q440 424 470 424H560Q590 424 604 440L584 482H438Z',I)}
${line('M796 372L764 268H706',I,20)}${line('M764 268L786 214',I,9)}<ellipse cx="792" cy="200" rx="30" ry="19" fill="${I}"/>
${path('M806 336H846Q874 336 874 366Q874 398 846 398H822Z',I)}${circ(858,367,26,'#FFF3B0')}
<g>${rect(92,150,350,302,I,36)}${rect(104,162,326,278,L,28)}${path('M104 392H430V412Q430 440 402 440H132Q104 440 104 412Z','#A9C21F')}${rect(104,208,326,9,I)}${rect(240,132,54,26,I,8)}
<svg x="146" y="238" width="242" height="130" viewBox="12 31 470 240" preserveAspectRatio="xMidYMid meet"><path d="${AR}" fill="${I}"/></svg>
${rect(104,404,326,14,C.red)}</g>
${line('M150 452V480M390 452V480',I,18)}
<svg x="660" y="424" width="92" height="75" viewBox="8 29.9 240 196.1"><path d="${ICON}" fill="${I}"/></svg>
${rider?`${line('M520 440L668 468L624 660',C.deep,62)}${line('M610 682H674',I,40)}
${path('M462 448Q448 300 520 226Q560 196 610 226Q640 300 596 448Z',C.paper)}${path('M462 448Q458 380 474 320Q520 400 600 420L596 448Z','#D9D6C6')}
${path('M474 300Q530 326 622 296L618 336Q530 362 466 340Z',C.lime)}
${line('M566 262L636 348L716 276',C.paper,46)}${circ(716,272,22,C.skin)}
${path('M560 196H612V236Q586 250 560 232Z',C.skin)}
${path('M524 150Q520 62 606 58Q684 62 682 138L676 176Q640 206 560 200Q526 194 524 150Z',C.red)}${path('M606 112H682V150Q676 170 640 170Q606 166 602 140Z',I)}${line('M622 126H664','#fff',7,'opacity=".7"')}${path('M524 150Q524 120 532 104Q560 180 676 176Q640 206 560 200Q526 194 524 150Z','#A82213')}`:''}</g></g>`};
/* عربية سيدان مربعة على ذوق الشارع المصري. العرض ٥٦٠ والأرض عند ٠ */
const car=(c=C.red,dark='#A82213',o={})=>{const g=o.glass||C.ink;return `<g>${path('M10-70Q0-150 50-156L140-166L196-250Q204-262 222-262H392Q410-262 420-248L466-168L530-154Q556-146 554-70Q554-52 536-52H26Q10-52 10-70Z',c)}
${path('M10-96H555L554-70Q554-52 536-52H26Q10-52 10-70Z',dark)}${path('M166-168L212-238H300V-168ZM316-168V-238H388L432-168Z',g)}${line('M214-178L252-230M344-178L380-226','#fff',8,'opacity=".35"')}
${line('M308-164V-60M150-130H536',dark,5)}${rect(254,-148,34,8,C.ink,4)}${rect(18,-142,34,30,'#FFF3B0',6)}${rect(524,-138,26,32,C.red,5,`stroke="${C.ink}" stroke-width="4"`)}${rect(0,-88,40,16,C.grey,6)}${rect(522,-88,40,16,C.grey,6)}
${[124,436].map(x=>circ(x,-46,48,C.ink)+circ(x,-46,24,'#D5D3C6')+circ(x,-46,8,C.ink)).join('')}</g>`};
const micro=()=>`<g>${path('M0-60V-250Q0-292 42-292H430Q470-292 486-250L520-160Q532-150 532-130V-60Z',C.paper)}${rect(0,-142,532,26,C.sea)}${path('M28-262H118V-168H28ZM134-262H232V-168H134ZM248-262H346V-168H248ZM362-262H430Q446-262 454-240L480-168H362Z',C.ink)}${rect(40,-312,350,20,C.grey,6)}${path('M0-84H532V-60H0Z','#CFCBB8')}${rect(506,-134,26,26,'#FFF3B0',5)}${[110,420].map(x=>circ(x,-46,46,C.ink)+circ(x,-46,22,'#D5D3C6')).join('')}</g>`;
/* عمارة ببلكونات وغسيل ودش وتكييف */
const block=(w,h,c,sh,seed=1)=>{let o=rect(0,-h,w,h,c)+rect(w*.74,-h,w*.26,h,sh)+rect(-8,-h-12,w+16,14,sh);const n=Math.floor(h/112);for(let i=0;i<n;i++){const y=-h+28+i*112;o+=rect(w*.1,y,w*.16,56,C.deep)+rect(w*.34,y,w*.3,62,C.ink)+rect(w*.3,y+40,w*.38,30,C.paper)+line(`M${w*.3+8} ${y+42}V${y+68}M${w*.49} ${y+42}V${y+68}M${w*.68-8} ${y+42}V${y+68}`,sh,4)+rect(w*.8,y+6,w*.12,44,C.deep);if((i+seed)%2)o+=line(`M${w*.28} ${y+76}H${w*.7}`,C.ink,2)+rect(w*.32,y+76,w*.09,30,C.red)+rect(w*.43,y+76,w*.08,24,C.paper)+rect(w*.53,y+76,w*.11,34,C.lime);else o+=rect(w*.1,y+62,w*.15,22,'#D5D3C6',2)+circ(w*.175,y+73,7,C.grey)}
return `<g>${o}${line(`M${w*.3} ${-h-12}V${-h-40}`,C.ink,5)}${path(`M${w*.3-26} ${-h-62}A32 32 0 0 0 ${w*.3+22} ${-h-26}Z`,C.grey)}</g>`};
const palm=(s=1)=>at(0,0,s,`${path('M-12 0Q-4-120 10-230L30-230Q14-120 18 0Z','#6B4A2B')}${[-160,-130,-95,-60,-25,5,-190].map(a=>`<g transform="translate(20 -232) rotate(${a})">${path('M0 0Q70-34 140 22Q70 6 0 14Z',C.deep)}</g>`).join('')}${circ(12,-218,11,C.red)}${circ(30,-214,11,C.red)}`);
const sea=(w,y,h,t=0)=>{let o=rect(0,y,w,h,C.sea);for(let i=0;i<5;i++){let d='';const yy=y+14+i*h/5;for(let x=-120+((t*30*(i%2?1:-1)+i*47)%120);x<w+120;x+=120)d+=`M${x} ${yy}q30-12 60 0`;o+=line(d,C.paper,5,'opacity=".75"')}return o};
const rail=(w,y)=>{let d='';for(let x=0;x<w;x+=46)d+=`M${x} ${y}V${y-58}`;return line(d,C.paper,8)+line(`M0 ${y-58}H${w}M0 ${y-30}H${w}`,C.paper,9)};
/* كوباية شاي مصري */
const tea=(t=0)=>`<g>${line(`M-14-150q${10*Math.sin(t*3)}-22 0-44M14-156q${-10*Math.sin(t*3)}-22 0-44`,C.paper,7,'opacity=".8"')}<ellipse cx="0" cy="2" rx="66" ry="12" fill="#D5D3C6"/>${path('M-42-130H42L30 0H-30Z','#fff','opacity=".55"')}${path('M-39-100H39L30 0H-30Z','#8E2414')}${path('M10-100H39L30 0H12Z','#5F130A')}${path('M-30-100q10-38 30-26q22-22 26 20Z','#3E7D32')}${line('M-28-88L-22-14','#fff',6,'opacity=".7"')}</g>`;
/* شخص قاعد مرتاح على كنبة */
const sofa=()=>`<g>${rect(-250,-190,500,140,C.deep,36)}${rect(-220,-120,440,76,C.sea,22)}${rect(-282,-150,74,130,C.sea,30)}${rect(208,-150,74,130,C.sea,30)}${rect(-230,-26,30,26,C.ink)}${rect(200,-26,30,26,C.ink)}
${line('M-40-130L96-122L150-12',C.ink,48)}${line('M140-6H186',C.red,26)}${path('M-96-112Q-112-236-50-262Q10-272 26-220Q30-160 14-112Z',C.paper)}${line('M4-220L84-262L70-330',C.paper,38)}${circ(68,-340,20,C.skin)}${line('M-82-216L-150-180L-190-214',C.paper,38)}${circ(-194,-218,19,C.skin)}
${path('M-62-292H-14V-250Q-38-236-62-252Z','#9C633C')}${circ(-36,-326,48,C.skin)}${path('M-88-326Q-92-388-30-382Q22-376 10-332Q-4-352-34-350Q-62-350-66-312Q-84-306-88-326Z',C.ink)}${line('M-20-304Q-8-296 4-308',C.ink,6)}${line('M-16-328v4',C.ink,7)}</g>`;
const grain=(w,h,o=.1)=>`<rect width="${w}" height="${h}" fill="url(#dot)" opacity="${o}"/>`;
/* مشاهد «أفلام الساعتين» */
const fan=(a)=>`<g>${line('M0-900V-60',C.ink,10)}${circ(0,-60,14,C.ink)}${[0,90,180,270].map(i=>`<ellipse cx="${Math.cos((a+i)*.01745)*90}" cy="-60" rx="${Math.abs(Math.cos((a+i)*.01745))*80+6}" ry="11" fill="${C.paper}"/>`).join('')}</g>`;
const nap=(t=0)=>`<g>${rect(-330,-100,660,70,C.paper,20)}${rect(-350,-250,34,250,C.ink,10)}${rect(316,-170,34,170,C.ink,10)}${rect(-330,-46,660,26,C.ink)}${rect(-310,-150,170,66,C.lime,26)}${circ(-205,-172,48,C.skin)}${path('M-252-172Q-262-232-198-226Q-166-222-160-204Q-210-208-222-176Q-232-160-252-172Z',C.ink)}${line('M-190-176q12 8 22 0',C.ink,6)}${path('M-170-100Q-150-196-40-186Q60-214 150-180Q260-190 300-100Z',C.red)}${path('M-170-100Q-60-140 60-128Q190-136 300-100Z','#A82213')}${line('M-60-184L-30-112M60-194L80-120M180-182L170-112',C.sand,9)}</g>`;
const beach=()=>`<g>${line('M60 0L10-400',C.ink,14)}${path('M-230-330Q-170-500 4-470Q190-476 250-350Z',C.red)}${path('M-118-348Q-90-470 4-470Q-10-420-4-338ZM118-346Q90-460 4-470Q140-470 250-350Z',C.paper)}
${line('M-210 0L-120-110M-90 0L-180-110M-250-100L-60-60L-20-170',C.deep,16)}${line('M-170-80L-70-66L10-10',C.ink,42)}${path('M-196-76Q-150-60-120-76L-60-190Q-100-226-140-186Z',C.lime)}${circ(-92,-236,44,C.skin)}${path('M-138-244Q-134-296-84-290Q-46-286-46-262Q-90-268-108-236Z',C.ink)}${path('M-82-246H-46V-228H-76Z',C.ink)}${line('M-90-170L-20-150L24-178',C.paper,28)}${circ(28,-180,15,C.skin)}
${at(130,-44,.62,tea(1))}${rect(70,-46,130,14,C.ink,5)}${line('M90-36L78 0M180-36L192 0',C.ink,10)}</g>`;
const lunch=(t=0)=>`<g>${rect(-330,-130,660,26,C.ink,8)}${line('M-280-108L-300 0M280-108L300 0',C.ink,20)}${path('M-330-130H330L300-60L240-104L180-60L120-104L60-60L0-104L-60-60L-120-104L-180-60L-240-104L-300-60Z',C.paper)}
<ellipse cx="0" cy="-142" rx="170" ry="26" fill="#D5D3C6"/>${[[-100,-166],[-34,-172],[34,-172],[100,-166],[-68,-200],[0,-206],[68,-200],[-34,-234],[34,-234]].map(([x,y])=>rect(x-36,y-16,72,34,'#4E8A3A',17)+line(`M${x-18} ${y-8}h26`,'#8DBB5A',5)).join('')}
${at(-250,-130,.7,tea(t))}${path('M200-150Q250-220 312-150Z',C.sand)}${line('M212-156Q250-196 300-156','#C79A3C',7)}${line(`M-50-270q${14*Math.sin(t*3)}-30 0-60M50-270q${-14*Math.sin(t*3)}-30 0-60`,C.paper,9)}</g>`;
const scene=(i,x,g,s,W,H,t=0)=>i==0?at(x,g+6,s,`${sofa()}${at(-120,-46,.5,tea(t))}`):i==1?at(x,g+4,s,nap(t))+(H?at(x+190*s,g-250*s,.8*s,fan(t*700)):''):i==2?sea(W,g-150*s,160*s,t)+rect(0,g-20,W,(H||g+400)-g+20,'#F3D98B')+at(x+20,g+30,s*.86,beach()):at(x,g+4,s,lunch(t));
