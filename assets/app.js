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

const PDF_TOOLS=["merge-pdf","split-pdf","compress-pdf","pdf-to-jpg","rotate-pdf"];
let pdfFiles=[];
async function addFiles(fileList){
  if(PDF_TOOLS.includes(tool)){
    const files=[...fileList].filter(f=>f.type==="application/pdf"||/\.pdf$/i.test(f.name));
    if(!files.length){alert("Please choose PDF files.");return;}
    pdfFiles.push(...files);
    drop.style.display="none"; ws.style.display="grid";
    previewImg.removeAttribute("src");
    let info=[];
    for(const f of pdfFiles){
      let pages="?";
      try{const doc=await PDFLib.PDFDocument.load(await f.arrayBuffer());
        pages=doc.getPageCount();}catch(e){}
      info.push(f.name+" · "+pages+" page(s) · "+fmtSize(f.size));
    }
    $("#imgInfo").innerHTML=info.join("<br>");
    status.textContent=pdfFiles.length+" PDF(s) ready — processed on your device, never uploaded.";
    return;
  }
  let files=[...fileList].filter(f=>f.type.startsWith("image/")||/\.hei[cf]$/i.test(f.name)||(tool==="svg"&&/\.svg$/i.test(f.name)));
  if(!files.length){alert("Please choose image files (JPG, PNG, WebP, GIF, HEIC…).");return;}
  for(let f of files){
    try{
      if(/\.hei[cf]$/i.test(f.name)||/hei[cf]/.test(f.type)){
        if(!window.heic2any){alert("HEIC converter is still loading — try again in a few seconds.");continue;}
        status.textContent="Converting HEIC…";
        const out=await window.heic2any({blob:f,toType:"image/jpeg",quality:0.92});
        const blob=Array.isArray(out)?out[0]:out;
        f=new File([blob],f.name.replace(/\.hei[cf]$/i,".jpg"),{type:"image/jpeg"});
      }
      let bmp;
      if(/\.svg$/i.test(f.name)||f.type==="image/svg+xml"){
        const url=URL.createObjectURL(f);
        bmp=await new Promise((res,rej)=>{const im=new Image();
          im.onload=()=>res(im);im.onerror=rej;im.src=url;});
        const sw=bmp.naturalWidth||800,sh=bmp.naturalHeight||800;
        const sc=document.createElement("canvas");
        sc.width=2048;sc.height=Math.max(1,Math.round(2048*sh/sw));
        sc.getContext("2d").drawImage(bmp,0,0,sc.width,sc.height);
        bmp=await createImageBitmap(sc);
      }else bmp=await createImageBitmap(f);
      items.push({file:f,bmp,name:f.name,w:bmp.width,h:bmp.height});
    }catch(e){ console.warn("skip",f.name,e); }
  }
  if(!items.length) return;
  drop.style.display="none"; ws.style.display="grid";
  sel=Math.max(0,items.length-1);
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
      let scale=1,best=null,smallest=null;
      for(let attempt=0;attempt<6&&!best;attempt++){
        const c=canvas(w*scale,h*scale);
        c.getContext("2d").drawImage(it.bmp,0,0,c.width,c.height);
        let lo=5,hi=96;
        for(let i=0;i<8;i++){const q=Math.round((lo+hi)/2);
          const blob=await toBlob(c,"image/jpeg",q/100);
          if(!smallest||blob.size<smallest.blob.size)smallest={blob,c};
          if(blob.size<=target){best={blob,c};lo=q+1;}else hi=q-1;
          if(lo>hi)break;}
        if(!best)scale*=0.75;
      }
      const chosen=best||smallest;
      if(chosen)return{blob:chosen.blob,name:baseName(it.name)+"-compressed.jpg",
        w:chosen.c.width,h:chosen.c.height,before:it.file.size};
    }
    const c=canvas(w,h);c.getContext("2d").drawImage(it.bmp,0,0,w,h);
    return encode(c,it,"-compressed");}
  case "resize":{const w=Math.max(1,Math.min(8000,num("width",it.w))),h=Math.max(1,Math.min(8000,num("height",it.h)));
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
    const logoInput=document.getElementById("logoFile");
    if(logoInput&&logoInput.files&&logoInput.files[0]){
      const logo=await createImageBitmap(logoInput.files[0]);
      const lw=it.w*num("size",5)/100*4, lh=lw*logo.height/logo.width, pad=lw*0.18;
      x.globalAlpha=num("opacity",55)/100;
      const pos=val("position")||"br";
      const drawLogo=(px,py)=>x.drawImage(logo,px,py,lw,lh);
      if(pos==="tile"){for(let yy=pad;yy<it.h;yy+=lh*2.2)for(let xx=pad;xx<it.w;xx+=lw*1.6)drawLogo(xx,yy);}
      else{const px=pos.includes("l")?pad:pos.includes("r")?it.w-lw-pad:(it.w-lw)/2;
        const py=pos.startsWith("t")?pad:pos==="center"?(it.h-lh)/2:it.h-lh-pad;
        drawLogo(px,py);}
      x.globalAlpha=1;return encode(c,it,"-watermarked");
    }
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
    const fr=val("frame");
    if(fr){const b=Math.round(Math.min(it.w,it.h)*0.045);
      x.fillStyle=fr==="mint"?"#20b486":fr;
      x.fillRect(0,0,it.w,b);x.fillRect(0,it.h-(fr==="polaroid"?b*4:b),it.w,fr==="polaroid"?b*4:b);
      x.fillRect(0,0,b,it.h);x.fillRect(it.w-b,0,b,it.h);}
    return encode(c,it,"-edited");}
  case "upscale":{const s=num("scale",2),c=canvas(it.w*s,it.h*s),x=c.getContext("2d");
    x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";
    x.drawImage(it.bmp,0,0,c.width,c.height);
    if(chk("sharpen"))sharpen(x,c.width,c.height);
    return encode(c,it,"-"+s+"x");}
  case "remove-bg":{const c=canvas(it.w,it.h),x=c.getContext("2d");
    x.drawImage(it.bmp,0,0);
    const img=x.getImageData(0,0,it.w,it.h),d=img.data,tol=num("tolerance",42)*2.55;
    /* flood fill from the edges: only background connected to the border is
       removed, so same-coloured parts of the subject survive */
    const W=it.w,H=it.h,seen=new Uint8Array(W*H),stack=[];
    const cornerCols=[[0,0],[W-1,0],[0,H-1],[W-1,H-1]].map(([cx,cy])=>{
      const i=(cy*W+cx)*4;return[d[i],d[i+1],d[i+2]];});
    const distToBg=i=>{let best=1e9;
      for(const[r,g,b]of cornerCols){
        const dist=Math.hypot(d[i]-r,d[i+1]-g,d[i+2]-b);if(dist<best)best=dist;}
      return best;};
    for(let px=0;px<W;px++){stack.push(px,(H-1)*W+px);}
    for(let py=0;py<H;py++){stack.push(py*W,py*W+W-1);}
    while(stack.length){
      const p=stack.pop(); if(seen[p])continue; seen[p]=1;
      const i=p*4,dist=distToBg(i);
      if(dist<tol){d[i+3]=0;}
      else if(dist<tol*1.5){d[i+3]=Math.round(255*(dist-tol)/(tol*0.5));continue;}
      else continue;
      const px=p%W,py=(p/W)|0;
      if(px>0)stack.push(p-1); if(px<W-1)stack.push(p+1);
      if(py>0)stack.push(p-W); if(py<H-1)stack.push(p+W);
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
  const cols=Math.max(1,Math.min(6,num("cols",2))),gap=Math.max(0,Math.min(80,num("gap",12))),cell=Math.max(100,Math.min(1200,num("cell",600)));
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
/* ---------- sample image, presets, QR ---------- */
const sampleBtn=document.getElementById("sampleBtn");
if(sampleBtn)sampleBtn.addEventListener("click",async e=>{
  e.stopPropagation();
  const c=canvas(1200,800),x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,1200,800);
  g.addColorStop(0,"#20b486");g.addColorStop(1,"#0b3d2c");
  x.fillStyle=g;x.fillRect(0,0,1200,800);
  x.fillStyle="#ffd166";x.beginPath();x.arc(950,180,90,0,7);x.fill();
  x.fillStyle="#10231c";
  x.beginPath();x.moveTo(0,800);x.lineTo(350,380);x.lineTo(650,800);x.fill();
  x.beginPath();x.moveTo(420,800);x.lineTo(800,300);x.lineTo(1200,800);x.fill();
  x.fillStyle="#fff";x.font="800 64px Inter,system-ui,sans-serif";
  x.fillText("PixDoko sample",60,120);
  x.font="400 34px Inter,system-ui,sans-serif";
  x.fillText("Try every tool on this image",62,175);
  const blob=await toBlob(c,"image/jpeg",0.92);
  addFiles([new File([blob],"pixdoko-sample.jpg",{type:"image/jpeg"})]);
});
const PRESETS={vivid:{brightness:105,contrast:118,saturation:145,hue:0,grayscale:0,sepia:0},
  bw:{brightness:102,contrast:115,saturation:0,hue:0,grayscale:100,sepia:0},
  vintage:{brightness:106,contrast:92,saturation:78,hue:0,grayscale:0,sepia:55},
  warm:{brightness:106,contrast:104,saturation:118,hue:-8,grayscale:0,sepia:22},
  cool:{brightness:102,contrast:106,saturation:104,hue:10,grayscale:0,sepia:0},
  reset:{brightness:100,contrast:100,saturation:100,hue:0,grayscale:0,sepia:0}};
const presetsEl=document.getElementById("presets");
if(presetsEl)presetsEl.addEventListener("click",e=>{
  const p=PRESETS[e.target.dataset.preset]; if(!p)return;
  for(const k in p){const el=document.getElementById(k);
    if(el){el.value=p[k];el.dispatchEvent(new Event("input"));}}
});
if(tool==="qr"){
  drop.style.display="none"; ws.style.display="grid";
  $("#imgInfo").textContent="Your QR code preview appears here.";
  const typeEl=document.getElementById("qrType");
  typeEl.addEventListener("change",()=>{
    document.getElementById("wifiFields").style.display=typeEl.value==="wifi"?"block":"none";
    document.getElementById("qrLabel").textContent=
      {url:"Link or text",wifi:"Wi-Fi network name (SSID)",phone:"Phone number",email:"Email address"}[typeEl.value];
  });
}
async function processQR(){
  if(!window.QRCode)throw new Error("QR library still loading — wait a few seconds and retry.");
  const t=val("qrType"),text=val("qrText").trim();
  if(!text){alert("Type the link or text first.");return[];}
  let payload=text;
  if(t==="wifi")payload="WIFI:T:"+val("wifiSec")+";S:"+text+";P:"+val("wifiPass")+";;";
  if(t==="phone")payload="tel:"+text.replace(/\s/g,"");
  if(t==="email")payload="mailto:"+text;
  const size=num("qrSize",1024),c=canvas(size,size);
  await window.QRCode.toCanvas(c,payload,{width:size,margin:2,
    color:{dark:val("qrColor")||"#10231c",light:"#ffffff"}});
  previewImg.src=c.toDataURL("image/png");
  const blob=await toBlob(c,"image/png");
  return[{blob,name:"pixdoko-qr.png",w:size,h:size,before:0}];
}
async function processPDF(){
  const page=["a4","letter","fit"].includes(val("page"))?val("page"):"a4",margin=num("margin",36);
  const sizes={a4:[595,842],letter:[612,792]};
  const enc=new TextEncoder();let objects=[],offsets=[];
  const addObj=body=>{objects.push(body);return objects.length;};
  const pages=[];
  for(const it of items){
    const c=canvas(it.w,it.h),x=c.getContext("2d");
    x.fillStyle="#fff";x.fillRect(0,0,it.w,it.h);x.drawImage(it.bmp,0,0);
    const jpg=new Uint8Array(await (await toBlob(c,"image/jpeg",0.9)).arrayBuffer());
    let pw,ph,iw,ih,ix,iy;
    if(page==="fit"){pw=it.w*72/150;ph=it.h*72/150;iw=pw;ih=ph;ix=0;iy=0;}
    else{[pw,ph]=sizes[page];
      const landscape=it.w>it.h; if(landscape)[pw,ph]=[ph,pw];
      const s=Math.min((pw-margin*2)/it.w,(ph-margin*2)/it.h);
      iw=it.w*s;ih=it.h*s;ix=(pw-iw)/2;iy=(ph-ih)/2;}
    const imgId=addObj({stream:jpg,dict:"/Type /XObject /Subtype /Image /Width "+it.w+
      " /Height "+it.h+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode"});
    const content="q "+iw.toFixed(2)+" 0 0 "+ih.toFixed(2)+" "+ix.toFixed(2)+" "+iy.toFixed(2)+" Do Q";
    const contentId=addObj({stream:enc.encode(content),dict:""});
    const pageId=addObj({text:"<< /Type /Page /Parent PAGESREF /MediaBox [0 0 "+pw+" "+ph+
      "] /Contents "+contentId+" 0 R /Resources << /XObject << /Im "+imgId+" 0 R >> >> >>"});
    /* fix image reference name in content */
    objects[contentId-1].stream=enc.encode(content.replace(" Do"," /Im Do"));
    pages.push(pageId);
  }
  objects.unshift(null,null); /* 1=catalog 2=pages, filled below; ids shifted by 2 */
  const fix=s=>s.replace(/(\d+) 0 R/g,(m,n)=> (parseInt(n)+2)+" 0 R");
  for(let i=2;i<objects.length;i++)if(objects[i].text)objects[i].text=fix(objects[i].text).replace("PAGESREF","2 0 R");
  objects[0]={text:"<< /Type /Catalog /Pages 2 0 R >>"};
  objects[1]={text:"<< /Type /Pages /Kids ["+pages.map(p=>(p+2)+" 0 R").join(" ")+"] /Count "+pages.length+" >>"};
  let out=[enc.encode("%PDF-1.4\n")],pos=out[0].length;
  objects.forEach((o,i)=>{offsets[i]=pos;
    const head=enc.encode((i+1)+" 0 obj\n");
    let body;
    if(o.stream){body=[enc.encode("<< "+o.dict+" /Length "+o.stream.length+" >>\nstream\n"),
      o.stream,enc.encode("\nendstream")];}
    else body=[enc.encode(o.text)];
    const tail=enc.encode("\nendobj\n");
    [head,...body,tail].forEach(part=>{out.push(part);pos+=part.length;});});
  const xrefPos=pos;
  let xref="xref\n0 "+(objects.length+1)+"\n0000000000 65535 f \n";
  offsets.forEach(o=>{xref+=String(o).padStart(10,"0")+" 00000 n \n";});
  xref+="trailer\n<< /Size "+(objects.length+1)+" /Root 1 0 R >>\nstartxref\n"+xrefPos+"\n%%EOF";
  out.push(enc.encode(xref));
  const blob=new Blob(out,{type:"application/pdf"});
  return[{blob,name:"pixdoko-images.pdf",w:items.length,h:0,before:items.reduce((a,i)=>a+i.file.size,0)}];
}
async function processFavicon(){
  const it=items[sel],outs=[];
  for(const size of [16,32,48,180,512]){
    const c=canvas(size,size),x=c.getContext("2d");
    const bg=val("favBg");
    if(bg!=="transparent"){x.fillStyle=bg;x.fillRect(0,0,size,size);}
    const s=Math.min(it.w,it.h);
    x.drawImage(it.bmp,(it.w-s)/2,(it.h-s)/2,s,s,0,0,size,size);
    const blob=await toBlob(c,"image/png");
    outs.push({blob,name:"favicon-"+size+"x"+size+".png",w:size,h:size,before:it.file.size});
  }
  return outs;
}
/* ---------- PDF tools ---------- */
function parsePages(str,total){
  if(!str||!str.trim())return null;
  const out=[];
  for(const part of str.split(",")){
    const m=part.trim().match(/^(\d+)\s*-\s*(\d+)$/);
    if(m){for(let i=+m[1];i<=+m[2];i++)if(i>=1&&i<=total)out.push(i-1);}
    else{const n=parseInt(part);if(n>=1&&n<=total)out.push(n-1);}
  }
  return out;
}
async function loadPdfJs(file){
  if(!window.pdfjsLib)throw new Error("PDF reader still loading — wait a few seconds and retry.");
  pdfjsLib.GlobalWorkerOptions.workerSrc=
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  return pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
}
async function processPdfTool(){
  if(!window.PDFLib)throw new Error("PDF library still loading — wait a few seconds and retry.");
  const {PDFDocument,degrees}=PDFLib;
  const before=pdfFiles.reduce((a,f)=>a+f.size,0);
  if(tool==="merge-pdf"){
    const out=await PDFDocument.create();
    for(const f of pdfFiles){
      const src=await PDFDocument.load(await f.arrayBuffer());
      const pages=await out.copyPages(src,src.getPageIndices());
      pages.forEach(p=>out.addPage(p));
    }
    const bytes=await out.save();
    return[{blob:new Blob([bytes],{type:"application/pdf"}),name:"pixdoko-merged.pdf",
      w:out.getPageCount(),h:0,before}];
  }
  const file=pdfFiles[0];
  if(tool==="split-pdf"){
    const src=await PDFDocument.load(await file.arrayBuffer());
    const total=src.getPageCount(),selPages=parsePages(val("pages"),total);
    if(selPages&&selPages.length){
      const out=await PDFDocument.create();
      (await out.copyPages(src,selPages)).forEach(p=>out.addPage(p));
      return[{blob:new Blob([await out.save()],{type:"application/pdf"}),
        name:baseName(file.name)+"-pages.pdf",w:selPages.length,h:0,before}];
    }
    const outs=[];
    for(let i=0;i<total;i++){
      const out=await PDFDocument.create();
      (await out.copyPages(src,[i])).forEach(p=>out.addPage(p));
      outs.push({blob:new Blob([await out.save()],{type:"application/pdf"}),
        name:baseName(file.name)+"-page-"+(i+1)+".pdf",w:1,h:0,before:file.size});
    }
    return outs;
  }
  if(tool==="rotate-pdf"){
    const doc=await PDFDocument.load(await file.arrayBuffer());
    const total=doc.getPageCount(),selPages=parsePages(val("pages"),total);
    const targets=selPages&&selPages.length?selPages:doc.getPageIndices();
    targets.forEach(i=>{const p=doc.getPage(i);
      p.setRotation(degrees((p.getRotation().angle+num("angle",90))%360));});
    return[{blob:new Blob([await doc.save()],{type:"application/pdf"}),
      name:baseName(file.name)+"-rotated.pdf",w:total,h:0,before}];
  }
  if(tool==="pdf-to-jpg"){
    const pdf=await loadPdfJs(file),scale=num("scale",2.5),outs=[];
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i),vp=page.getViewport({scale});
      const c=canvas(vp.width,vp.height);
      await page.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;
      outs.push({blob:await toBlob(c,"image/jpeg",0.92),
        name:baseName(file.name)+"-page-"+i+".jpg",w:c.width,h:c.height,before:file.size});
    }
    return outs;
  }
  if(tool==="compress-pdf"){
    const pdf=await loadPdfJs(file),q=num("level",0.65);
    const scale=q>0.8?1.6:q>0.55?1.25:1.0;
    const imgs=[];
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i),vp=page.getViewport({scale});
      const c=canvas(vp.width,vp.height),x=c.getContext("2d");
      x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);
      await page.render({canvasContext:x,viewport:vp}).promise;
      const bmp=await createImageBitmap(c);
      imgs.push({bmp,w:c.width,h:c.height,file:{size:0},name:"page"+i});
    }
    const savedItems=items; items=imgs;
    const pageEl=document.getElementById("page");
    const out=await processPDF();
    items=savedItems;
    out[0].name=baseName(file.name)+"-compressed.pdf"; out[0].before=before;
    return out;
  }
  return[];
}
async function processGif(){
  if(!window.gifshot)throw new Error("GIF library still loading — wait a few seconds and retry.");
  if(items.length<2)throw new Error("Add at least 2 images for a GIF.");
  const w=num("gwidth",640),delay=num("delay",0.5);
  const h=Math.round(w*items[0].h/items[0].w);
  const frames=items.map(it=>{
    const c=canvas(w,h),x=c.getContext("2d");
    x.fillStyle="#fff";x.fillRect(0,0,w,h);
    const s=Math.max(w/it.w,h/it.h);
    x.drawImage(it.bmp,(w-it.w*s)/2,(h-it.h*s)/2,it.w*s,it.h*s);
    return c.toDataURL("image/png");
  });
  const blob=await new Promise((res,rej)=>{
    gifshot.createGIF({images:frames,gifWidth:w,gifHeight:h,interval:delay,
      numFrames:frames.length,frameDuration:1},function(obj){
      if(obj.error)rej(new Error(obj.errorMsg||"GIF failed"));
      else fetch(obj.image).then(r=>r.blob()).then(res,rej);
    });
  });
  return[{blob,name:"pixdoko-animation.gif",w,h,
    before:items.reduce((a,i)=>a+i.file.size,0)}];
}
async function processSvg(){
  const w=num("swidth",1024),fmt=val("sformat")||"image/png",outs=[];
  for(const it of items){
    const h=Math.max(1,Math.round(w*it.h/it.w));
    const c=canvas(w,h),x=c.getContext("2d");
    if(fmt==="image/jpeg"){x.fillStyle="#fff";x.fillRect(0,0,w,h);}
    x.drawImage(it.bmp,0,0,w,h);
    outs.push({blob:await toBlob(c,fmt,0.95),
      name:baseName(it.name)+(fmt==="image/png"?".png":".jpg"),
      w,h,before:it.file.size});
  }
  return outs;
}
async function processRemoveBg(){
  if(val("bgmode")==="solid"){
    const outs=[];
    for(const it of items)outs.push(await processOne(it));
    return outs;
  }
  status.textContent="Loading AI model (first time ~40 MB, then cached)…";
  let mod;
  try{
    mod=await import("https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm");
  }catch(e){throw new Error("AI model could not load — check connection, or use Solid colour mode.");}
  const outs=[];
  for(const it of items){
    status.textContent="AI removing background: "+it.name+" …";
    const src=await new Promise(r=>{
      const c=canvas(it.w,it.h);c.getContext("2d").drawImage(it.bmp,0,0);
      c.toBlob(r,"image/png");});
    const blob=await mod.removeBackground(src,{
      progress:(key,current,total)=>{
        if(total)status.textContent="AI working… "+Math.round(current/total*100)+"%";
      },
      output:{format:"image/png",type:"foreground"}
    });
    outs.push({blob,name:baseName(it.name)+"-no-bg.png",w:it.w,h:it.h,before:it.file.size});
  }
  return outs;
}
/* ---------- run + results ---------- */
$("#run").addEventListener("click",async()=>{
  if(!items.length&&!pdfFiles.length&&tool!=="qr")return;
  const btn=$("#run");btn.disabled=true;btn.textContent="Processing…";
  try{
    outputs=tool==="remove-bg"?await processRemoveBg()
      :tool==="gif"?await processGif()
      :tool==="svg"?await processSvg()
      :PDF_TOOLS.includes(tool)?await processPdfTool()
      :tool==="qr"?await processQR()
      :tool==="pdf"?await processPDF()
      :tool==="favicon"?await processFavicon()
      :tool==="collage"?await processCollage()
      :await Promise.all(items.map(processOne));
    showResults();
  }catch(e){console.error(e);alert(e.message||"Something went wrong. Try a smaller file.");}
  btn.disabled=false;btn.textContent=btn.dataset.label||"Process image";
});
function showResults(){
  results.style.display="block";resultList.innerHTML="";
  outputs.forEach(o=>{
    const url=URL.createObjectURL(o.blob);
    const div=document.createElement("div");div.className="result";
    const saved=o.before?Math.round((1-o.blob.size/o.before)*100):0;
    div.innerHTML=(o.blob.type.startsWith("image/")?'<img src="'+url+'">':'<div class="fileic">📄</div>')+'<div class="meta"><b></b><br><small>'+
      (o.h?o.w+"×"+o.h+" · ":o.w+" page(s) · ")+fmtSize(o.blob.size)+
      (saved>0?" · "+saved+"% smaller":"")+'</small></div>';
    div.querySelector("b").textContent=o.name;
    const a=document.createElement("a");a.className="btn";a.textContent="Download";
    a.href=url;a.download=o.name;div.appendChild(a);
    resultList.appendChild(div);});
  $("#zipBtn").style.display=outputs.length>1?"inline-block":"none";
  results.scrollIntoView({behavior:"smooth",block:"nearest"});
}
$("#again").addEventListener("click",()=>{
  items=[];pdfFiles=[];outputs=[];input.value="";results.style.display="none";
  thumbs.innerHTML="";status.textContent="";previewImg.removeAttribute("src");
  if(tool==="qr"){ws.style.display="grid";drop.style.display="none";}
  else{ws.style.display="none";drop.style.display="block";}});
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
