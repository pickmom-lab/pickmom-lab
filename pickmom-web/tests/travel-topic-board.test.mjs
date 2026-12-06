import {test} from "node:test";
import assert from "node:assert/strict";
import {boardCounts,boardState,primaryRecommendations,filterBoardTopics,monthlySearch,uniqueSearchSignals,hasTopicKeyword} from "../src/app/travel-series/travel-topic-board.ts";
const a={id:"a",country:"미국",region:"하와이"},b={id:"b",country:"일본",region:"오사카"};
const reviewed={version:1,reason:"test",decisionKey:"x",blogSampleIds:[],demand:"observed",seriesReviewed:true,articleKey:"hotel guide"};
const naver={provider:"naver",keyword:"하와이 호텔",pc:100,mobile:"200"};
const topics=[{id:"1",owner:a,title:"하와이 호텔 추천",keyword:"하와이 호텔",status:"아이디어",kind:"정보형",review:reviewed,search:naver},{id:"2",owner:a,title:"하와이 공항",status:"작성 예정",kind:"정보형"},{id:"3",owner:b,title:"오사카 교통",status:"발행 완료",kind:"정보형"},{id:"4",owner:b,title:"오사카 숙소",status:"아이디어",kind:"정보형"}];
test("counts are disjoint and derive from actual topic records, even if project records overlap",()=>{
 assert.deepEqual(boardCounts([...topics,topics[0]]),{전체:4,"추천 글감":1,"조사 후보":1,"작성 대기":1,"발행 표시":1});
 assert.equal(boardState({...topics[0],status:"작성 예정"}),"작성 대기");
 assert.equal(boardState({...topics[0],review:{...reviewed,demand:"research"}}),"조사 후보");
 assert.equal(boardState({...topics[0],status:"발행 완료"}),"발행 표시");
});
test("filters match region, title and normalized keyword; no fake measured demand",()=>{
 assert.deepEqual(filterBoardTopics(topics,"전체","하와이호텔","검색량 순").map(t=>t.id),["1"]);
 assert.deepEqual(filterBoardTopics(topics,"전체","","추천 우선","b").map(t=>t.id),["4","3"]);
 assert.deepEqual(filterBoardTopics(topics,"작성 대기","","추천 우선").map(t=>t.id),["2"]);
 assert.equal(monthlySearch(naver),300);
 assert.equal(monthlySearch({...naver,pc:"<10"}),undefined);
 assert.equal(monthlySearch({...naver,provider:"google"}),undefined);
});
test("keyword list deduplicates and preserves measured signal; existing topic blocks exact duplicate",()=>{
 const google={provider:"google",keyword:"하와이호텔"};
 assert.deepEqual(uniqueSearchSignals([google,naver]),[naver]);
 assert.equal(hasTopicKeyword(topics,"하와이호텔"),true);
 assert.equal(hasTopicKeyword(topics,"오사카 교통"),true);
 assert.equal(hasTopicKeyword(topics,"오사카 공항"),false);
});

test("primary recommendations are capped, editorial order beats search count, and no weak filler",()=>{
 const good=Array.from({length:12},(_,i)=>({...topics[0],id:"good"+i,review:{...reviewed,editorialRank:i+1,articleKey:"article"+i},search:{...naver,pc:i*1000}}));
 assert.deepEqual(primaryRecommendations([...good.reverse(),topics[1],topics[2],topics[3]]).map(t=>t.id),Array.from({length:8},(_,i)=>"good"+i));
 assert.deepEqual(primaryRecommendations(topics.slice(1)),[]);
 assert.equal(primaryRecommendations([good[0]]).length,1);
});

test("old reviews and duplicate article keys cannot enter the current shortlist",()=>{
 const old={...topics[0],review:{...reviewed,seriesReviewed:false}};
 assert.equal(boardState(old),"조사 후보");
 const duplicate={...topics[0],id:"duplicate",review:{...reviewed,editorialRank:2}};
 assert.equal(primaryRecommendations([topics[0],duplicate]).length,1);
 assert.equal(primaryRecommendations([topics[0],{...duplicate,status:"작성 예정"}]).length,0);
});
