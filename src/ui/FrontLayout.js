export function frontLayout(w,h){
 const compact=w<760;
 const cols=compact?2:4,rows=compact?2:1;
 const margin=Math.max(12,Math.min(48,w*.035)),gap=Math.max(8,Math.min(18,w*.016));
 const top=Math.max(56,h*.15),footer=Math.max(90,h*.18);
 const cardW=Math.min(260,(w-2*margin-(cols-1)*gap)/cols);
 const cardH=Math.min(310,(h-top-footer-(rows-1)*gap)/rows);
 return {compact,cols,rows,cardW,cardH,gap,top,footer,startX:(w-cols*cardW-(cols-1)*gap)/2};
}
