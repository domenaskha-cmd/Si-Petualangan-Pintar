type RGB=[number,number,number];
const parse=(s:string):RGB=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)) as RGB;
const hex=(arr:RGB)=>'#'+arr.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
/** Transfer chroma while preserving the artist's highlights and shadow values. */
export function tintColor(source:string,base:string,target:string){
  if(!/^#[\da-f]{6}$/i.test(target)||base.toLowerCase()===target.toLowerCase())return source;
  const s=parse(source),b=parse(base),t=parse(target);
  const light=(a:RGB)=>a[0]*.299+a[1]*.587+a[2]*.114;
  const sl=light(s),bl=Math.max(1,light(b)),tl=Math.max(1,light(t));
  const ratio=Math.max(.19,Math.min(3.6,sl/bl));
  const lifted=Math.max(0,sl-185)/70;
  return hex(t.map((v,i)=>v*ratio*(1-lifted*.4)+255*lifted*.4+(s[i]-sl-(b[i]-bl)*ratio)*.17+(tl<45?Math.max(0,sl-bl)*.14:0)) as RGB);
}
