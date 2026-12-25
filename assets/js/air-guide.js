// The AirMouse guide: small white hands acting out each gesture, grey for what moves.
const anim=(attr,values,times,dur)=>`<animate attributeName="${attr}" values="${values.join(';')}" keyTimes="${times.join(';')}" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines="${times.slice(1).map(()=>'.4 0 .2 1').join(';')}"/>`;
const slide=(values,times,dur)=>`<animateTransform attributeName="transform" type="translate" values="${values.join(';')}" keyTimes="${times.join(';')}" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines="${times.slice(1).map(()=>'.4 0 .2 1').join(';')}"/>`;
const line=(d,w=6,extra='')=>`<path d="${d}" stroke="#f4f4f1" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round">${extra}</path>`;
const grey=(d,extra='')=>`<path d="${d}" stroke="#8d8d8d" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round">${extra}</path>`;
const OPEN=['M27 20 Q19 9 9 16','M26 33 Q17 37 9 30','4 3.4 4 3.4'],SHUT=['M27 20 Q18 13 11 22','M26 33 Q17 34 11 25','24 0 24 0'];
// A hand from the side, thumb and index opening and closing. `beat` = open or shut.
function pinch(beat,times,dur){
  const at=i=>beat.map(b=>(b?SHUT:OPEN)[i]);
  return `<path d="M25 18 Q37 13 40 25 Q41 38 30 38 Q22 38 21 30Z" fill="#f4f4f1"/>${line('M31 18 L28 9',5)}${line('M35 18 L34 9',5)}${line('M38 22 L40 14',5)}`+
    line(OPEN[0],6,anim('d',at(0),times,dur))+line(OPEN[1],6,anim('d',at(1),times,dur))+
    `<path d="M4 14 Q0 23 4 32" stroke="#f4f4f1" stroke-width="2" fill="none" stroke-dasharray="${OPEN[2]}">${anim('stroke-dasharray',at(2),times,dur)}</path>`;
}
// A hand facing you: which of index, middle, ring and little finger are up.
function raised(fingers,thumb){
  const tops=[[15,6],[22,4],[29,6],[35.5,11]];
  return `<path d="M12 24 Q12 21 16 21 H35 Q39 21 39 25 V31 Q38 41 27 41 H24 Q13 41 12 31Z" fill="#f4f4f1"/>`+
    tops.map(([x,y],i)=>line(fingers[i]?`M${x} 24 V${y}`:`M${x} 23 V20`,6)).join('')+
    (thumb?line('M14 33 L5 25',6):`<path d="M13 31 Q21 27 28 32" stroke="#171717" stroke-width="2" fill="none" stroke-linecap="round"/>`);
}
// Two fingers swipe one way, lift, and start again. The page moves with them.
function swipe(way){
  const t=[0,.12,.5,.66,1],dur=2.2,from=-way*9,to=way*9,id='air-page'+(way>0?'u':'d');
  const fade=`<animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.12;.55;.68;1" dur="${dur}s" repeatCount="indefinite"/>`;
  const rows=[-39,-29,-19,-9,1,11,21,31,41].map((y,i)=>`M57 ${y+22} H${i%3===1?70:77}`).join(' ');
  return `<g opacity="0">${fade}<g>${slide([`0 ${from}`,`0 ${from}`,`0 ${to}`,`0 ${to}`,`0 ${to}`],t,dur)}<g transform="translate(5 4) scale(.86)">${raised([1,1,0,0])}</g></g></g>`+
    `<clipPath id="${id}"><rect x="52" y="4" width="36" height="38" rx="4"/></clipPath><g clip-path="url(#${id})"><g>${slide([`0 ${from}`,`0 ${from}`,`0 ${to}`,`0 ${to*1.12}`,`0 ${to*1.12}`],t,dur)}${grey(rows)}</g></g>`+
    `<rect x="52" y="4" width="36" height="38" rx="4" fill="none" stroke="#8d8d8d" stroke-width="2.4"/>`+
    `<path d="M83.5 ${way>0?26:10} v10" stroke="#f4f4f1" stroke-width="2.6" stroke-linecap="round">${slide(['0 0','0 0',`0 ${-way*16}`,`0 ${-way*16}`,`0 ${-way*16}`],t,dur)}</path>`+
    grey(way>0?'M97 12 V33 M92 28 L97 33 L102 28':'M97 34 V13 M92 18 L97 13 L102 18');
}
const art={
  move:`<g>${slide(['0 0','7 -5','-5 3','0 0'],[0,.35,.7,1],3.2)}${raised([1,0,0,0])}<g transform="translate(66 22)">${grey('M0 -11 V11 M-11 0 H11 M-3 -8 L0 -11 L3 -8 M-3 8 L0 11 L3 8 M-8 -3 L-11 0 L-8 3 M8 -3 L11 0 L8 3')}</g></g>`,
  click:pinch([0,0,1,1,0,0],[0,.3,.42,.58,.7,1],2.4)+`<g transform="translate(66 22)">${grey('M-5 -8 L-5 7 L-1 3 L2 9 L5 7.5 L2.5 2 L7 1.5Z')}<circle r="4" fill="none" stroke="#8d8d8d" stroke-width="2" opacity="0">${anim('r',[4,4,15,15],[0,.42,.68,1],2.4)}${anim('opacity',[0,.9,0,0],[0,.42,.68,1],2.4)}</circle></g>`,
  drag:`<g>${slide(['0 0','0 0','20 0','20 0','0 0'],[0,.22,.6,.76,1],3)}${pinch([0,1,1,0,0],[0,.18,.72,.82,1],3)}<g transform="translate(62 22)">${grey('M-11 -9 H11 V9 H-11Z M-11 -4 H11')}</g></g>`,
  down:swipe(-1),
  up:swipe(1),
  park:`${raised([0,0,0,0])}<g transform="translate(66 22)">${grey('M-4 -8 V8 M4 -8 V8')}</g>`
};
const rows=[['move','Move','Point'],['click','Click','Pinch'],['drag','Drag','Pinch and move'],
  ['down','Scroll down','Two fingers, swipe up'],['up','Scroll up','Two fingers, swipe down'],['park','Pause','Make a fist']];
export const guide=()=>`<ul class="air-guide" aria-label="How to use AirMouse">${rows.map(([id,name,how])=>
  `<li data-g="${id}"><span><b>${name}</b><small>${how}</small></span><svg viewBox="0 0 104 46" aria-hidden="true">${art[id]}</svg></li>`).join('')}</ul>`;
