(() => {
  const DATA = window.LT_FIELD_DATA || { fields:{} };
  const FIELD_ACH = window.LT_FIELD_ACHIEVEMENTS || { fields:{} };
  const EXPLORATION_SUPPLEMENT = window.LT_EXPLORATION_SUPPLEMENT || [];
  const DUNGEON_ACH = window.LT_DUNGEON_ACHIEVEMENTS || { dungeons:{} };
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const THEME_KEY="lt-theme", WELCOME_SESSION_KEY="lt-welcome-seen-v1";
  const MONSTER_KEY="lt-field-monster-illustration-completion-v1" , ACH_KEY="lt-field-achievement-completion-v1";

  const VIEW_MODE_KEY = "lt-illustration-view-mode-v1";
  const viewModeButtons = [...document.querySelectorAll("[data-view-mode]")];
  function applyViewMode(mode) {
    const selected = mode === "detailed" ? "detailed" : "simplified";
    document.body.classList.toggle("simplified-view", selected === "simplified");
    viewModeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.viewMode === selected)));
  }
  applyViewMode(localStorage.getItem(VIEW_MODE_KEY));
  viewModeButtons.forEach((button) => button.addEventListener("click", () => {
    const selected = button.dataset.viewMode === "detailed" ? "detailed" : "simplified";
    localStorage.setItem(VIEW_MODE_KEY, selected);
    applyViewMode(selected);
  }));
  const REGION_FIELDS = {
    "Jiendia": [
      "Forest Area","Ancient Forest","Temple of Pluton","Field Area","Underground Cave","Mountain Area","Arcadia",
      "Dark Forest","Pyramid","Dark Moon Castle","Owl Castle","Red Crop Field","Cherry Lake","Twilight Cornfield",
      "Desert Area","Orca Beach","Rheinmetz Stomach","Phantom Ship","Jungle Area","Ant Cave","Ktuka Underworld",
      "Ktuka Ruins","Fairy Forest","Xenadia Aqua Garden","Xenadia Earth Garden","Snowfield","Cloud Villa","Saurus Field",
      "The Tallest Tree","Savannah","Jiendia Park","Baker's Street","Nightmare Village","Spooky Village","Toad Hill",
      "City of Lilliput","Abyss Ruins","Empyrean","Underworld Canal","City of Iron","Bongo Train","D-Labo","Hangar",
      "Mossy Temple","Webfoot Octopus Temple","Coral City","Aquarium","Bifrost","Solar Farm","Botanical Garden"
    ],
    "Freios": [
      "Pheuma","Floating City","Eidos, the Sanctuary","Knossos","West El Anoir Plains","North El Anoir Plains",
      "South El Anoir Plains","East El Anoir Plains","Aircraft Crash Site","Treasure Beach","Aki City","Marin Island",
      "Devil's Mountain","Aurora Forest","Coral Forest","Wailing Coast","Vanaheimr","Forgotten Fields","Sunset Plains",
      "Phantom Genesis","Military Garrison","Temple Courtyard","Temple Interior","Velfa Library","Mushroom Forest",
      "Quartz Cave","Jade Forest","Storm Weather Ruins","Monster Tree Hill","Sky Coliseum Lobby","Magical Forest"
    ],
    "Western Freios": [
      "Invernel Ruins","Glaston Admin Area","LaChouette Slums","Oscar Road","Linlos, Sacred place","Ygdir","Salar Coast",
      "Crystal Moon Forest","Laran Road","Whispering Hill","Vayuna Canyon","Oracrium","Air Island","Aether Road"
    ],
    "Eastland": [
      "Deborah Snowfield","Avalon","Old Belos","Burning City","Zisk Plains","White Cole Canyon","Waterlily Forest",
      "Moros","Phobos","Jude Capital","Amarune Desert","Adrica","Under City Construction"
    ]
  };
  const REGION_ORDER = ["Jiendia","Freios","Western Freios","Eastland","Other / Unmapped"];
  const normRegionName=(v)=>String(v??"").toLowerCase().replace(/&/g,"and").replace(/[’']/g,"'").replace(/[^a-z0-9]+/g," ").trim();
  const REGION_LOOKUP = new Map();
  Object.entries(REGION_FIELDS).forEach(([region,names])=>names.forEach(name=>REGION_LOOKUP.set(normRegionName(name),region)));
  function regionFor(name, spreadsheetRegion=""){
    const region=String(spreadsheetRegion||"").trim();
    if(REGION_ORDER.includes(region)) return region;
    const raw=normRegionName(name);
    if(REGION_LOOKUP.has(raw)) return REGION_LOOKUP.get(raw);

    // Canonicalise wiki spelling/punctuation/numbered variants to the map name.
    // Field and Dungeon progress remain separate; this only affects region grouping.
    const explicitAliases={
      "behemoth":"Jiendia",
      "benehmoth":"Jiendia",
      "behemoth s stomach":"Jiendia",
      "storm watcher ruins":"Freios",
      "storm weather ruins":"Freios",
      "underworld cave":"Jiendia",
      "snowfield":"Jiendia",
      "soprano snowfield":"Jiendia",
      "aie island":"Western Freios",
      "air island":"Western Freios",
      "amalrune desert":"Eastland",
      "amarune desert":"Eastland",
      "aqua garden":"Jiendia",
      "base snowfield":"Jiendia",
      "base soprano snowfield":"Jiendia",
      "behemoth's stomach":"Jiendia",
      "collapsed tower":"Freios",
      "cookie garden":"Jiendia",
      "doll street":"Jiendia",
      "dragon lair":"Jiendia",
      "egg castle":"Jiendia",
      "factory":"Jiendia",
      "flower valley":"Jiendia",
      "monster tower":"Jiendia",
      "mountain cave":"Jiendia",
      "scrap valley":"Jiendia",
      "scrap valley entrance":"Jiendia",
      "scrap valley exit":"Jiendia",
      "silver ivy mansion":"Freios",
      "star dwarf warehouse":"Freios",
      "stardust plains":"Freios",
      "tiger temple":"Jiendia",
      "valhalla":"Jiendia",
      "white chapel":"Jiendia",
      "white chapel alley":"Jiendia",
      "xenadia aqua garden":"Jiendia",
      "bongolle train":"Jiendia",
      "bongo train":"Jiendia",
      "botanical garden jiendia":"Jiendia",
      "chunsik castle":"Jiendia",
      "chunsik land":"Jiendia",
      "chunsik tunnel":"Jiendia",
      "d labo bay asgard":"Jiendia",
      "d labo":"Jiendia",
      "eidos the sanctuary":"Freios",
      "el anoir mountains":"Freios",
      "elysia":"Western Freios",
      "foe mansion":"Jiendia",
      "invernell ruins":"Western Freios",
      "invernel ruins":"Western Freios",
      "jungle area ktuka ruins":"Jiendia",
      "knossos field":"Freios",
      "la chouette slums":"Western Freios",
      "lachouette slums":"Western Freios",
      "liliput":"Jiendia",
      "city of lilliput":"Jiendia",
      "lindos sacred place":"Western Freios",
      "linlos sacred place":"Western Freios",
      "orcarium":"Western Freios",
      "oracrium":"Western Freios",
      "xenadia earth garden central area":"Jiendia",
      "xenadia earth garden ruins":"Jiendia",
      "zerenis hill":"Freios",
      "pneumia":"Western Freios",
      "pheuma":"Freios",
      "royal dragon palace":"Jiendia",
      "royal dragon place":"Jiendia",
      "savannah jiendia":"Jiendia",
      "sunsent plains":"Freios",
      "sunset plains":"Freios",
      "taid empyrean":"Jiendia",
      "taid flower valley":"Jiendia",
      "temple pluton":"Jiendia",
      "temple of pluton":"Jiendia",
      "toad seashore":"Jiendia",
      "undercity construction":"Eastland",
      "under city construction":"Eastland",
      "under city construction site":"Eastland",
      "vanaheimr wailing coast":"Freios",
      "vigrid":"Western Freios"
    };
    if(explicitAliases[raw]) return explicitAliases[raw];

    // Numbered wiki variants (e.g. Aurora Forest 3, D-Labo 6) inherit
    // the region of the base field when the base exists on the map.
    const withoutNumber=raw.replace(/\s+\d+$/,'').trim();
    if(REGION_LOOKUP.has(withoutNumber)) return REGION_LOOKUP.get(withoutNumber);
    if(explicitAliases[withoutNumber]) return explicitAliases[withoutNumber];

    // Taid variants inherit the base field region.
    const withoutTaid=raw.replace(/^taid\s+/,'').trim();
    if(REGION_LOOKUP.has(withoutTaid)) return REGION_LOOKUP.get(withoutTaid);
    if(explicitAliases[withoutTaid]) return explicitAliases[withoutTaid];

    // Minor one-word spelling variants seen in wiki sources.
    const spellingFixed=raw
      .replace(/\bvaley\b/g,'valley')
      .replace(/\bsunsent\b/g,'sunset')
      .replace(/\bamalrune\b/g,'amarune')
      .replace(/\binvernell\b/g,'invernel')
      .replace(/\blindos\b/g,'linlos')
      .replace(/\bbongolle\b/g,'bongo');
    if(REGION_LOOKUP.has(spellingFixed)) return REGION_LOOKUP.get(spellingFixed);
    if(explicitAliases[spellingFixed]) return explicitAliases[spellingFixed];

    return "Other / Unmapped";
  }
  const load=(key)=>{try{const x=JSON.parse(localStorage.getItem(key)||"{}");return x&&typeof x==="object"?x:{}}catch{return {}}};
  const monsters=load(MONSTER_KEY), achievements=load(ACH_KEY);
  const save=()=>{localStorage.setItem(MONSTER_KEY,JSON.stringify(monsters));localStorage.setItem(ACH_KEY,JSON.stringify(achievements));};
  const key=(field,name)=>`${field}::${name}`;
  function preferredTheme(){return matchMedia?.("(prefers-color-scheme: light)")?.matches?"light":"dark"}
  function savedThemeMode(){const x=localStorage.getItem(THEME_KEY);return ["system","light","dark"].includes(x)?x:"system"}
  function applyTheme(mode){const r=mode==="system"?preferredTheme():mode;document.documentElement.dataset.theme=r;document.documentElement.style.colorScheme=r;const b=$("theme-toggle");if(!b)return;b.textContent=mode==="light"?"☀":mode==="dark"?"☾":"◐";const l=mode[0].toUpperCase()+mode.slice(1);b.title=`Theme: ${l}`;b.setAttribute("aria-label",`Theme: ${l}. Click to switch theme.`)}
  applyTheme(savedThemeMode()); $("theme-toggle")?.addEventListener("click",()=>{const c=savedThemeMode(),n=c==="system"?"light":c==="light"?"dark":"system";localStorage.setItem(THEME_KEY,n);applyTheme(n)}); matchMedia?.("(prefers-color-scheme: light)")?.addEventListener?.("change",()=>{if(savedThemeMode()==="system")applyTheme("system")});
  const overlay=$("welcome-overlay"), help=$("help-toggle"), close=$("welcome-close");
  function openWelcome(){overlay?.classList.remove("hidden");overlay?.setAttribute("aria-hidden","false");document.body.classList.add("welcome-open");requestAnimationFrame(()=>close?.focus());try{sessionStorage.setItem(WELCOME_SESSION_KEY,"1")}catch{}}
  function closeWelcome(){overlay?.classList.add("hidden");overlay?.setAttribute("aria-hidden","true");document.body.classList.remove("welcome-open");help?.focus()}
  help?.addEventListener("click",openWelcome);close?.addEventListener("click",closeWelcome);overlay?.addEventListener("click",e=>{if(e.target===overlay)closeWelcome()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!overlay?.classList.contains("hidden"))closeWelcome()});try{if(sessionStorage.getItem(WELCOME_SESSION_KEY)!=="1")openWelcome()}catch{openWelcome()}
  const illustrationName=(entry)=>typeof entry==="string"?entry:String(entry?.name??"");
  const illustrationGroup=(entry)=>typeof entry==="object"?String(entry?.group??"").trim():"";
  const illustrationLevel=(entry)=>typeof entry==="object"?String(entry?.level??"").trim():"";
  const normalizeIllustrationStats=(values)=>{
    const result=values.map(value=>String(value??"").trim()).filter(Boolean);
    const pairs=[
      {left:/^Minimum Attack\s+(.+)$/i,right:/^Maximum Attack\s+(.+)$/i,label:"Dual Damage"},
      {left:/^Weapon Minimum Attack\s+(.+)$/i,right:/^Weapon Maximum Attack\s+(.+)$/i,label:"Dual Damage"},
      {left:/^Magic(?:al)? Back Attack Damage\s+(.+)$/i,right:/^Physical Back Attack Damage\s+(.+)$/i,label:"Dual Back Attack Damage"}
    ];
    for(const pair of pairs){
      let index=0;
      while(index<result.length){
        const left=pair.left.exec(result[index]);
        if(!left){index+=1;continue}
        const rightIndex=result.findIndex((stat,statIndex)=>{
          if(statIndex===index)return false;
          const match=pair.right.exec(stat);
          return match&&match[1]===left[1];
        });
        if(rightIndex<0){index+=1;continue}
        const keepIndex=Math.min(index,rightIndex),removeIndex=Math.max(index,rightIndex);
        result[keepIndex]=`${pair.label} ${left[1]}`;
        result.splice(removeIndex,1);
        index=keepIndex+1;
      }
    }
    return result;
  };
  const illustrationStats=(entry)=>typeof entry==="object"?normalizeIllustrationStats(Array.isArray(entry?.stats)?entry.stats:["stat_1","stat_2","stat_3","stat_4","stat_5"].map(k=>entry?.[k])):[];
  const illustrationLevelNumber=(entry)=>{
    const raw=illustrationLevel(entry);
    const match=raw.match(/\d+(?:\.\d+)?/);
    return match?Number(match[0]):Number.POSITIVE_INFINITY;
  };
  const illustrationLabel=(entry)=>{const n=illustrationName(entry),lvl=illustrationLevel(entry),grp=illustrationGroup(entry),tag=lvl||grp,mutant=/^Mutant\s+/i.test(n)&&grp!=="Mutant Monster"?" (Mutant Monster)":"";return tag?`${n} (${tag})${mutant}`:`${n}${mutant}`;};
  const sourceFieldOf=(entry,fallback)=>typeof entry==="object"&&String(entry?.sourceField||entry?._sourceField||"").trim()?String(entry.sourceField||entry._sourceField).trim():fallback;
  const normField=(v)=>String(v??"").toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9]+/g," ").trim();
  const FIELD_ACH_ALIASES={
    "amalrune desert":"amarune desert",
    "pneuma":"pheuma",
    "aie island":"air island",
    "orcarium":"oracrium",
    "invernell ruins":"invernel ruins",
    "lindos sacred place":"linlos sacred place"
  };
  function fieldAchievementsFor(fieldName){
    const fields=FIELD_ACH.fields||{};
    if(Array.isArray(fields[fieldName])) return fields[fieldName];
    const wanted=normField(fieldName);
    const aliasWanted=FIELD_ACH_ALIASES[wanted]||wanted;
    const match=Object.entries(fields).find(([name])=>{
      const n=normField(name);
      return n===wanted || n===aliasWanted || (FIELD_ACH_ALIASES[n]||n)===wanted;
    });
    return match && Array.isArray(match[1]) ? match[1] : [];
  }
  const achKey=(field,achievement)=>`${field}::${achievement?.name||""}::${achievement?.objective||""}`;

  // Spreadsheet field_id is authoritative. Wiki spellings are lookup aliases,
  // never separate cards. The fallback keeps older cached snapshots usable.
  const fieldLocations=DATA.fieldLocations||Object.fromEntries(Object.entries(DATA.fields||{})
    .filter(([,value])=>String(value.region||"").trim())
    .map(([name,value])=>[name,{region:value.region,continent:value.continent}]));
  const masterFieldNames=new Map(Object.keys(fieldLocations).map(name=>[normField(name),name]));
  const FIELD_NAME_ALIASES={
    "aqua garden":"Xenadia Aqua Garden",
    "collapsed tower":"Collapsed Tower (Vanaheimr)",
    "factory":"Factory (City of Iron)",
    "liliput":"Liliput Field",
    "lilliput":"Liliput Field",
    "city of lilliput":"Liliput Field",
    "pneumia":"Pneuma",
    "pheuma":"Pneuma",
    "sunsent plains":"Sunset Plains",
    "vanaheimr wailing coast":"Wailing Coast",
    "xenadia earth garden ruins":"Xenadia Earth Garden Ruins",
    "base snowfield":"Snowfield",
    "soprano snowfield":"Snowfield",
    "base soprano snowfield":"Snowfield",
    "scrap valey entrance":"Scrap Valley Entrance (City of Iron)",
    "scrap valley entrance":"Scrap Valley Entrance (City of Iron)",
    "scrap valley exit":"Scrap Valley Exit (City of Iron)",
    "white chapel":"White Chapel / White Chapel Alley",
    "white chapel alley":"White Chapel / White Chapel Alley",
    "jungle area ktuka ruins":"Jungle Area",
    "royal dragon place":"Royal Dragon Palace",
    "knossos":"Knossos Field",
    "amarune desert":"Amalrune Desert",
    "air island":"Aie Island",
    "oracrium":"Orcarium",
    "invernel ruins":"Invernell Ruins",
    "linlos sacred place":"Lindos, Sacred Place"
  };
  function canonicalFieldName(name,monsterName){
    const raw=normField(name);
    if(raw==="scrap valley entrance exit city of iron"){
      const exit=/^(linch|big belly|orion|onion)$/i.test(String(monsterName||"").trim());
      return masterFieldNames.get(normField(exit?"Scrap Valley Exit (City of Iron)":"Scrap Valley Entrance (City of Iron)"))||masterFieldNames.get(raw)||null;
    }
    const baseRaw=raw.replace(/\s+\d+$/,"").trim();
    return masterFieldNames.get(raw)
      || masterFieldNames.get(normField(FIELD_NAME_ALIASES[raw]))
      || masterFieldNames.get(baseRaw)
      || masterFieldNames.get(normField(FIELD_NAME_ALIASES[baseRaw]))
      || null;
  }
  const MONSTER_NAME_ALIASES={
    "Liliput Field":{"liliput airforce":"lilliput airforce"},
    "Scrap Valley Exit (City of Iron)":{"onion":"orion"},
    "Webfoot Octopus Temple":{"mutant webfoot":"mutant webfoot octopus soldier"},
    "Egg Castle":{"giant guliver":"giant gulliver"},
    "Mossy Temple":{"grey footprint intensity cat":"grey footprint cat","ruined octopus of greedom":"ruined octopus of freedom","mossy octopus of greedom":"mossy octopus of freedom"},
    "Undercity Construction":{"gargoyle undercity construction":"gargoyle"}
  };
  function monsterIdentity(field,name){
    const raw=normField(name);
    return MONSTER_NAME_ALIASES[field]?.[raw]||raw;
  }
  const rawEntries=Object.entries(DATA.fields||{}).map(([name,value])=>({
    name,
    illustrations:(value.illustrations||[]).map(x=>typeof x==="string"?{name:x,group:"",level:"",sourceField:name}:{...x,name:illustrationName(x),group:illustrationGroup(x),level:illustrationLevel(x),sourceField:sourceFieldOf(x,name)}).filter(x=>illustrationName(x)),
    achievements:fieldAchievementsFor(name).map(a=>({...a,sourceField:name})),
    wikiOrder:Number.isFinite(Number(value.wiki_order))?Number(value.wiki_order):Number.POSITIVE_INFINITY
  }));
  const mergedFields=new Map(Object.entries(fieldLocations).map(([name,location])=>[name,{
    name,illustrations:[],achievements:[],aliases:[],region:location.region,continent:location.continent,wikiOrder:Number.POSITIVE_INFINITY
  }]));
  rawEntries.forEach(field=>{
    const name=canonicalFieldName(field.name);
    const target=mergedFields.get(name);
    if(!target)return;
    if(field.name!==name)target.aliases.push(field.name);
    target.wikiOrder=Math.min(target.wikiOrder,field.wikiOrder);
    field.illustrations.forEach(entry=>{
      const k=monsterIdentity(name,illustrationName(entry));
      if(!k)return;
      const index=target.illustrations.findIndex(x=>monsterIdentity(name,illustrationName(x))===k);
      if(index<0){target.illustrations.push(entry);return;}
      const prev=target.illustrations[index];
      // Prefer the sheet-enriched illustration; an older Wiki alias often has
      // no bonuses. Keep a Wiki-only illustration if there is no matching row.
      const score=x=>Number(illustrationStats(x).length>0)*2+Number(sourceFieldOf(x,name)===name);
      if(score(entry)>score(prev))target.illustrations[index]=entry;
    });
    field.achievements.forEach(a=>{
      const k=`${normField(a?.name)}::${normField(a?.objective)}`;
      if(!target.achievements.some(x=>`${normField(x?.name)}::${normField(x?.objective)}`===k))target.achievements.push(a);
    });
  });
  // The wiki snapshots cover only achievements matched to tracked fields or dungeons.
  // Keep additional locations available even when they have no illustration data.
  // If a future sync adds an entry, use that entry and avoid a second checkbox.
  const coveredExploreNames=new Set([
    ...Object.values(FIELD_ACH.fields||{}).flat(),
    ...Object.values(DUNGEON_ACH.dungeons||{}).flat()
  ].filter(a=>a.category==="Explore").map(a=>normField(a.name)));
  const supplementFieldAliases={
    "City of Lilliput":"Liliput",
    "Knossos":"Knossos Field",
    "Pheuma":"Pneumia"
  };
  EXPLORATION_SUPPLEMENT.forEach(a=>{
    if(coveredExploreNames.has(normField(a.name)))return;
    const fieldName=supplementFieldAliases[a.field]||a.field;
    const name=canonicalFieldName(fieldName);
    const target=mergedFields.get(name);
    if(!target)return;
    target.achievements.push({...a,sourceField:String(a.sourceField||a._sourceField||a.field||name).trim()});
    coveredExploreNames.add(normField(a.name));
  });
  const FIELD_LEVEL_FALLBACK={
    "Webfoot Octopus Temple":101
  };
  const entries=[...mergedFields.values()].map(field=>{
    const parsedLevel=field.illustrations.reduce((min,entry)=>Math.min(min,illustrationLevelNumber(entry)),Number.POSITIVE_INFINITY);
    const fallback=FIELD_LEVEL_FALLBACK[field.name];
    return {
      ...field,
      sortLevel:Number.isFinite(parsedLevel)?parsedLevel:(Number.isFinite(fallback)?fallback:Number.POSITIVE_INFINITY)
    };
  }).sort((a,b)=>a.sortLevel-b.sortLevel||a.wikiOrder-b.wikiOrder||a.name.localeCompare(b.name));
  // Move completed checkmarks from legacy location/monster spellings to the
  // surviving display row. OR the old and new status; remove only matched
  // aliases so unchecking the merged row later cannot revive an old checkmark.
  function migrateFieldProgress(records,monsterState,achievementState){
    const monsterTargets=new Map(),achievementTargets=new Map();
    for(const field of records){
      for(const entry of field.illustrations){
        monsterTargets.set(`${field.name}::${monsterIdentity(field.name,illustrationName(entry))}`,key(sourceFieldOf(entry,field.name),illustrationName(entry)));
      }
      for(const entry of field.achievements){
        achievementTargets.set(`${field.name}::${normField(entry.name)}::${normField(entry.objective)}`,achKey(sourceFieldOf(entry,field.name),entry));
      }
    }
    let changed=false;
    for(const [state,targets,isMonster] of [[monsterState,monsterTargets,true],[achievementState,achievementTargets,false]]){
      for(const [oldKey,checked] of Object.entries(state)){
        const [oldField,...parts]=oldKey.split("::");
        const field=canonicalFieldName(oldField,isMonster?parts.join("::"):null);
        if(!field||!parts.length)continue;
        const identity=isMonster
          ? `${field}::${monsterIdentity(field,parts.join("::"))}`
          : `${field}::${normField(parts[0])}::${normField(parts.slice(1).join("::"))}`;
        const target=targets.get(identity);
        if(!target||target===oldKey)continue;
        if(checked)state[target]=true;
        delete state[oldKey];
        changed=true;
      }
    }
    return changed;
  }
  if(migrateFieldProgress(entries,monsters,achievements)){try{save()}catch{}}
  // Match the in-game Illustration Book's fixed group order, including groups
  // with no currently tracked field monsters.
  const fieldMonsterLevelOptions=[
    "Boss Monster","SLv Boss Monster","Mutant Monster",
    ...Array.from({length:14},(_,i)=>"Lv. "+(i*20+1)+" ~ "+((i+1)*20)),
    ...Array.from({length:10},(_,i)=>"* Lv "+(i*1000+1)+" ~ "+Math.min((i+1)*1000,9999)),
    "SLv 1 ~ 1000"
  ].map(label=>({key:label,label}));
  const fieldMonsterLevelOptionsByKey=new Map(fieldMonsterLevelOptions.map(level=>[level.key,level]));
  function fieldMonsterLevelGroup(entry){
    for(const value of [illustrationGroup(entry),illustrationLevel(entry)]){
      const group=String(value||"").trim();
      const special=group.match(/^(?:(slv)\.?\s*)?boss\s+monster$/i);
      if(special)return fieldMonsterLevelOptionsByKey.get(special[1]?"SLv Boss Monster":"Boss Monster");
      if(/^mutant\s+monster$/i.test(group))return fieldMonsterLevelOptionsByKey.get("Mutant Monster");
      const match=group.match(/^([*★☆]\s*)?(?:(SLv|Lv)\.?\s*)?([\d,]+)\s*[~～–—-]\s*([\d,]+)$/i);
      if(!match)continue;
      const from=Number(match[3].replace(/,/g,"")),to=Number(match[4].replace(/,/g,""));
      const range=from+" ~ "+to;
      const key=match[2]?.toLowerCase()==="slv"?"SLv "+range:match[1]||to>=1000?"* Lv "+range:"Lv. "+range;
      const option=fieldMonsterLevelOptionsByKey.get(key);
      if(option)return option;
    }
    return null;
  }
  const fieldMonsterLevelFilterToggle=$("field-monster-level-filter-toggle");
  const fieldMonsterLevelFilterPopover=$("field-monster-level-filter-popover");
  const fieldMonsterLevelFilterLabel=$("field-monster-level-filter-label");
  const fieldMonsterLevelFilterClear=$("field-monster-level-filter-clear");
  const fieldMonsterLevelFilterGroups=$("field-monster-level-filter-groups");
  if(fieldMonsterLevelFilterGroups)fieldMonsterLevelFilterGroups.innerHTML=fieldMonsterLevelOptions.map(level=>`<label><input type="checkbox" value="${esc(level.key)}"><span class="monster-stat-label">${esc(level.label)}</span></label>`).join("")||'<p class="loot-filter-help">No illustration level groups are available yet.</p>';
  const fieldMonsterLevelBoxes=[...document.querySelectorAll("#field-monster-level-filter-groups input[type=checkbox]")];
  function selectedFieldMonsterLevels(){return new Set(fieldMonsterLevelBoxes.filter(box=>box.checked).map(box=>box.value))}
  function updateFieldMonsterLevelFilterLabel(){if(!fieldMonsterLevelFilterLabel)return;const count=selectedFieldMonsterLevels().size;fieldMonsterLevelFilterLabel.textContent=count?`Monster Illustration Level (${count})`:"Monster Illustration Level";fieldMonsterLevelFilterToggle?.classList.toggle("active",count>0)}
  function setFieldMonsterLevelPopoverOpen(open){if(!fieldMonsterLevelFilterPopover||!fieldMonsterLevelFilterToggle)return;fieldMonsterLevelFilterPopover.classList.toggle("hidden",!open);fieldMonsterLevelFilterToggle.setAttribute("aria-expanded",String(open))}
  updateFieldMonsterLevelFilterLabel();
  const fieldMonsterStatDescriptor=(value)=>{
    const text=String(value??"").trim();
    if(!text)return null;
    const parts=text.match(/^(.+?)\s*\+\s*[\d,.]+\s*%?\s*$/);
    const name=(parts?parts[1]:text).trim();
    return name?{name,key:normField(name)}:null;
  };
  const fieldMonsterStatDescriptors=(value)=>{
    const text=String(value??"").trim();
    const parts=(text.match(/\+/g)||[]).length>1?text.split(/,\s*(?=[^,]*\+\s*[\d,.]+)/):[text];
    return parts.map(fieldMonsterStatDescriptor).filter(Boolean);
  };
  const fieldMonsterStatOptions=[...new Map(entries.flatMap(field=>field.illustrations.flatMap(entry=>illustrationStats(entry).flatMap(fieldMonsterStatDescriptors))).map(stat=>[stat.key,stat])).values()].sort((a,b)=>a.name.localeCompare(b.name));
  const fieldMonsterStatFilterToggle=$("field-monster-stat-filter-toggle");
  const fieldMonsterStatFilterPopover=$("field-monster-stat-filter-popover");
  const fieldMonsterStatFilterLabel=$("field-monster-stat-filter-label");
  const fieldMonsterStatFilterClear=$("field-monster-stat-filter-clear");
  const fieldMonsterStatFilterGroups=$("field-monster-stat-filter-groups");
  if(fieldMonsterStatFilterGroups)fieldMonsterStatFilterGroups.innerHTML=fieldMonsterStatOptions.map(stat=>`<label><input type="checkbox" value="${esc(stat.key)}"><span class="monster-stat-label">${esc(stat.name)}</span></label>`).join("")||'<p class="loot-filter-help">No Monster Illustration stats are available yet.</p>';
  const fieldMonsterStatBoxes=[...document.querySelectorAll("#field-monster-stat-filter-groups input[type=checkbox]")];
  function selectedFieldMonsterStats(){return new Set(fieldMonsterStatBoxes.filter(box=>box.checked).map(box=>box.value))}
  function fieldMatchesMonsterFilters(field,levels,selected){
    if(!levels.size&&!selected.size)return true;
    return field.illustrations.some(entry=>
      (!levels.size||levels.has(fieldMonsterLevelGroup(entry)?.key))&&
      (!selected.size||illustrationStats(entry).flatMap(fieldMonsterStatDescriptors).some(stat=>selected.has(stat.key))));
  }
  function updateFieldMonsterStatFilterLabel(){if(!fieldMonsterStatFilterLabel)return;const count=selectedFieldMonsterStats().size;fieldMonsterStatFilterLabel.textContent=count?`Monster Illustration Stats (${count})`:"Monster Illustration Stats";fieldMonsterStatFilterToggle?.classList.toggle("active",count>0)}
  function setFieldMonsterStatPopoverOpen(open){if(!fieldMonsterStatFilterPopover||!fieldMonsterStatFilterToggle)return;fieldMonsterStatFilterPopover.classList.toggle("hidden",!open);fieldMonsterStatFilterToggle.setAttribute("aria-expanded",String(open))}
  updateFieldMonsterStatFilterLabel();
  const expanded=new Set();
  const collapsedRegions=new Set();
  const regionCheckboxes=[...document.querySelectorAll('#field-region-filters input[type="checkbox"]')];
  const allRegionBox=regionCheckboxes.find(box=>box.value==="all");
  const regionBoxes=regionCheckboxes.filter(box=>box.value!=="all");
  function selectedRegions(){
    if(!allRegionBox || allRegionBox.checked) return new Set(["all"]);
    return new Set(regionBoxes.filter(box=>box.checked).map(box=>box.value));
  }
  function chooseAllRegions(){
    if(allRegionBox) allRegionBox.checked=true;
    regionBoxes.forEach(box=>{box.checked=false;});
  }
  function stats(field){const mt=field.illustrations.length,at=field.achievements.length,md=field.illustrations.filter(n=>monsters[key(sourceFieldOf(n,field.name),illustrationName(n))]).length,ad=field.achievements.filter(a=>achievements[achKey(sourceFieldOf(a,field.name),a)]).length;return{mt,at,md,ad,total:mt+at,done:md+ad}}
  function renderMonsterSection(field){
    const done=field.illustrations.filter(entry=>monsters[key(sourceFieldOf(entry,field.name),illustrationName(entry))]).length;
    if(!field.illustrations.length)return "";
    const rows=field.illustrations.map(entry=>{
      const n=illustrationName(entry),label=illustrationLabel(entry),sf=sourceFieldOf(entry,field.name),k=key(sf,n),checked=!!monsters[k],stats=illustrationStats(entry),notes=String(entry?.notes||"").trim();
      return `<label class="monster-illustration-row${checked?" completed":""}"><input class="monster-check" type="checkbox" data-type="monsters" data-field="${esc(field.name)}" data-storage-field="${esc(sf)}" data-name="${esc(n)}" ${checked?"checked":""} aria-label="Mark ${esc(n)} illustration as completed"><span class="monster-entry-copy"><span class="monster-entry-label">${esc(label)}</span>${stats.length?`<span class="monster-entry-stats"${notes?` title="${esc(notes)}"`:""}>${stats.map(esc).join(" · ")}</span>`:""}</span></label>`;
    }).join("");
    return `<section class="monster-illustration-section"><div class="monster-illustration-head"><strong>Monster Illustration</strong><span class="monster-head-actions"><label class="monster-select-all" title="Select or clear all Monster Illustrations for ${esc(field.name)}"><input class="monster-select-all-check" type="checkbox" data-field="${esc(field.name)}" ${done===field.illustrations.length?"checked":""} aria-label="Select all Monster Illustrations for ${esc(field.name)}"><span>All</span></label><span class="monster-progress">Done ${done}/${field.illustrations.length}</span></span></div><div class="monster-illustration-list">${rows}</div></section>`;
  }
  function renderAchievementSection(field){
    const list=field.achievements||[];
    if(!list.length)return "";
    const done=list.filter(a=>achievements[achKey(sourceFieldOf(a,field.name),a)]).length;
    const rows=list.map(a=>{
      const k=achKey(sourceFieldOf(a,field.name),a),checked=!!achievements[k];
      const notes=String(a.notes||"").trim();
      return `<label class="dungeon-achievement-row${checked?" completed":""}" data-field-achievement-key="${esc(k)}">
        <input class="achievement-check field-achievement-check" type="checkbox" data-field="${esc(field.name)}" ${checked?"checked":""} aria-label="Mark ${esc(a.name)} achievement as completed">
        <span class="dungeon-achievement-copy">
          <span class="dungeon-achievement-name">${esc(a.name)} <span class="dungeon-achievement-via">(via ${esc(a.category||"Explore")})</span></span>
          <span class="dungeon-achievement-objective"><strong>Objective:</strong> ${esc(a.objective||"—")}</span>
          ${notes?`<span class="dungeon-achievement-notes"><strong>Notes:</strong> ${esc(notes)}</span>`:""}
          ${a.source&&/^https:\/\/(latale\.info|latale\.wiki\.gg)\//.test(a.source)?`<span class="dungeon-achievement-notes"><a href="${esc(a.source)}" target="_blank" rel="noopener noreferrer">Guide source ↗</a></span>`:""}
        </span>
        ${a.points?`<span class="dungeon-achievement-points">${esc(a.points)} pts</span>`:""}
      </label>`;
    }).join("");
    return `<section class="dungeon-achievement-section field-achievement-section">
      <div class="dungeon-achievement-head">
        <div class="dungeon-achievement-title"><span class="dungeon-achievement-heading">Achievement</span><span class="achievement-count">${list.length}</span></div>
        <span class="dungeon-achievement-progress">Done ${done}/${list.length}</span>
      </div>
      <div class="dungeon-achievement-list">${rows}</div>
    </section>`;
  }
  function render(){
    const q=$("field-search").value.toLowerCase().trim();
    const regions=selectedRegions();
    const completionStatus=$("field-completion-status")?.value||"all";
    const selectedMonsterLevels=selectedFieldMonsterLevels();
    const selectedMonsterStats=selectedFieldMonsterStats();
    const visible=entries.filter(f=>{
      const region=regionFor(f.name,f.region);
      if(!regions.has("all")&&!regions.has(region)) return false;
      if(!fieldMatchesMonsterFilters(f,selectedMonsterLevels,selectedMonsterStats)) return false;
      if(completionStatus!=="all"){const s=stats(f),complete=s.total===0||s.done===s.total;if(completionStatus==="complete"&&!complete)return false;if(completionStatus==="incomplete"&&complete)return false;}
      return !q||[f.name,...(f.aliases||[]),...f.illustrations.flatMap(x=>[illustrationName(x),illustrationGroup(x)]),...f.achievements.flatMap(a=>[a.name,a.objective,a.notes])].join(" ").toLowerCase().includes(q);
    });
    $("result-count").textContent=`${visible.length} field${visible.length===1?"":"s"}`;
    const grouped=new Map(REGION_ORDER.map(r=>[r,[]]));
    visible.forEach(f=>grouped.get(regionFor(f.name,f.region)).push(f));
    $("field-grid").innerHTML=REGION_ORDER.map(region=>{
      const fields=grouped.get(region)||[];
      if(!fields.length)return "";
      const regionTotal=fields.reduce((a,f)=>a+stats(f).total,0), regionDone=fields.reduce((a,f)=>a+stats(f).done,0);
      const isCollapsed=!q&&collapsedRegions.has(region);
      const cards=fields.map(f=>{
        const s=stats(f),pct=s.total?Math.round(s.done/s.total*100):100,is=expanded.has(f.name);
        const overall=`<div class="dungeon-overall-progress"><span><strong>Overall Progress</strong></span><span class="overall-progress-track" aria-hidden="true"><i style="width:${pct}%"></i></span><span class="overall-progress-count"><strong>Done</strong> ${s.done}/${s.total}</span></div>`;
        const details=`<div class="field-card-body">${renderMonsterSection(f)}${renderAchievementSection(f)}</div>`;
        return `<article class="field-card ${is?"expanded":""}" data-field-card="${esc(f.name)}"><button class="field-card-head" type="button" data-toggle-field="${esc(f.name)}" aria-expanded="${is}"><span class="field-card-title-wrap"><span class="field-card-title">${esc(f.name)}</span><span class="field-card-submeta">${s.mt} illustration${s.mt===1?"":"s"} · ${s.at} achievement${s.at===1?"":"s"}</span></span><span class="collapse-chevron" aria-hidden="true">▼</span></button>${overall}${details}</article>`;
      }).join("");
      return `<section class="field-region ${isCollapsed?"collapsed":""}" data-region="${esc(region)}"><button class="field-region-head" type="button" data-toggle-region="${esc(region)}" aria-expanded="${!isCollapsed}"><span><strong>${esc(region)}</strong><small>${fields.length} field${fields.length===1?"":"s"}</small></span><span class="field-region-progress">${regionDone}/${regionTotal} done <b>${isCollapsed?"▸":"▾"}</b></span></button><div class="field-region-grid">${cards}</div></section>`;
    }).join("");
    $("field-empty-state").classList.toggle("hidden",visible.length>0);
    $("field-sync-note").classList.toggle("hidden",entries.length>0);
    updateProgress();
  }
  $("field-grid").addEventListener("click",e=>{const r=e.target.closest("[data-toggle-region]");if(r){const n=r.dataset.toggleRegion;collapsedRegions.has(n)?collapsedRegions.delete(n):collapsedRegions.add(n);render();return;}const b=e.target.closest("[data-toggle-field]");if(!b)return;const n=b.dataset.toggleField;expanded.has(n)?expanded.delete(n):expanded.add(n);render()});
  $("field-grid").addEventListener("change",e=>{const all=e.target.closest('.monster-select-all-check[data-field]');if(all){const field=entries.find(f=>f.name===all.dataset.field);if(!field)return;field.illustrations.forEach(entry=>{const k=key(sourceFieldOf(entry,field.name),illustrationName(entry));if(all.checked)monsters[k]=true;else delete monsters[k];});save();render();return;}const a=e.target.closest('.field-achievement-check');if(a){const row=a.closest("[data-field-achievement-key]"),k=row?.dataset.fieldAchievementKey;if(!k)return;if(a.checked)achievements[k]=true;else delete achievements[k];save();render();return;}const i=e.target.closest('input[type="checkbox"][data-field]');if(!i)return;const state=monsters;const storageField=i.dataset.storageField||i.dataset.field;state[key(storageField,i.dataset.name)]=i.checked;if(!i.checked)delete state[key(storageField,i.dataset.name)];save();render()});
  if(allRegionBox) allRegionBox.addEventListener("change",()=>{
    if(allRegionBox.checked) regionBoxes.forEach(box=>{box.checked=false;});
    else if(!regionBoxes.some(box=>box.checked)) allRegionBox.checked=true;
    render();
  });
  regionBoxes.forEach(box=>box.addEventListener("change",()=>{
    if(box.checked&&allRegionBox) allRegionBox.checked=false;
    if(!regionBoxes.some(item=>item.checked)&&allRegionBox) allRegionBox.checked=true;
    render();
  }));
  fieldMonsterLevelFilterToggle?.addEventListener("click",()=>{const open=fieldMonsterLevelFilterToggle.getAttribute("aria-expanded")!=="true";setFieldMonsterStatPopoverOpen(false);setFieldMonsterLevelPopoverOpen(open)});
  fieldMonsterLevelBoxes.forEach(box=>box.addEventListener("change",()=>{updateFieldMonsterLevelFilterLabel();render()}));
  fieldMonsterLevelFilterClear?.addEventListener("click",()=>{fieldMonsterLevelBoxes.forEach(box=>{box.checked=false});updateFieldMonsterLevelFilterLabel();render()});
  document.addEventListener("click",event=>{if(fieldMonsterLevelFilterPopover&&!fieldMonsterLevelFilterPopover.classList.contains("hidden")&&!event.target.closest("#field-monster-level-filter-wrap"))setFieldMonsterLevelPopoverOpen(false)});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&fieldMonsterLevelFilterToggle?.getAttribute("aria-expanded")==="true"){setFieldMonsterLevelPopoverOpen(false);fieldMonsterLevelFilterToggle.focus()}});
  fieldMonsterStatFilterToggle?.addEventListener("click",()=>{const open=fieldMonsterStatFilterToggle.getAttribute("aria-expanded")!=="true";setFieldMonsterLevelPopoverOpen(false);setFieldMonsterStatPopoverOpen(open)});
  fieldMonsterStatBoxes.forEach(box=>box.addEventListener("change",()=>{updateFieldMonsterStatFilterLabel();render()}));
  fieldMonsterStatFilterClear?.addEventListener("click",()=>{fieldMonsterStatBoxes.forEach(box=>{box.checked=false});updateFieldMonsterStatFilterLabel();render()});
  document.addEventListener("click",event=>{if(fieldMonsterStatFilterPopover&&!fieldMonsterStatFilterPopover.classList.contains("hidden")&&!event.target.closest("#field-monster-stat-filter-wrap"))setFieldMonsterStatPopoverOpen(false)});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&fieldMonsterStatFilterToggle?.getAttribute("aria-expanded")==="true"){setFieldMonsterStatPopoverOpen(false);fieldMonsterStatFilterToggle.focus()}});
  $("field-search").addEventListener("input",render);
  $("field-completion-status")?.addEventListener("change",render);
  $("reset-field-filter").addEventListener("click",()=>{$("field-search").value="";if($("field-completion-status"))$("field-completion-status").value="all";chooseAllRegions();fieldMonsterLevelBoxes.forEach(box=>{box.checked=false});updateFieldMonsterLevelFilterLabel();setFieldMonsterLevelPopoverOpen(false);fieldMonsterStatBoxes.forEach(box=>{box.checked=false});updateFieldMonsterStatFilterLabel();setFieldMonsterStatPopoverOpen(false);render()});
  $("expand-all-fields").addEventListener("click",()=>{const all=expanded.size===entries.length;expanded.clear();if(!all)entries.forEach(f=>expanded.add(f.name));render()});
  function updateProgress(){
    const allM=entries.flatMap(f=>f.illustrations.map(entry=>key(sourceFieldOf(entry,f.name),illustrationName(entry))));
    const md=allM.filter(k=>monsters[k]).length;
    $("field-monster-total").textContent=`${md}/${allM.length} complete · ${allM.length-md} left`;
  }
  const panel=$("field-progress-panel"),toggle=$("field-progress-toggle"),img=$("field-progress-toggle-image");toggle?.addEventListener("click",()=>{const open=panel.classList.toggle("hidden")===false;toggle.setAttribute("aria-expanded",String(open));if(img)img.src=open?img.dataset.openSrc:img.dataset.closedSrc;updateProgress()});
  $("clear-field-monsters")?.addEventListener("click",()=>{if(!confirm("Clear all saved Field Monster Illustration progress in this browser?"))return;localStorage.removeItem(MONSTER_KEY);Object.keys(monsters).forEach(k=>delete monsters[k]);render()});
  render();

})();