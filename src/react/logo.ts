import {colorsFromPixels} from '../engines/logo-colors.js';

export async function extractLogo(file:File):Promise<string[]> {
 const image=await createImageBitmap(file);
 try {
  const scale=Math.min(1,112/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*scale));
  canvas.height=Math.max(1,Math.round(image.height*scale));
  const context=canvas.getContext('2d',{willReadFrequently:true});
  if(!context)throw new Error('Canvas unavailable');
  context.drawImage(image,0,0,canvas.width,canvas.height);
  const {data}=context.getImageData(0,0,canvas.width,canvas.height);
  return colorsFromPixels(data,canvas.width,canvas.height);
 } finally {
  image.close();
 }
}
