const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.resolve(__dirname,'../src/index.tsx'),'utf8');
test('TinyASR is selectable as one multilingual variant',()=>{
 assert.match(source,/data: "tinyasr".*label: "TinyASR".*variants: \[\{ data: "tinyasr-en", label: "Multilingual" \}\]/);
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
 assert.match(source,/tinyasrSelected\s*\?\s*\(transcriptionLanguage === "auto" \? "auto" : TINYASR_LANGUAGE_CODES\.has\(transcriptionLanguage\) \? transcriptionLanguage : "en"\)/);
 // Auto Detect is offered for TinyASR and detects among the installed packs.
 assert.match(source,/\{t\("Auto Detect"\)\}/);
 assert.match(source,/\{t\("TinyASR downloads the model for the selected language and falls back to English for languages without a pack\. Auto Detect picks the language from what you say and downloads its pack when needed\."\)\}/);
});
test('TinyASR description and labels are available in every locale',()=>{
 const keys=['TinyASR','Multilingual','TinyASR languages','Auto Detect',
  'TinyASR runs locally on the CPU and downloads a model for the selected language.',
  'TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.'];
 for(const locale of ['en','de','es','fr','ja','ko','pl','pt','ru','zh']){
  const catalog=require('../src/locales/'+locale+'.json');
  for(const key of keys){assert.ok(catalog[key]?.trim(),`${locale}: ${key}`);if(locale!=='en' && key!=='TinyASR')assert.notEqual(catalog[key],key,`${locale}: ${key}`);}
 }
 assert.match(source,/t\("TinyASR runs locally on the CPU and downloads a model for the selected language\."\)/);
});
