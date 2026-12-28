'use strict';
const el=id=>document.getElementById(id),root=document.documentElement;
function sync(){
 const light=root.dataset.theme==='light';
 document.querySelector('meta[name="theme-color"]').content=light?'#f8f8fc':'#09090e';
 el('theme').setAttribute('aria-label',light?'Switch to dark theme':'Switch to light theme');
}
sync();
el('theme').onclick=()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light';sync();try{localStorage.setItem('mahi-theme',root.dataset.theme)}catch{}};
const dhaka=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function clock(){el('time').textContent=dhaka.format(new Date())+' GMT+6'}
clock();setInterval(clock,1000);
const modal=el('case-study');
el('open').onclick=()=>modal.showModal();
el('close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
let index=0;
el('switch').onclick=()=>{index=(index+1)%3;el('model').textContent=['Orbit study','Infinity','Bloom'][index];el('take').textContent='0'+(index+1);el('still').src='./orbit-'+index+'.webp'};
window.addEventListener('load',()=>{if(!el('stage').classList.contains('active'))el('stage').classList.add('poster')});
