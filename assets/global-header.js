(()=>{
  // Treat Fields / Dungeons / Titles as the three primary tracker tabs.
  // They remain real URLs for refresh/back-button reliability, while same-origin
  // cross-document view transitions and prefetching make switching feel tab-like.
  const trackerTabFiles=new Set(["fields.html","dungeons.html","titles.html"]);
  const trackerTabLinks=[...document.querySelectorAll(".site-nav-link")].filter((link)=>{
    try{
      const url=new URL(link.href,location.href);
      return url.origin===location.origin && trackerTabFiles.has(url.pathname.split("/").pop());
    }catch{return false;}
  });
  const nav=trackerTabLinks[0]?.closest(".site-nav");
  if(nav) nav.setAttribute("role","tablist");
  trackerTabLinks.forEach((link)=>{
    link.classList.add("tracker-tab-link");
    link.setAttribute("role","tab");
    link.setAttribute("aria-selected",link.classList.contains("active")?"true":"false");
    const url=new URL(link.href,location.href);
    if(url.pathname!==location.pathname){
      const prefetch=document.createElement("link");
      prefetch.rel="prefetch";
      prefetch.href=url.href;
      document.head.appendChild(prefetch);
    }
  });

  // Extra tools menu lives with the utility actions, separate from the
  // Illustration Book's primary navigation.
  const topbarActions=document.querySelector(".topbar-actions");
  const themeButton=document.getElementById("theme-toggle");
  if(topbarActions && !document.getElementById("extra-tools-toggle")){
    const wrap=document.createElement("div");
    wrap.className="extra-tools-menu";
    wrap.innerHTML=`
      <button id="extra-tools-toggle" class="extra-tools-toggle" type="button" aria-label="Extra tools" title="Extra tools" aria-haspopup="menu" aria-expanded="false">
        <span aria-hidden="true">+</span><span class="extra-tools-chevron" aria-hidden="true">▾</span>
      </button>
      <div id="extra-tools-dropdown" class="extra-tools-dropdown hidden" role="menu" aria-label="Extra tools">
        <div class="extra-tools-heading">Extra Tools</div>
        <a class="extra-tools-item" href="fields.html" role="menuitem">
          <span class="extra-tools-item-copy"><strong>Latale Fanmade Illustration Book</strong><small>Fields, dungeons & titles</small></span>
        </a>
        <a class="extra-tools-item" href="item-upgrade.html" role="menuitem">
          <span class="extra-tools-item-copy"><strong>Item Upgrade Tracker</strong><small>Upgrade chains & material costs</small></span>
        </a>
        <a class="extra-tools-item" href="adventure-map.html" role="menuitem">
          <span class="extra-tools-item-copy"><strong>Adventure Map</strong><small>Adventure board viewer</small></span>
        </a>
      </div>`;
    if(themeButton?.parentElement===topbarActions) themeButton.insertAdjacentElement("afterend",wrap);
    else topbarActions.appendChild(wrap);

    const exToggle=wrap.querySelector("#extra-tools-toggle");
    const exDropdown=wrap.querySelector("#extra-tools-dropdown");
    const closeExtraMenu=()=>{
      exDropdown.classList.add("hidden");
      exToggle.setAttribute("aria-expanded","false");
    };
    const openExtraMenu=()=>{
      exDropdown.classList.remove("hidden");
      exToggle.setAttribute("aria-expanded","true");
    };
    exToggle.addEventListener("click",(event)=>{
      event.stopPropagation();
      exDropdown.classList.contains("hidden") ? openExtraMenu() : closeExtraMenu();
    });
    document.addEventListener("click",(event)=>{
      if(!wrap.contains(event.target)) closeExtraMenu();
    });
    document.addEventListener("keydown",(event)=>{
      if(event.key==="Escape" && !exDropdown.classList.contains("hidden")){
        closeExtraMenu();
        exToggle.focus();
      }
    });
  }
})();
