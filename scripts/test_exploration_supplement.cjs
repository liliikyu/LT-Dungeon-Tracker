// Run with: node scripts/test_exploration_supplement.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const context={
  window:{}, localStorage:{getItem:()=>null}, sessionStorage:{getItem:()=>'1'},
  document:{documentElement:{dataset:{},style:{}},getElementById:()=>null,querySelectorAll:()=>[],addEventListener:()=>{}},
  matchMedia:()=>({matches:false,addEventListener:()=>{}})
};
vm.createContext(context);
for(const p of ['assets/field-data.js','assets/field-achievements.js',
  'assets/dungeon-achievements.js','assets/exploration-supplement.js']){
  vm.runInContext(read(p),context,{filename:p});
}
const script=read('assets/fields.js');
const marker='  const expanded=new Set();';
assert.ok(script.includes(marker),'Field entry build boundary exists');
vm.runInContext(script.slice(0,script.indexOf(marker))+'  globalThis.testEntries=entries;\n})();',context);
const entries=context.testEntries;
const fieldAchievements=entries.flatMap(f=>f.achievements);
const dungeonAchievements=Object.values(context.window.LT_DUNGEON_ACHIEVEMENTS.dungeons).flat();
for(const item of context.window.LT_EXPLORATION_SUPPLEMENT){
  assert.ok(item.notes.trim(),item.name+' needs instructions');
  const matches=fieldAchievements.filter(a=>a.name===item.name&&a.category==='Explore');
  const dungeonMatch=dungeonAchievements.some(a=>a.name===item.name&&a.category==='Explore');
  assert.ok(matches.length||dungeonMatch,item.name+' must be available');
  assert.ok(matches.length<=1,item.name+' must not be duplicated in Fields');
}
const aether=fieldAchievements.find(a=>a.name==='Aether Road');
assert.ok(aether&&aether.notes.includes('3200')&&aether.notes.includes('220'));
console.log('Exploration supplement checks passed.');
