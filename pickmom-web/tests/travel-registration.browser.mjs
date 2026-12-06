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
  const region=new URL(route.request().url()).searchParams.get("region");
  await route.fulfill({json:{signals:[{keyword:region+" 테스트 여행 검색어",provider:"naver",pc:100,mobile:200},{keyword:region+" 테스트 여행 제안",provider:"google"}]}});
});
await context.route("**/api/openai/travel-research",async route=>{
  researchCalls++;
  await route.fulfill({status:503,json:{error:"mock missing OpenAI key"}});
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
  await page.getByText(/AI 추천 생성 실패.*OpenAI API 키/).waitFor();
  await page.getByText(/연관 키워드 보기 \(\d+개\)/).click();
  const explorer=page.getByRole("region",{name:"연관 키워드 탐색"});
  await explorer.getByText("삿포로 테스트 여행 검색어",{exact:true}).waitFor();
  await explorer.getByRole("textbox",{name:"연관 키워드 검색"}).fill("테스트 여행 검색어");
  await explorer.getByRole("button",{name:"+ 글감 추가",exact:true}).click();
  await explorer.getByRole("button",{name:"등록됨",exact:true}).waitFor();
  await page.getByRole("button",{name:"글감 상태",exact:true}).click();
  const board=page.getByRole("region",{name:"글감 진행 상태"});
  await board.getByRole("textbox",{name:"글감 제목 또는 키워드 검색"}).fill("테스트 여행 검색어");
  await board.getByRole("button",{name:"작성 대기에 추가",exact:true}).click();
  await board.getByRole("button",{name:"대기에서 빼기",exact:true}).waitFor();
  await page.getByRole("button",{name:"사진 보관함",exact:true}).click();
  await page.getByText("test-snow.png",{exact:true}).waitFor();
  await page.getByRole("button",{name:"모든 여행지",exact:true}).click();
  await page.reload();
  await paste();
  assert.match(await page.getByText(/신규 \d+곳 · 이미 등록 \d+곳/).innerText(),/신규 17곳 · 이미 등록 3곳/);
  await page.getByRole("button",{name:"이미 등록된 여행지 3곳 보기"}).click();
  await page.getByText(/후쿠오카.*삿포로.*나트랑/).waitFor();
  await page.getByRole("button",{name:"전체 글감 상태 보기",exact:true}).click();
  const global=page.getByRole("region",{name:"글감 진행 상태"});
  await global.getByRole("textbox",{name:"글감 제목 또는 키워드 검색"}).fill("삿포로 테스트 여행 검색어");
  await global.getByRole("button",{name:"대기에서 빼기",exact:true}).waitFor();
  assert.ok(searchCalls>=2&&researchCalls>=2,"both routes must attempt research after confirmation");
  assert.deepEqual(errors,[]);
  console.log("PASS mobile browser registration, paste/dedup, cancel, automatic/personal flow, IndexedDB photo, reload; external APIs mocked");
}finally{
  await browser.close();
}
