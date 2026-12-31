const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../api/suggestions.js'),'utf8');
const env={};
let saved='Star Eater suggestions\n',rev=1,requests=0,conflict=true;
const context=vm.createContext({process:{env},Buffer,AbortSignal,module:{},fetch:async(url,params)=>{
 requests++;
 assert.match(url,/\/Star-Eater12\/StarEater\/contents\/suggestions.txt/);
 if(!params.method)return {ok:true,json:async()=>({sha:String(rev),encoding:'base64',content:Buffer.from(saved).toString('base64')})};
 const put=JSON.parse(params.body);assert.equal(put.branch,'player-feedback');assert.equal(put.sha,String(rev));
 if(conflict){conflict=false;saved+='Existing post\n';rev++;return {status:409,ok:false}}
 saved=Buffer.from(put.content,'base64').toString();rev++;return {ok:true}
}});
const handler=vm.runInContext(source+'\nhandler',context)(async (id,aud)=>{
 assert.equal(aud,'client');if(id==='invalid')throw Error();
 return {sub:id,email_verified:true,email:'example@example.org'}
});
const headers={host:'test.example',origin:'https://test.example','content-type':'application/json'};
const body={category:'Gameplay',text:'Try a comet\nwith ice rings',credential:'player-1',publish:true};
async function send(mod={},method='POST',h=headers){
 let status;
 const data=await handler({headers:h,method,body:{...body,...mod}},{setHeader(){},status(s){status=s;return this},json:d=>d});
 return {status,data}
}
(async()=>{
 assert.equal((await send({},'GET')).data.clientId,null);
 assert.equal((await send()).status,503);
 env.GOOGLE_CLIENT_ID='client';env.FEEDBACK_GITHUB_TOKEN='test-only';
 assert.deepEqual(Object.keys((await send({},'GET')).data),['clientId']);
 assert.equal((await send({publish:false})).status,400);
 assert.equal((await send({credential:'invalid'})).status,401);
 assert.equal(requests,0);
 assert.equal((await send()).status,200);
 assert.equal(requests,4);
 assert.match(saved,/Existing post\n\d{4}-\d\d-\d\d \[Gameplay\] Try a comet with ice rings\n$/);
 assert.doesNotMatch(saved,/example.org|player-1/);
 assert.equal((await send()).status,429);
 assert.equal((await send({credential:'player-2'})).status,200);
 assert.equal(rev,3);
 console.log('Feedback checks passed.')
})().catch(err=>{console.error(err);process.exitCode=1})
