/** Mild adaptive tone correction, not generative editing. Original photo is never overwritten. */
export function adaptivePhotoParameters(pixels:Uint8ClampedArray) {
  const hist=new Uint32Array(256); let r=0,g=0,b=0,n=0;
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<250)continue;
    const rr=pixels[i],gg=pixels[i+1],bb=pixels[i+2];
    const y=Math.round(.2126*rr+.7152*gg+.0722*bb);
    hist[y]++;
    if(y>35&&y<220&&Math.max(rr,gg,bb)-Math.min(rr,gg,bb)<65){r+=rr;g+=gg;b+=bb;n++;}
  }
  const count=hist.reduce((sum,value)=>sum+value,0);
  const percentile=(p:number)=>{
    let sum=0;for(let i=0;i<256;i++){sum+=hist[i];if(sum>=count*p)return i;}return 255;
  };
  const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
  const mid=count?percentile(.5):128;
  const high=count?percentile(.95):240;
  const exposure=clamp(Math.min(1.14,128/Math.max(1,mid),250/Math.max(1,high)),.94,1.14);
  const mean=n?(r+g+b)/3:1;
  const gain=(channel:number)=>n>20?clamp(mean/Math.max(1,channel),.94,1.06):1;
  return {exposure,red:gain(r),green:gain(g),blue:gain(b)};
}
export async function correctTravelPhoto(src:string,maxDimension=1600):Promise<string> {
  if(!src.startsWith("data:image/")&&!src.startsWith("blob:"))throw Error("로컬에 첨부한 사진만 보정합니다.");
  const image=new Image();
  image.src=src;
  await image.decode();
  const ratio=Math.min(1,maxDimension/Math.max(image.naturalWidth,image.naturalHeight));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));
  canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw Error("사진 보정을 사용할 수 없는 브라우저예요.");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
  const p=adaptivePhotoParameters(frame.data);
  for(let i=0;i<frame.data.length;i+=4){
    frame.data[i]*=p.exposure*p.red;frame.data[i+1]*=p.exposure*p.green;frame.data[i+2]*=p.exposure*p.blue;
  }
  ctx.putImageData(frame,0,0);
  return canvas.toDataURL("image/jpeg",.85);
}
