/** Parse a user-pasted list, without scraping, retaining links, or saving raw text. */
export type PastedTravelCity = {rank:number; country:string; region:string; interest?:number};
const labels: Record<string,string> = {
  국내:"대한민국",한국:"대한민국",대한민국:"대한민국",일본:"일본",베트남:"베트남",태국:"태국",필리핀:"필리핀",말레이시아:"말레이시아",싱가포르:"싱가포르",중국:"중국",대만:"대만",홍콩:"홍콩",마카오:"마카오",인도네시아:"인도네시아",프랑스:"프랑스",미국:"미국",영국:"영국",호주:"호주",뉴질랜드:"뉴질랜드",스페인:"스페인",이탈리아:"이탈리아",독일:"독일",네덜란드:"네덜란드",스위스:"스위스",괌:"괌",사이판:"사이판",아랍에미리트:"아랍에미리트",튀르키예:"튀르키예",캐나다:"캐나다",몽골:"몽골",캄보디아:"캄보디아",라오스:"라오스",인도:"인도",포르투갈:"포르투갈",체코:"체코",오스트리아:"오스트리아",그리스:"그리스",몰디브:"몰디브",이집트:"이집트",크로아티아:"크로아티아",헝가리:"헝가리",벨기에:"벨기에",노르웨이:"노르웨이",핀란드:"핀란드",스웨덴:"스웨덴",덴마크:"덴마크",아이슬란드:"아이슬란드",멕시코:"멕시코",모로코:"모로코",카타르:"카타르"
};
const grouped:Record<string,string>={홍콩:"홍콩",마카오:"마카오",괌:"괌",사이판:"사이판"};
const normalized=(s:string)=>s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g,"");
const aliases:Record<string,string>={냐짱:"나트랑",나짱:"나트랑",푸꿕:"푸꾸옥",동경:"도쿄",상해:"상하이",하노이:"하노이",코타키나바루:"코타키나발루",타이페이:"타이베이",타이완:"대만",한국:"대한민국",국내:"대한민국"};
const key=(s:string)=>normalized(aliases[normalized(s)]??s);
export function isRegisteredTravelCity(city:Pick<PastedTravelCity,"country"|"region">,registered:readonly {country:string;region:string}[]){
  const market=(item:{country:string;region:string})=>["홍콩·마카오","괌·사이판"].includes(item.country)?grouped[item.region]??item.country:item.country;
  return registered.some(item=>key(market(item))===key(market(city))&&key(item.region)===key(city.region));
}
const countryPattern=Object.keys(labels).sort((a,b)=>b.length-a.length).join("|");
export function parsePastedTravelCities(raw:string):{cities:PastedTravelCity[];skipped:number} {
  if(raw.length>100_000)throw Error("한 번에 10만 자 이하로 붙여넣어 주세요.");
  const input=raw.normalize("NFKC").replace(/\r/g,"").replace(/\u00a0/g," ")
    // Clipboard from a rendered page may put the rank, arrow and metric on separate lines.
    .replace(/(검색[ \t]*관심도)[ \t]*\n[ \t]*([\d,]+(?:\.\d+)?)/g,"$1 $2")
    .replace(/(^|\n)[ \t]*(\d{1,2})[ \t]*\n[ \t]*([–—↑↓-])[ \t]*\n?[ \t]*/g,"$1$2$3")
    .replace(/(^|\n)[ \t]*(\d{1,2})[ \t]*\n(?=[ \t]*[가-힣A-Za-z])/g,"$1$2. ");
  // Markdown copied list or plain browser text. A rank must start a new line.
  const blocks=input.split(/\n(?=\s*(?:[-*]\s*)?\d{1,2}(?:[.)]\s*|\s+|[–—↑↓-]))/);
  const cities:PastedTravelCity[]=[];let skipped=0;
  const seen=new Set<string>();
  for(const block of blocks){
    const head=block.match(/^\s*(?:[-*]\s*)?(\d{1,2})(?:[.)]\s*|\s+|[–—↑↓-])\s*(?:\d{1,2}\s*[–—↑↓-]\s*)?/);
    if(!head)continue;
    const rank=Number(head[1]);if(rank<1||rank>20)continue;
    let rest=block.slice(head[0].length).trim();
    const link=rest.match(/^\[([^\]\n]+)\]\(https?:\/\/tripdamoa\.co\.kr\/city\/[^)]+\)/i);
    let region="",country="";
    if(link){region=link[1].trim();rest=rest.slice(link[0].length).trim();}
    else {
      // Plain copied text may put city and country on separate lines or adjacent.
      const plain=rest.match(new RegExp("^(.{1,45}?)(?:\\s*)(홍콩·마카오|괌·사이판|"+countryPattern+")(?=\\s|뜨는 중|검색 관심도|$|투어)","s"));
      if(!plain){skipped++;continue;}
      region=plain[1].trim();rest=rest.slice(plain[1].length).trim();
    }
    const label=rest.match(new RegExp("^(홍콩·마카오|괌·사이판|"+countryPattern+")"));
    if(!label||!region||region.length>45||/[<>\[\]\/]/.test(region)){skipped++;continue;}
    country=label[1].includes("·")?grouped[region]:labels[label[1]];
    if(!country){skipped++;continue;}
    const interestMatch=rest.match(/검색\s*관심도\s*([\d,]+(?:\.\d+)?)/);
    const interest=interestMatch?Number(interestMatch[1].replace(/,/g,"")):undefined;
    const city={rank,country,region,interest:Number.isFinite(interest)?interest:undefined};
    const id=key(country)+"/"+key(region);
    if(seen.has(id))continue;
    seen.add(id);cities.push(city);
  }
  return {cities:cities.sort((a,b)=>a.rank-b.rank),skipped};
}
