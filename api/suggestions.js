'use strict';
// The client never chooses a repository, path or branch.
const branch = 'player-feedback';
const file = 'https://api.github.com/repos/Star-Eater12/StarEater/contents/suggestions.txt';
const categories = ['Gameplay', 'Graphics', 'Balance', 'Accessibility', 'Other'];
const recent = new Map();
let client;

async function verify(credential, audience) {
  const {OAuth2Client} = require('google-auth-library');
  client ||= new OAuth2Client();
  const ticket = await client.verifyIdToken({ idToken: credential, audience });
  return ticket.getPayload();
}

const issue=(stage,status)=>Object.assign(new Error(stage),{stage,status});
function report(err){
  const status=Number(err.status)||0;
  console.warn('Feedback archive',err.stage||'connection',status);
  if(status===401||status===403||status===404||status===422||err.stage==='maintenance')
    return 'The feedback archive needs attention from the game owner. Your draft is still here.';
  return 'The archive could not confirm the post. Your draft is still here. Retry in a moment.';
}
function auth(token) {
  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'StarEater-Feedback',
    'Content-Type': 'application/json'
  };
  return headers;
}
async function readArchive(headers) {
  const current=await fetch(file+'?ref='+branch,{
    headers,cache:'no-store',signal:AbortSignal.timeout(5500)
  });
  if(!current.ok)throw issue('read',current.status);
  const data=await current.json();
  if(data.encoding!=='base64'||typeof data.content!=='string'||!data.sha||data.size>940000)
    throw issue('maintenance',0);
  return data;
}
// Cache only availability, never a file revision used for posting.
let health,expires=0;
async function readiness(token){
  if(!health||Date.now()>expires){
    expires=Date.now()+60000;
    const headers=auth(token);
    health=(async()=>{
      await readArchive(headers);
      const repo=await fetch(file.split('/contents/')[0],{headers,signal:AbortSignal.timeout(4000)});
      if(!repo.ok)throw issue('repository',repo.status);
      const info=await repo.json();
      if(info.archived||info.permissions?.push===false)throw issue('permission',403);
      console.info('Feedback archive readable');
      return true;
    })().catch(err=>{report(err);return false});
  }
  return health;
}
async function append(line, token){
  const headers=auth(token);
  for (let attempt = 0; attempt < 3; attempt++) {
    const data=await readArchive(headers);
    const text = Buffer.from(data.content, 'base64').toString('utf8');
    // Re-read after competing commits. An identical suggestion on the same UTC day is a no-op.
    if (text.split('\n').includes(line)) return;
    const updated = await fetch(file, {
      method: 'PUT', headers, signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        message: 'Record player suggestion [skip ci]', branch, sha: data.sha,
        content: Buffer.from(text.trimEnd()+'\n'+line+'\n').toString('base64'),
        committer: {name: 'Star Eater Feedback', email: 'feedback@users.noreply.github.com'},
        author: {name: 'Star Eater Feedback', email: 'feedback@users.noreply.github.com'}
      })
    });
    if (updated.ok) return;
    if (updated.status !== 409) throw issue('write',updated.status);
  }
  throw Error('Archive busy');
}

function handler(check) {
  return async function suggestions(req,res) {
    res.setHeader('Cache-Control','private, no-store');
    const send=(status,error)=>res.status(status).json(error?{error}:{ok:true});
    const audience=process.env.GOOGLE_CLIENT_ID?.trim();
    const token=process.env.FEEDBACK_GITHUB_TOKEN?.trim().replace(/^Bearer\s+/i,'');
    if(req.method==='GET'&&audience&&token&&!(await readiness(token)))
      return res.status(200).json({clientId:null,archiveOffline:true});
    if (req.method==='GET') return res.status(200).json({clientId: audience && token ? audience : null});
    if (req.method!=='POST') return send(405,'Use POST.');
    if (!audience || !token) return send(503,'Sign-in is not configured.');
    if (!req.headers.host || req.headers.origin !== 'https://'+req.headers.host ||
        !/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) return send(403,'Open the official game to submit.');
    const {credential, category, text, publish}=req.body||{};
    if (publish!==true || !categories.includes(category) || typeof text!=='string' ||
        text.trim().length<10 || text.length>600 ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(text))
      return send(400,'Use 10–600 characters and confirm public posting.');
    if (typeof credential!=='string'|| !credential || credential.length>8192) return send(401,'Sign in with Google.');
    let identity;
    try { identity=await check(credential,audience); }
    catch { return send(401,'Sign in again to continue.'); }
    if (!identity?.sub || identity.email_verified!==true) return send(401,'Use a verified Google account.');
    const now=Date.now();
    for(const [id,until] of recent) if(until<=now)recent.delete(id);
    if(recent.has(identity.sub))return send(429,'Please wait a minute before posting again.');
    recent.set(identity.sub,now+60000);
    const line=new Date(now).toISOString().slice(0,10)+' ['+category+'] '+text.trim().replace(/\s+/gu,' ');
    try {await append(line,token);return send(200)}
    catch(err){recent.delete(identity.sub);expires=0;return send(503,report(err))}
  };
}
module.exports=handler(verify);
