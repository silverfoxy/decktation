const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.resolve(__dirname,'../src/index.tsx'),'utf8');
test('TinyASR is selectable as one experimental multilingual variant',()=>{
 assert.match(source,/data: "tinyasr".*label: "TinyASR · Experimental".*variants: \[\{ data: "tinyasr-en", label: "Multilingual" \}\]/);
 assert.match(source,/modelId === "tinyasr-en" \? "tinyasr"/);
 assert.match(source,/setModelSizeRpc\(next\)/);
});
test('TinyASR offers only its pack languages and downloads the selected one',()=>{
 // The dropdown is enabled for TinyASR and limited to languages with a pack.
 assert.match(source,/disabled=\{parakeetSelected\}/);
 assert.match(source,/const chooseLanguage = async \(language: string\) => \{\s*if \(parakeetSelected\) return;/);
 assert.match(source,/tinyasrSelected \? \(/);
 assert.ok(source.includes('{t("TinyASR languages")}'));
 assert.match(source,/const TINYASR_LANGUAGE_CODES = new Set\(\["af", "am", "ar"/);
 assert.match(source,/const TINYASR_LANGUAGE_OPTIONS = WHISPER_LANGUAGE_OPTIONS\.filter\(option => TINYASR_LANGUAGE_CODES\.has/);
 // The effective language uses the saved one when a pack exists, else English.
 assert.match(source,/tinyasrSelected\s*\?\s*\(TINYASR_LANGUAGE_CODES\.has\(transcriptionLanguage\) \? transcriptionLanguage : "en"\)/);
 assert.match(source,/tinyasrSelected && <div[^>]*>\{t\("TinyASR downloads the model for the selected language\. Languages without a pack use English\."\)\}/);
});
test('TinyASR description and labels are available in every locale',()=>{
 const keys=['TinyASR · Experimental','Multilingual','TinyASR languages',
  'TinyASR runs locally on the CPU. Experimental; multilingual.',
  'TinyASR downloads the model for the selected language. Languages without a pack use English.'];
 for(const locale of ['en','de','es','fr','ja','ko','pl','pt','ru','zh']){
  const catalog=require('../src/locales/'+locale+'.json');
  for(const key of keys){assert.ok(catalog[key]?.trim(),`${locale}: ${key}`);if(locale!=='en' && key!=='TinyASR · Experimental')assert.notEqual(catalog[key],key,`${locale}: ${key}`);}
 }
 assert.match(source,/t\("TinyASR runs locally on the CPU\. Experimental; multilingual\."\)/);
});
