import assert from "node:assert/strict";
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||"playwright");

const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2,hasTouch:true});
const page=await context.newPage();
let searchCalls=0,researchCalls=0;
const errors=[];
page.on("pageerror",err=>errors.push(err.message));
await context.route("**/api/travel-keywords?**",async route=>{
  searchCalls++;
  await route.fulfill({json:{signals:[]}});
});
await context.route("**/api/openai/travel-research",async route=>{
  researchCalls++;
  await route.fulfill({json:{sources:[],topics:[]}});
});
await context.route("**/api/**",async route=>{
  const url=route.request().url();
  if(url.includes("/api/travel-keywords?")||url.endsWith("/api/openai/travel-research"))return route.fallback();
  await route.fulfill({status:503,json:{error:"Browser regression: external API disabled"}});
});
const data=[
["후쿠오카","일본",121],["부산","국내",120],["오사카","일본",100],["강릉","국내",85],["도쿄","일본",69],["제주","국내",42],["홍콩","홍콩·마카오뜨는 중",62],["삿포로","일본",51],["치앙마이","태국",19],["나트랑","베트남",44],["다낭","베트남",43],["상하이","중국",40],["나고야","일본",40],["가오슝","대만",11],["싱가포르","싱가포르",39],["오키나와","일본뜨는 중",35],["사이판","괌·사이판뜨는 중",10],["파리","프랑스",4],["발리","인도네시아",34],["푸꾸옥","베트남",undefined]];
const raw=data.map(([city,country,value],i)=>`${i+1}. ${i+1}–[${city}](https://tripdamoa.co.kr/city/${encodeURIComponent(city)})${country}${value===undefined?"":"검색 관심도 "+value}`).join("\n");
const box=page.getByRole("textbox",{name:"인기 여행지 목록 붙여넣기"});
async function paste(){
  await box.waitFor();
  await box.evaluate((element,value)=>{
    const clipboard=new DataTransfer();
    clipboard.setData("text/plain",value);
    element.dispatchEvent(new ClipboardEvent("paste",{clipboardData:clipboard,bubbles:true,cancelable:true}));
  },raw);
  await page.getByText(/신규 \d+곳 · 이미 등록 \d+곳/).waitFor();
}
async function choose(city){
  const row=page.getByText(new RegExp("^\\d+\\. "+city+"$")).locator("../..");
  await row.getByRole("button",{name:"+ 여행지 추가",exact:true}).click();
  await page.getByRole("button",{name:"검색 기반 글감 만들기",exact:true}).waitFor();
}
async function stored(){
  return page.evaluate(async()=>{
    const workspace=JSON.parse(localStorage.getItem("pickmom-independent-travel-series-v1")||"{}");
    const db=await new Promise((resolve,reject)=>{
      const r=indexedDB.open("pickmom-trip-library",1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });
    try{
      const read=name=>new Promise((resolve,reject)=>{const r=db.transaction(name).objectStore(name).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
      return {series:(workspace.series||[]).map(s=>({id:s.id,destinationId:s.destinationId,trip:s.trip})),destinations:await read("destinations"),photos:(await read("photos")).map(p=>({id:p.id,destinationId:p.destinationId,name:p.file.name,source:p.source,size:p.file.size}))};
    }finally{db.close();}
  });
}
try{
  await page.goto(process.env.TEST_BASE_URL||"http://127.0.0.1:3000/travel-series");
  await page.getByRole("heading",{name:"여행 콘텐츠 현황"}).waitFor();
  await paste();
  assert.match(await page.getByText(/신규 \d+곳 · 이미 등록 \d+곳/).innerText(),/신규 19곳 · 이미 등록 1곳/);
  const before=await stored();
  const baselineCalls=searchCalls+researchCalls;
  await choose("후쿠오카");
  assert.equal(searchCalls+researchCalls,baselineCalls,"selection alone must not request research");
  assert.deepEqual(await stored(),before,"selection alone must not persist a project");
  await page.getByRole("button",{name:"취소",exact:true}).click();
  assert.deepEqual(await stored(),before,"cancel must preserve storage");
  await choose("후쿠오카");
  await page.getByRole("button",{name:"검색 기반 글감 만들기",exact:true}).click();
  await page.getByLabel("여행지 생성 완료").waitFor();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("pickmom-independent-travel-series-v1")||"{}").series?.some(s=>s.trip?.region==="후쿠오카"));
  const automatic=await stored();
  const auto=automatic.series.find(s=>s.trip?.region==="후쿠오카");
  assert.deepEqual(auto.trip.travelers,[]);
  assert.equal(auto.trip.details,"");
  assert.equal(auto.trip.trend.popularityRank,1);
  assert.equal(automatic.destinations.filter(d=>d.region==="후쿠오카").length,1);
  assert.equal(automatic.series.filter(s=>s.trip?.region==="후쿠오카").length,1);
  await choose("삿포로");
  await page.getByRole("button",{name:"경험·사진·추가 요청",exact:true}).click();
  await page.getByLabel("특별히 추가할 내용 또는 직접 경험 (선택)").fill("직접 경험: 눈길을 걸어봤어요. 추가 요청: 겨울 교통을 조사해 주세요.");
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=","base64");
  await page.getByLabel("직접 촬영한 여행 사진 (선택)").setInputFiles({name:"test-snow.png",mimeType:"image/png",buffer:png});
  await page.getByText("test-snow.png",{exact:true}).waitFor();
  page.once("dialog",dialog=>dialog.dismiss());
  await page.getByRole("button",{name:"취소",exact:true}).click();
  assert.match(await page.getByLabel("특별히 추가할 내용 또는 직접 경험 (선택)").inputValue(),/눈길/);
  await page.getByRole("button",{name:"여행지 추가하고 글감 만들기",exact:true}).click();
  await page.getByLabel("여행지 생성 완료").waitFor();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("pickmom-independent-travel-series-v1")||"{}").series?.some(s=>s.trip?.region==="삿포로"));
  const personal=await stored();
  const saved=personal.series.find(s=>s.trip?.region==="삿포로");
  assert.match(saved.trip.details,/직접 경험: 눈길/);
  assert.equal(personal.photos.filter(p=>p.destinationId===saved.destinationId&&p.name==="test-snow.png"&&p.source==="직접 촬영").length,1);
  assert.equal(personal.series.filter(s=>s.trip?.region==="후쿠오카").length,1);
  assert.ok(before.series.every(s=>personal.series.some(p=>p.id===s.id)),"prior plans must remain");
  await page.getByRole("button",{name:"글감 보기",exact:true}).click();
  await page.getByRole("button",{name:"사진 보관함",exact:true}).click();
  await page.getByText("test-snow.png",{exact:true}).waitFor();
  await page.getByRole("button",{name:"모든 여행지",exact:true}).click();
  await page.reload();
  await paste();
  assert.match(await page.getByText(/신규 \d+곳 · 이미 등록 \d+곳/).innerText(),/신규 17곳 · 이미 등록 3곳/);
  await page.getByRole("button",{name:"이미 등록된 여행지 3곳 보기"}).click();
  await page.getByText(/후쿠오카.*삿포로.*나트랑/).waitFor();
  assert.ok(searchCalls>=2&&researchCalls>=2,"both routes must attempt research after confirmation");
  assert.deepEqual(errors,[]);
  console.log("PASS mobile browser registration, paste/dedup, cancel, automatic/personal flow, IndexedDB photo, reload; external APIs mocked");
}finally{
  await browser.close();
}
