const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.resolve(__dirname,'../src/index.tsx'),'utf8');
test('TinyASR is selectable as one experimental English-only variant',()=>{
 assert.match(source,/data: "tinyasr".*label: "TinyASR · Experimental".*variants: \[\{ data: "tinyasr-en", label: "English only" \}\]/);
 assert.match(source,/modelId === "tinyasr-en" \? "tinyasr"/);
 assert.match(source,/setModelSizeRpc\(next\)/);
});
test('TinyASR displays English without replacing the saved transcription preference',()=>{
 assert.match(source,/tinyasrSelected \? "en" :/);
 assert.match(source,/disabled=\{parakeetSelected \|\| tinyasrSelected\}/);
 assert.match(source,/if \(parakeetSelected \|\| tinyasrSelected\) return;/g);
 assert.match(source,/tinyasrSelected && <div[^>]*>\{t\("TinyASR supports English only\. Your saved language is unchanged\."\)\}/);
});
test('TinyASR description and labels are available in every locale',()=>{
 const keys=['TinyASR · Experimental','English only','TinyASR runs locally on the CPU. Experimental; English only.','TinyASR supports English only. Your saved language is unchanged.'];
 for(const locale of ['en','de','es','fr','ja','ko','pl','pt','ru','zh']){
  const catalog=require('../src/locales/'+locale+'.json');
  for(const key of keys){assert.ok(catalog[key]?.trim(),`${locale}: ${key}`);if(locale!=='en' && key!==keys[0])assert.notEqual(catalog[key],key,`${locale}: ${key}`);}
 }
 assert.match(source,/t\("TinyASR runs locally on the CPU\. Experimental; English only\."\)/);
});
