/* PixDoko — all image processing happens locally in the browser. No uploads. */
(function(){
"use strict";
const tool=document.body.dataset.tool; if(!tool) return;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const drop=$("#drop"), input=$("#file"), ws=$("#workspace"), stage=$("#stage"),
      previewImg=$("#preview"), thumbs=$("#thumbs"), results=$("#results"),
      resultList=$("#resultList"), status=$("#status");
let items=[], sel=0, outputs=[];
const fmtSize=b=>b<1024?b+" B":b<1048576?(b/1024).toFixed(1)+" KB":(b/1048576).toFixed(2)+" MB";
const val=id=>{const e=document.getElementById(id);return e?e.value:""};
const num=(id,d)=>{const v=parseFloat(val(id));return isNaN(v)?d:v};
const chk=id=>{const e=document.getElementById(id);return !!(e&&e.checked)};

drop.addEventListener("click",()=>input.click());
["dragover","dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{
  e.preventDefault(); drop.classList.toggle("over",ev==="dragover");
  if(ev==="drop") addFiles(e.dataTransfer.files);
}));
input.addEventListener("change",()=>addFiles(input.files));
document.addEventListener("paste",e=>{const f=[...(e.clipboardData||{}).files||[]]; if(f.length) addFiles(f);});

async function addFiles(fileList){
  const files=[...fileList].filter(f=>f.type.startsWith("image/"));
  if(!files.length){alert("Please choose image files (JPG, PNG, WebP, GIF…).");return;}
  for(const f of files){
    try{ const bmp=await createImageBitmap(f);
      items.push({file:f,bmp,name:f.name,w:bmp.width,h:bmp.height});
    }catch(e){ console.warn("skip",f.name,e); }
  }
  if(!items.length) return;
  drop.style.display="none"; ws.style.display="grid";
  sel=items.length-files.length<0?0:items.length-files.length;
  renderThumbs(); showPreview(); syncControls();
  status.textContent=items.length+" image(s) ready — processed on your device, never uploaded.";
}
function renderThumbs(){
  thumbs.innerHTML="";
  items.forEach((it,i)=>{const im=document.createElement("img");
    im.src=URL.createObjectURL(it.file); im.title=it.name;
    if(i===sel)im.className="on";
    im.onclick=()=>{sel=i;renderThumbs();showPreview();syncControls();};
    thumbs.appendChild(im);});
}
function showPreview(){
  const it=items[sel]; if(!it)return;
  previewImg.src=URL.createObjectURL(it.file);
  $("#imgInfo").textContent=it.name+" · "+it.w+"×"+it.h+" · "+fmtSize(it.file.size);
  previewImg.onload=()=>setupSelBox();
}
function syncControls(){
  const it=items[sel]; if(!it)return;
  const w=document.getElementById("width"),h=document.getElementById("height");
  if(w&&!w.dataset.touched)w.value=it.w;
  if(h&&!h.dataset.touched)h.value=it.h;
}
/* range value labels */
$$("input[type=range]").forEach(r=>{const o=document.getElementById(r.id+"Val");
  if(o){const f=()=>o.textContent=r.value; r.addEventListener("input",f); f();}});
/* resize lock + presets */
const wEl=document.getElementById("width"),hEl=document.getElementById("height");
if(wEl&&hEl){let ratio=0;
  wEl.addEventListener("input",()=>{wEl.dataset.touched=1;const it=items[sel];
    if(it&&chk("lock"))hEl.value=Math.round(num("width",it.w)*it.h/it.w);});
  hEl.addEventListener("input",()=>{hEl.dataset.touched=1;const it=items[sel];
    if(it&&chk("lock"))wEl.value=Math.round(num("height",it.h)*it.w/it.h);});
}
const preset=document.getElementById("preset");
if(preset)preset.addEventListener("change",()=>{
  if(!preset.value)return; const [w,h]=preset.value.split("x").map(Number);
  if(wEl){wEl.value=w;wEl.dataset.touched=1;} if(hEl){hEl.value=h;hEl.dataset.touched=1;}
});
/* selectable box for crop / blur */
let box=null;
function setupSelBox(){
  stage.querySelectorAll(".selbox").forEach(e=>e.remove()); box=null;
  if(tool!=="crop"&&tool!=="blur")return;
  box=document.createElement("div"); box.className="selbox";
  box.innerHTML="<i></i>"; stage.appendChild(box);
  const W=previewImg.clientWidth,H=previewImg.clientHeight;
  Object.assign(box.style,{left:W*0.15+"px",top:H*0.15+"px",width:W*0.7+"px",height:H*0.7+"px"});
  let mode=null,sx,sy,sl,st,sw,sh;
  box.addEventListener("pointerdown",e=>{mode=e.target.tagName==="I"?"resize":"move";
    sx=e.clientX;sy=e.clientY;sl=box.offsetLeft;st=box.offsetTop;sw=box.offsetWidth;sh=box.offsetHeight;
    box.setPointerCapture(e.pointerId);e.preventDefault();});
  box.addEventListener("pointermove",e=>{if(!mode)return;
    const dx=e.clientX-sx,dy=e.clientY-sy,W2=previewImg.clientWidth,H2=previewImg.clientHeight;
    if(mode==="move"){box.style.left=Math.max(0,Math.min(W2-sw,sl+dx))+"px";
      box.style.top=Math.max(0,Math.min(H2-sh,st+dy))+"px";}
    else{let nw=Math.max(24,Math.min(W2-sl,sw+dx)),nh=Math.max(24,Math.min(H2-st,sh+dy));
      const asp=val("aspect");
      if(tool==="crop"&&asp){const r=parseFloat(asp);nh=nw/r;if(st+nh>H2){nh=H2-st;nw=nh*r;}}
      box.style.width=nw+"px";box.style.height=nh+"px";}});
  box.addEventListener("pointerup",()=>mode=null);
  const asp=document.getElementById("aspect");
  if(asp)asp.onchange=()=>{if(!asp.value||!box)return;const r=parseFloat(asp.value);
    let nw=box.offsetWidth,nh=nw/r;const H2=previewImg.clientHeight;
    if(nh>H2){nh=H2;nw=nh*r;} box.style.width=nw+"px";box.style.height=nh+"px";};
}
function boxRect(it){
  if(!box)return{x:0,y:0,w:it.w,h:it.h};
  const sx=it.w/previewImg.clientWidth, sy=it.h/previewImg.clientHeight;
  return{x:Math.round(box.offsetLeft*sx),y:Math.round(box.offsetTop*sy),
         w:Math.round(box.offsetWidth*sx),h:Math.round(box.offsetHeight*sy)};
}
/* ---------- canvas helpers ---------- */
function canvas(w,h){const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
function toBlob(c,type,q){return new Promise(r=>c.toBlob(r,type,q));}
const extFor=t=>({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[t]||"png");
function baseName(n){return n.replace(/\.[^.]+$/,"");}
async function encode(c,it,suffix,forceType,quality){
  let type=forceType||val("format")||"image/jpeg";
  if(type==="keep")type=["image/jpeg","image/png","image/webp"].includes(it.file.type)?it.file.type:"image/jpeg";
  const q=quality!==undefined?quality:num("quality",85)/100;
  const blob=await toBlob(c,type,type==="image/png"?undefined:q);
  return{blob,name:baseName(it.name)+suffix+"."+extFor(type),w:c.width,h:c.height,before:it.file.size};
}
function drawFiltered(ctx,it,w,h){
  const f=[];
  if(tool==="editor"){
    f.push("brightness("+num("brightness",100)+"%)","contrast("+num("contrast",100)+"%)",
      "saturate("+num("saturation",100)+"%)","hue-rotate("+num("hue",0)+"deg)",
      "grayscale("+num("grayscale",0)+"%)","sepia("+num("sepia",0)+"%)");
  }
  ctx.filter=f.length?f.join(" "):"none";
  ctx.drawImage(it.bmp,0,0,w,h); ctx.filter="none";
}

/* ---------- per-tool processing ---------- */
async function processOne(it){
  switch(tool){
  case "compress":{let w=it.w,h=it.h;const mw=num("maxWidth",0);
    if(mw&&w>mw){h=Math.round(h*mw/w);w=mw;}
    const target=num("targetKB",0)*1024;
    if(target>0){ /* find highest quality (then smaller size) that fits target KB */
      let scale=1,best=null;
      for(let attempt=0;attempt<6&&!best;attempt++){
        const c=canvas(w*scale,h*scale);
        c.getContext("2d").drawImage(it.bmp,0,0,c.width,c.height);
        let lo=5,hi=96;
        for(let i=0;i<8;i++){const q=Math.round((lo+hi)/2);
          const blob=await toBlob(c,"image/jpeg",q/100);
          if(blob.size<=target){best={blob,c};lo=q+1;}else hi=q-1;
          if(lo>hi)break;}
        if(!best)scale*=0.75;
      }
      if(best)return{blob:best.blob,name:baseName(it.name)+"-compressed.jpg",
        w:best.c.width,h:best.c.height,before:it.file.size};
    }
    const c=canvas(w,h);c.getContext("2d").drawImage(it.bmp,0,0,w,h);
    return encode(c,it,"-compressed");}
  case "resize":{const w=num("width",it.w),h=num("height",it.h);
    const c=canvas(w,h),x=c.getContext("2d");x.imageSmoothingQuality="high";
    x.drawImage(it.bmp,0,0,w,h);return encode(c,it,"-"+w+"x"+h);}
  case "crop":{const r=boxRect(it),c=canvas(r.w,r.h);
    c.getContext("2d").drawImage(it.bmp,r.x,r.y,r.w,r.h,0,0,r.w,r.h);
    return encode(c,it,"-cropped");}
  case "convert":{const c=canvas(it.w,it.h),x=c.getContext("2d");
    if(val("format")==="image/jpeg"){x.fillStyle=val("bg")||"#ffffff";x.fillRect(0,0,it.w,it.h);}
    x.drawImage(it.bmp,0,0);return encode(c,it,"");}
  case "rotate":{const ang=num("angle",90)*Math.PI/180,flip=val("flip");
    const swap=Math.abs(Math.sin(ang))>0.7;
    const c=canvas(swap?it.h:it.w,swap?it.w:it.h),x=c.getContext("2d");
    x.translate(c.width/2,c.height/2);x.rotate(ang);
    x.scale(flip==="h"?-1:1,flip==="v"?-1:1);
    x.drawImage(it.bmp,-it.w/2,-it.h/2);return encode(c,it,"-rotated");}
  case "watermark":{const c=canvas(it.w,it.h),x=c.getContext("2d");
    x.drawImage(it.bmp,0,0);
    const size=Math.max(14,it.w*num("size",5)/100);
    x.font="800 "+size+"px Inter,system-ui,sans-serif";
    x.globalAlpha=num("opacity",55)/100;x.fillStyle=val("color")||"#ffffff";
    x.strokeStyle="rgba(0,0,0,.35)";x.lineWidth=size/14;
    const t=val("text")||"PixDoko",tw=x.measureText(t).width,pad=size*0.7;
    const pos=val("position")||"br";
    const draw=(px,py)=>{x.strokeText(t,px,py);x.fillText(t,px,py);};
    if(pos==="tile"){x.save();x.translate(it.w/2,it.h/2);x.rotate(-0.5);
      for(let yy=-it.h;yy<it.h;yy+=size*3.2)for(let xx=-it.w;xx<it.w;xx+=tw+size*2)draw(xx,yy);
      x.restore();}
    else{const px=pos.includes("l")?pad:pos.includes("r")?it.w-tw-pad:(it.w-tw)/2;
      const py=pos.startsWith("t")?pad+size:pos==="center"?it.h/2:it.h-pad;
      draw(px,py);}
    x.globalAlpha=1;return encode(c,it,"-watermarked");}
  case "meme":{const c=canvas(it.w,it.h),x=c.getContext("2d");
    x.drawImage(it.bmp,0,0);
    const size=it.w*num("size",9)/100;
    x.font="900 "+size+"px Impact,Arial Black,sans-serif";
    x.textAlign="center";x.fillStyle="#fff";x.strokeStyle="#000";x.lineWidth=size/8;
    const line=(t,y)=>{t=(t||"").toUpperCase();if(!t)return;
      x.strokeText(t,it.w/2,y,it.w*0.94);x.fillText(t,it.w/2,y,it.w*0.94);};
    line(val("top"),size*1.15);line(val("bottom"),it.h-size*0.35);
    return encode(c,it,"-meme");}
  case "blur":{const r=boxRect(it),c=canvas(it.w,it.h),x=c.getContext("2d");
    x.drawImage(it.bmp,0,0);
    if(val("mode")==="pixelate"){const px=Math.max(4,num("strength",16));
      const sw=Math.max(1,Math.round(r.w/px)),sh=Math.max(1,Math.round(r.h/px));
      const t=canvas(sw,sh);t.getContext("2d").drawImage(it.bmp,r.x,r.y,r.w,r.h,0,0,sw,sh);
      x.imageSmoothingEnabled=false;x.drawImage(t,r.x,r.y,r.w,r.h);x.imageSmoothingEnabled=true;}
    else{x.save();x.beginPath();x.rect(r.x,r.y,r.w,r.h);x.clip();
      x.filter="blur("+num("strength",16)+"px)";x.drawImage(it.bmp,0,0);x.restore();}
    return encode(c,it,"-blurred");}
  case "editor":{const c=canvas(it.w,it.h),x=c.getContext("2d");
    drawFiltered(x,it,it.w,it.h);
    const t=val("text");
    if(t){const size=it.w*num("textSize",6)/100;
      x.font="800 "+size+"px Inter,system-ui,sans-serif";x.textAlign="center";
      x.fillStyle=val("textColor")||"#ffffff";x.strokeStyle="rgba(0,0,0,.4)";x.lineWidth=size/12;
      const y=val("textPos")==="top"?size*1.3:it.h-size*0.6;
      x.strokeText(t,it.w/2,y,it.w*0.94);x.fillText(t,it.w/2,y,it.w*0.94);}
    return encode(c,it,"-edited");}
  case "upscale":{const s=num("scale",2),c=canvas(it.w*s,it.h*s),x=c.getContext("2d");
    x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";
    x.drawImage(it.bmp,0,0,c.width,c.height);
    if(chk("sharpen"))sharpen(x,c.width,c.height);
    return encode(c,it,"-"+s+"x");}
  case "remove-bg":{const c=canvas(it.w,it.h),x=c.getContext("2d");
    x.drawImage(it.bmp,0,0);
    const img=x.getImageData(0,0,it.w,it.h),d=img.data,tol=num("tolerance",42)*2.55;
    const corners=[[0,0],[it.w-1,0],[0,it.h-1],[it.w-1,it.h-1]].map(([cx,cy])=>{
      const i=(cy*it.w+cx)*4;return[d[i],d[i+1],d[i+2]];});
    for(let i=0;i<d.length;i+=4){
      let best=1e9;
      for(const[r,g,b]of corners){const dist=Math.hypot(d[i]-r,d[i+1]-g,d[i+2]-b);if(dist<best)best=dist;}
      if(best<tol)d[i+3]=0;
      else if(best<tol*1.6)d[i+3]=Math.round(255*(best-tol)/(tol*0.6));
    }
    x.putImageData(img,0,0);
    return encode(c,it,"-no-bg","image/png");}
  }
  throw new Error("unknown tool "+tool);
}
function sharpen(x,w,h){
  const src=x.getImageData(0,0,w,h),out=x.createImageData(w,h);
  const s=src.data,o=out.data,k=[0,-1,0,-1,5,-1,0,-1,0];
  for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){
    const i=(y*w+xx)*4;
    if(xx===0||y===0||xx===w-1||y===h-1){o[i]=s[i];o[i+1]=s[i+1];o[i+2]=s[i+2];o[i+3]=s[i+3];continue;}
    for(let ch=0;ch<3;ch++){let v=0,ki=0;
      for(let ky=-1;ky<=1;ky++)for(let kx=-1;kx<=1;kx++)
        v+=s[((y+ky)*w+(xx+kx))*4+ch]*k[ki++];
      o[i+ch]=Math.max(0,Math.min(255,v));}
    o[i+3]=s[i+3];}
  x.putImageData(out,0,0);
}
async function processCollage(){
  const cols=num("cols",2),gap=num("gap",12),cell=num("cell",600);
  const rows=Math.ceil(items.length/cols);
  const W=cols*cell+gap*(cols+1),H=rows*cell+gap*(rows+1);
  const c=canvas(W,H),x=c.getContext("2d");
  x.fillStyle=val("bg")||"#ffffff";x.fillRect(0,0,W,H);
  items.forEach((it,i)=>{
    const cx=gap+(i%cols)*(cell+gap),cy=gap+Math.floor(i/cols)*(cell+gap);
    const s=Math.max(cell/it.w,cell/it.h),dw=it.w*s,dh=it.h*s;
    x.save();x.beginPath();x.rect(cx,cy,cell,cell);x.clip();
    x.drawImage(it.bmp,cx+(cell-dw)/2,cy+(cell-dh)/2,dw,dh);x.restore();});
  return[await encode(c,items[0],"-collage")];
}
/* ---------- run + results ---------- */
$("#run").addEventListener("click",async()=>{
  if(!items.length)return;
  const btn=$("#run");btn.disabled=true;btn.textContent="Processing…";
  try{
    outputs=tool==="collage"?await processCollage()
      :await Promise.all(items.map(processOne));
    showResults();
  }catch(e){console.error(e);alert("Something went wrong processing that image. Try a smaller file.");}
  btn.disabled=false;btn.textContent=btn.dataset.label||"Process image";
});
function showResults(){
  results.style.display="block";resultList.innerHTML="";
  outputs.forEach(o=>{
    const url=URL.createObjectURL(o.blob);
    const div=document.createElement("div");div.className="result";
    const saved=o.before?Math.round((1-o.blob.size/o.before)*100):0;
    div.innerHTML='<img src="'+url+'"><div class="meta"><b></b><br><small>'+
      o.w+"×"+o.h+" · "+fmtSize(o.blob.size)+
      (saved>0?" · "+saved+"% smaller":"")+'</small></div>';
    div.querySelector("b").textContent=o.name;
    const a=document.createElement("a");a.className="btn";a.textContent="Download";
    a.href=url;a.download=o.name;div.appendChild(a);
    resultList.appendChild(div);});
  $("#zipBtn").style.display=outputs.length>1?"inline-block":"none";
  results.scrollIntoView({behavior:"smooth",block:"nearest"});
}
$("#again").addEventListener("click",()=>{
  items=[];outputs=[];input.value="";results.style.display="none";
  ws.style.display="none";drop.style.display="block";});
/* ---------- store-only ZIP writer ---------- */
const CRC=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;
  for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}
  return buf=>{let c=0xFFFFFFFF;for(const b of buf)c=t[(c^b)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;};})();
$("#zipBtn").addEventListener("click",async()=>{
  const enc=new TextEncoder(),parts=[],central=[];let offset=0;
  for(const o of outputs){
    const data=new Uint8Array(await o.blob.arrayBuffer());
    const name=enc.encode(o.name),crc=CRC(data);
    const head=new DataView(new ArrayBuffer(30));
    head.setUint32(0,0x04034b50,true);head.setUint16(4,20,true);
    head.setUint32(14,crc,true);head.setUint32(18,data.length,true);
    head.setUint32(22,data.length,true);head.setUint16(26,name.length,true);
    parts.push(new Uint8Array(head.buffer),name,data);
    const cen=new DataView(new ArrayBuffer(46));
    cen.setUint32(0,0x02014b50,true);cen.setUint16(4,20,true);cen.setUint16(6,20,true);
    cen.setUint32(16,crc,true);cen.setUint32(20,data.length,true);
    cen.setUint32(24,data.length,true);cen.setUint16(28,name.length,true);
    cen.setUint32(42,offset,true);
    central.push(new Uint8Array(cen.buffer),name);
    offset+=30+name.length+data.length;}
  const cenSize=central.reduce((a,p)=>a+p.length,0);
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,outputs.length,true);
  end.setUint16(10,outputs.length,true);end.setUint32(12,cenSize,true);
  end.setUint32(16,offset,true);
  const blob=new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:"application/zip"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download="pixdoko-"+tool+".zip";a.click();
});
})();
