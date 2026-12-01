import test from 'node:test';
import assert from 'node:assert/strict';
import { scanUsage, profileCandidate, imagePaths, svgTheme, themes } from './usage.mjs';
import { renderSVG, sampleData } from '../src/engine.mjs';
const hit = (login, options = {}) => ({path:'README.md', repository:{private:false, owner:{type:'User'}, full_name:login+'/'+login}, ...options});
test('recognizes all seven real generator outputs and rejects arbitrary SVGs', () => {
  for (const key of Object.keys(themes)) assert.equal(svgTheme(renderSVG(sampleData(),{theme:key,username:'test'})), key);
  assert.equal(svgTheme('<svg><title>Commit Garden</title></svg>'),null);
});
test('only public root profile README candidates qualify', () => {
  assert.ok(profileCandidate(hit('example')));
  assert.equal(profileCandidate(hit('example',{path:'docs/README.md'})),null);
  assert.equal(profileCandidate(hit('example',{repository:{private:true,owner:{type:'User'},full_name:'example/example'}})),null);
  assert.equal(profileCandidate(hit('example',{repository:{private:false,owner:{type:'User'},full_name:'example/project'}})),null);
});
test('extracts actual embeds, ignores comments, fenced examples and external images', () => {
  const readme = '![x](./assets/commitverse/garden.svg)\n<img src="snake.svg">\n<!-- ![x](hidden.svg) -->\n' +
    '```md\n![x](example.svg)\n```\n![x](https://other.example/a.svg)\n![x](../outside.svg)';
  assert.deepEqual(imagePaths(readme,'example/example'),['assets/commitverse/garden.svg','snake.svg']);
});
test('deduplicates profiles and themes, verifies SVG content, excludes missing files', async () => {
  const files = {'one/one/README.md':'![x](garden.svg) ![x](same.svg) ![x](snake.svg) ![x](missing.svg)',
    'one/one/garden.svg':renderSVG(sampleData(),{theme:'garden',username:'one'}),
    'one/one/same.svg':renderSVG(sampleData(),{theme:'garden',username:'one'}),
    'one/one/snake.svg':'<svg>unrelated</svg>',
    'two/two/README.md':'![x](snake.svg)', 'two/two/snake.svg':renderSVG(sampleData(),{theme:'snake',username:'two'})};
  const snapshot=await scanUsage({search:async()=>({items:[hit('one'),hit('two'),hit('one')],total_count:3,incomplete_results:false}),
    readRaw:async(repo,path)=>files[repo+'/'+path]??null, now:()=> '2026-12-02T00:00:00Z'});
  assert.equal(snapshot.profiles,2); assert.equal(snapshot.themes.garden,1); assert.equal(snapshot.themes.snake,1);
  assert.equal(snapshot.themes.factory,0); assert.equal(snapshot.partial,false);
});
