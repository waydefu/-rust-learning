// Independent native regression tests; no Node renderer or historical oracle.
import { execFileSync, spawnSync } from 'node:child_process';
import { readdir, readFile, writeFile, mkdir, rename, cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { projectRoot } from '../../tests/support/course.mjs';

const cargo=process.env.CARGO || 'cargo';
const cli=['run','--quiet','--locked','--manifest-path','tools/site-render/Cargo.toml','--'];
const dist=join(projectRoot,'dist');
const opts={cwd:projectRoot,encoding:'utf8',maxBuffer:64*1024*1024};
const run=cmd=>execFileSync(cargo,[...cli,cmd],opts);
async function manifest(folder='', output=dist) {
  const entries=(await readdir(join(output,folder),{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  const out=[];
  for (const item of entries) {
    const path=folder?folder+'/'+item.name:item.name;
    if(item.isDirectory()) out.push(...await manifest(path,output));
    else if(item.isFile()) out.push([path,createHash('sha256').update(await readFile(join(output,path))).digest('hex')]);
    else throw new Error('Unexpected non-regular artifact '+path);
  }
  return out;
}
console.log(run('build').trim());
console.log(run('check').trim());
const base=process.env.BASE_PATH || '/';
const actual=(await manifest()).sort(([a],[b])=>a<b?-1:a>b?1:0);
const baseline=JSON.stringify(actual);
async function assertUnchanged(context, output=dist) {
  const snapshot=JSON.stringify((await manifest('',output)).sort(([a],[b])=>a<b?-1:a>b?1:0));
  if(snapshot!==baseline)throw new Error(context+' changed prior output');
}
const historical=gunzipSync(await readFile(join(projectRoot,'tests/fixtures/site-baseline.json.gz')));
const reference=JSON.parse(historical)[base];
if (!reference || reference.base!==base) throw new Error('No approved output baseline for '+base);
const expected=new Map(reference.hashes.map(({path,sha256})=>[path,sha256]));
if(reference.files!==reference.hashes.length||expected.size!==reference.files||reference.hashes.some(({path,sha256})=>!path||! /^[a-f0-9]{64}$/.test(sha256))){
  throw new Error('Invalid approved baseline manifest');
}
const current=new Map(actual);
const candidateDir=join(projectRoot,'.regression-evidence');
await mkdir(candidateDir,{recursive:true});
await writeFile(join(candidateDir,base==='/'?'root.json':'pages.json'),
  JSON.stringify({base,files:actual.length,hashes:actual.map(([path,sha256])=>({path,sha256}))},null,2)+'\n');
const differences=[...new Set([...expected.keys(),...current.keys()])].filter(p=>expected.get(p)!==current.get(p));
if(differences.length)throw new Error('Output differs from approved baseline:\n'+differences.map(p=>p+' expected='+expected.get(p)+' actual='+current.get(p)).join('\n'));
console.log('Approved output baseline: '+actual.length+'/'+reference.files+' files match exactly');
run('build');
if (JSON.stringify((await manifest()).sort(([a],[b])=>a<b?-1:a>b?1:0))!==baseline) throw new Error('Rust build is nondeterministic');
// All destructive negative fixtures run outside the working tree. Even if
// this process is killed before cleanup, source files and dist stay untouched.
const fixture=await mkdtemp(join(tmpdir(),'rust-learning-regression-'));
try {
  for(const name of ['content','src','dist','rust-toolchain.toml']){
    await cp(join(projectRoot,name),join(fixture,name),{recursive:true,dereference:true});
  }
  const fixtureDist=join(fixture,'dist');
  const fixtureOpts={...opts,cwd:fixture};
  const buildMessages=execFileSync(cargo,['build','--locked','--manifest-path',join(projectRoot,'tools/site-render/Cargo.toml'),'--message-format=json'],opts);
  const executable=buildMessages.split('\n').filter(Boolean).map(line=>JSON.parse(line))
    .find(message=>message.reason==='compiler-artifact' && message.target.name==='site-render' && message.executable)?.executable;
  if(!executable)throw new Error('Cargo did not report the site-render executable');
  const fixtureRun=(cmd,options=fixtureOpts)=>execFileSync(executable,[cmd],options);
  function reject(cmd,expected,options=fixtureOpts){
    const result=spawnSync(executable,[cmd],{...options,timeout:60000});
    if(result.error)throw result.error;
    if(result.signal!==null||result.status===null||result.status===0||!(result.stdout+result.stderr).includes(expected)){
      throw new Error('Expected rejection '+expected+'\n'+result.stdout+'\n'+result.stderr);
    }
  }
  const assertFixtureUnchanged=context=>assertUnchanged(context,fixtureDist);
  // Verify the isolated environment can build and check successfully before
  // accepting any expected failure; otherwise setup failures could pass tests.
  fixtureRun('build');
  fixtureRun('check');
  await assertFixtureUnchanged('Isolated fixture setup');
  for(const invalid of ['//external/','/../','/invalid path/']){
    reject('build','BASE_PATH 必須是',{...fixtureOpts,env:{...process.env,BASE_PATH:invalid}});
    await assertFixtureUnchanged('Invalid BASE_PATH '+invalid);
  }
  if(base==='/'){
    // Reject missing content and invalid JSON schemas without changing dist.
    const lesson=join(fixture,'content/ownership.md');
    const moved=lesson+'.regression-missing';
    await rename(lesson,moved);
    try{
      reject('build','content/ownership.md');
      await assertFixtureUnchanged('Missing content');
    }finally{await rename(moved,lesson);}
    const dataPath=join(fixture,'content/site-data.json');
    const originalData=await readFile(dataPath);
    for(const mutation of [
      data=>{data.quizzes['getting-started'].answer='0';},
      data=>{data.stages[0].typo=true;},
      data=>{data.ownershipSteps.pop();},
    ]){
      const data=JSON.parse(originalData);
      mutation(data);
      try{
        await writeFile(dataPath,JSON.stringify(data));
        reject('build','content/site-data.json');
        await assertFixtureUnchanged('Invalid source schema');
      }finally{await writeFile(dataPath,originalData);}
    }
    await assertFixtureUnchanged('Invalid source');
    // A source-level link that parses successfully must fail validation before
    // dev publishes staged output or starts its HTTP server.
    const originalLesson=await readFile(lesson);
    try{
      await writeFile(lesson,originalLesson.toString('utf8')+'\n[regression](#missing-regression-anchor)\n');
      reject('dev','錨點不存在');
      await assertFixtureUnchanged('Invalid dev link');
    }finally{await writeFile(lesson,originalLesson);}
    for(const [mutate,expected] of [
      [data=>{delete data.quizzes.ownership;},'缺少章節測驗'],
      [data=>{data.flows.unknown={title:'test',nodes:[],caption:'test'};},'未知教材資料'],
      [data=>{[data.stages[1],data.stages[2]]=[data.stages[2],data.stages[1]];},'教材階段順序'],
    ]){
      const data=JSON.parse(originalData);
      mutate(data);
      try{
        await writeFile(dataPath,JSON.stringify(data));
        reject('build',expected);
        await assertFixtureUnchanged(expected);
      }finally{await writeFile(dataPath,originalData);}
    }
    fixtureRun('check');
    const cases=[
      ['index.html',s=>s.replace('<main id="main">','<main id="main"><p id="main">duplicate</p>'),'有重複 id'],
      ['index.html',s=>s.replace('href="#main"','href="#missing-anchor"'),'錨點不存在'],
      ['index.html',s=>s.replace('/assets/site.css','/assets/missing.css'),'資源或頁面不存在'],
      ['index.html',s=>s.replace('/assets/modules/context.js','/assets/modules/missing.js'),'資源或頁面不存在'],
      ['chapters/ownership/index.html',s=>s.replace('role="note"','role="presentation"'),'教學方塊缺少文字標題或語意'],
      ['assets/site.css',s=>s+'\n/*'+'x'.repeat(161000)+'*/','首頁與共用資源超過 160 kB'],
      ['assets/search-index.json',s=>{const v=JSON.parse(s);v[0].title+='（錯誤）';return JSON.stringify(v);},'Rust 搜尋索引與原有資料契約不一致'],
      ['build-render-report.json',s=>{const v=JSON.parse(s);v.layout='legacy';return JSON.stringify(v);},'Rust 渲染報告不完整'],
    ];
    for(const [name,mutate,expected] of cases){
      const path=join(fixtureDist,name);
      const original=await readFile(path);
      const changed=mutate(original.toString('utf8'));
      if(changed===original.toString('utf8'))throw new Error('Mutation did not change '+name);
      try{
        await writeFile(path,changed);
        reject('check',expected);
      }finally{await writeFile(path,original);}
    }
    console.log('Native checker rejected '+cases.length+'/'+cases.length+' negative fixtures');
  }
  await assertFixtureUnchanged('Isolated regression fixtures');
} finally {
  await rm(fixture,{recursive:true,force:true});
}
await assertUnchanged('Regression fixtures');
console.log('Deterministic build, rejected invalid bases, unchanged full output tree');
