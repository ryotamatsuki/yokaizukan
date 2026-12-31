(() => {
  const DATA_PATHS = {
    legends: "public/data/legends.json",
    articles: "public/data/articles.json",
    locations: "public/data/locations.json",
    courses: "public/data/courses.json",
    sources: "public/data/sources.json",
    evidence: "public/data/evidence_check_table.json",
    research: "public/data/ehime_research_v2.json"
  };

  // Phase 0: immutable record identities from the fixed 11-article release.
  // Never derive these from a submitted candidate or mutable manifest.
  const CORE_RECORDS = {
    "legends": [
      [
        "uwajima_ushioni_cluster",
        "0c279e487327092bfc461d29374f632c512e79becea7e240c7bdca249e087d74"
      ],
      [
        "matsuyama_tanuki_cluster",
        "417556f04ebbabbdfeacb3e411e0fef2e9fbf43e735c49aad75df98486c18717"
      ],
      [
        "iyo_basan_cluster",
        "c377ec664adf3eae3d4e1d101e59b41f673308bba0e3bfc3a516675405d44b6a"
      ],
      [
        "ishizuchi_tengu_cluster",
        "b87de1d31bde6c8ae512e003e11f232992bb6bde4988666b8c0a9f7a913babe5"
      ],
      [
        "dogo_myth_cluster",
        "ef24ce87392b54f3149c701d09bfd50beb61b5629268a5dabb7c36d845ac35df"
      ],
      [
        "ishiteji_emon_saburo_cluster",
        "294c3c3333de95b5f89473ccfe77eb9e080ea7db726e91d8b276f0042c5bb8e1"
      ],
      [
        "uwakai_sea_mystery_cluster",
        "b20adc2351f7fbc4c3b79547c35e26f7166cb54db952922c1593e1345b548bc3"
      ],
      [
        "kihoku_oni_cluster",
        "1c69d9ac7837d0e2889ec7f28ef5bfaa915a145c81edf623598f6328bb507fba"
      ],
      [
        "yosuzume",
        "816518748ff8797f7ab2dbe850c10e217f19ac9ee7eb34a431c7d9dcb6818f3f"
      ],
      [
        "nobiagari",
        "ae62f4fdc6458d26488ca6a81e44d088d7449c7cdaf329c7ef4a118688c146dd"
      ],
      [
        "kane_no_kami_no_hi",
        "9496f8276bb8209b5b4b8eb4101ee95f965068474977f240622573c3823b34c4"
      ]
    ],
    "articles": [
      [
        "uwajima_ushioni_cluster",
        "5b09b4fcbd6336347efd3b2d4d4d62e16c4129b350501696d7e7e803779c3fb6"
      ],
      [
        "matsuyama_tanuki_cluster",
        "88218ffa2134ea1f72f22ddaf04c2c0b0b82bea5377e5fab9751732cd646a607"
      ],
      [
        "iyo_basan_cluster",
        "85b081f51f5f6f8cd29f9eeea164fa1bf6abd71d8bbe3343142c6cee38700b68"
      ],
      [
        "ishizuchi_tengu_cluster",
        "acb89f540c567c0be7ec89d068853373c030c44b5d951394e99d62ae2f87aa87"
      ],
      [
        "dogo_myth_cluster",
        "cd1ebafe0c73e2cc1933e53c99f101c512f37ea89b1ae1f817540ea8cc2bd6de"
      ],
      [
        "ishiteji_emon_saburo_cluster",
        "5db3910350fae11d5184cca5e87bf1205a249f2972980375e3817a988f698c22"
      ],
      [
        "uwakai_sea_mystery_cluster",
        "e6edbb74d99e3cfe1f3366af14df6e5a386a4e4aabc3cba6a7a71a454e2dc7d5"
      ],
      [
        "kihoku_oni_cluster",
        "57a650840942080975497e9d270df17ee09a652e993d42cb7970caedd8503ecf"
      ],
      [
        "yosuzume",
        "78368626d89fbae570fc2c5db1136f7b1baa1f052637bb6063c46e8913f995d2"
      ],
      [
        "nobiagari",
        "2d0606ea597a654b3930153ba91023493d23339afdddf75ddf6f15836ca0ecb6"
      ],
      [
        "kane_no_kami_no_hi",
        "6501c7651510795f74a6637d5d8f1d54567af87a5da78a39ce9f0737558a70de"
      ]
    ],
    "locations": [
      [
        "uwajima",
        "bfad5d345f2e6a01dc31f01d0f19b1d65fe487942fe01e28ddc624165bda665c"
      ],
      [
        "matsuyama_castle",
        "888f8dd6a5dbddf410692379d3ffd9c19d37110b41d5e38e36625889ba74a78c"
      ],
      [
        "iyo_general",
        "6291e3d92b45b66586d668f6e8a1993bfbc0719e71220618c93ea71606278d1e"
      ],
      [
        "ishizuchi",
        "3d4c85a89309997d97eb50f3133aa84122224dd3ee90dac6b4e25e0098febc65"
      ],
      [
        "dogo_onsen",
        "e20106325ccf85c99df0f19779d06198cec95713cf7fe88100eaf432dce4a4ad"
      ],
      [
        "ishiteji",
        "cc8366f21bf7ee70e32178f04eb69c92797c301c4de00132ce8ce8a86abcca7e"
      ],
      [
        "uwakai",
        "024968ccdb25cd924aaef9df3ff1b7ea2510477472ad6bbe7aaa7de486a1a510"
      ],
      [
        "kihoku",
        "21cbeb6bda6632327fcaac332639a0bf886ab8b24c669f752ab01539a68ef075"
      ],
      [
        "minamiuwa_ainan",
        "f64af0c74a1ef33e6adaaea1bcead1d7a3a7900c28f4e0a6fdad63f6eccd8e3d"
      ],
      [
        "kitauwa_nanyo",
        "ecd1387ce4c25eb7b3271b8bac390dd572033794ebca3bf999300c00b8e28a2a"
      ],
      [
        "nuwa_island",
        "76ff53b82d23236134ed20cf6f47d0c606f5c26a4ffa7f672c2d7fe1a7585d24"
      ]
    ],
    "courses": [
      [
        "nanyo_ushioni_course",
        "8f0598a280af0bf60935d9f7c503f7d95ef789d481a2a0e09ee4b5e984eac971"
      ],
      [
        "matsuyama_tanuki_course",
        "f3288c1e2cd38262a5439775821020769e8566d1cbd2071e08ea90f8027f57ce"
      ],
      [
        "iyo_mystery_course",
        "75a7895e2441b25a2b5b76a63d7bd632e43aafda256319b9ce770a40183b4268"
      ],
      [
        "ishizuchi_tengu_course",
        "82c801bd8175fa613d5d0ad6cf7cf2802093ff00ce7948883dca116b51977009"
      ],
      [
        "dogo_mystery_course",
        "d40277ceec03b130e9f7427721dfeb00b8a23eddf75540203e6d94c26fa2538e"
      ]
    ],
    "sources": [
      [
        "SRC_UWAJIMA_CITY_2026",
        "b5e69e786e14d9a9637dfae0cd558a419e0c65c11e0af1db5a873f1fac3678bb"
      ],
      [
        "SRC_IYO_MINZOKU_0200004",
        "0e8351416e9ea6d547f1dd05cddaa32198fa65509a426c97d278833dbed124ce"
      ],
      [
        "SRC_IYO_MINZOKU_0200265",
        "023f57b8bb43417ed72fe1944641b5c617b0f95ba2e34f16e40ef8a77f53253d"
      ],
      [
        "SRC_NDL_TANUKI_REFERENCE",
        "c18b6bfda83979e0826cc79ba6f7aa907b6604ec12fa149a09af14ab44aa1078"
      ],
      [
        "SRC_MATSUYAMA_TANUKI_OFFICIAL",
        "48ee9ca23ab93a4abf008bf8e596f3bbe3daa41e7f52dd88f9428975913e74bd"
      ],
      [
        "SRC_EHON_HYAKU_MONOGATARI_1841",
        "1ae515cd8e26b05cc5f272d2ce562ba8288bb61d5cde5336af98e0511744ea6f"
      ],
      [
        "SRC_ASHINAKA_116_TENGU",
        "a4bb854b16c54a41ccdb04e583603d8e25e5709e1bdca03ef6e3555810f3bfa0"
      ],
      [
        "SRC_ISHIZUCHI_OFFICIAL",
        "c325c8c29aefc861429c32acb70a4a797ca474fa2c7ff0df64eb389eec8e5c36"
      ],
      [
        "SRC_YOYOGUN_GORIGENSHU_1710",
        "6291c67895f6abc163649eb6cf3e74f72efacccd4dd71c2438ddff325df80abc"
      ],
      [
        "SRC_IYOKOKU_FUDOKI_DOGO",
        "09b8931dfdbefe0a5770d355a3812cf287f340fcd66a4e3a8e55ee9cc864568b"
      ],
      [
        "SRC_DOGO_OFFICIAL",
        "3e400648a62e2db45a17c02b313069ce7aee86dfca56085f1d7d960a805c3914"
      ],
      [
        "SRC_EMON_SABURO_REFERENCE",
        "d4d8155f0ec93a94dbf2068845cdcbb256aa8ee0b6112a92ec93d58aee5f2f49"
      ],
      [
        "SRC_EHIME_PREF_FOLKLORE_1983",
        "7f69dfa8508016a1df185b0d66a57c2b38c8b1ce427b10183f2f5f807c87fb8c"
      ],
      [
        "SRC_IYO_MINZOKU_0200237",
        "91fdeb995dfb400cf4284cafc7fd1ad1eedf9be2453bdbe33e1cca3e92fbfe65"
      ],
      [
        "SRC_KIHOKU_ONI_LEGEND",
        "6b72f343910af1bd946bbe26ddb7728cc213720c6a67bb77465b6ccaab9da780"
      ],
      [
        "SRC_YOSUZUME_1100055",
        "dc85a6d8e05d57c4543e44f84626f8dba805863fabb696df4e9ae54bb99df86e"
      ],
      [
        "SRC_NOBIAGARI_0200015",
        "6fed5af64396d756ad3b9fd74f136d04c75aa9422615cfc73582aa3d54999016"
      ],
      [
        "SRC_NOBIAGARI_0200232",
        "5d6bea7e4a13189060d797a3cf19fb987e406d04f05aa339a079ccf917db1fe2"
      ],
      [
        "SRC_SOGO_NIHON_MINZOKU_GOI_1955",
        "d136008ffa1507b0d5c75a4369c0b4c55b38226c67026947165c004e82f88115"
      ],
      [
        "SRC_ISHIZUCHI_SHAHO_765_HOKIBO",
        "160f19da1a9c800859e55fcbd07e68396475dba5bc4617362c51701332d2475d"
      ],
      [
        "SRC_JAC_ISHIZUCHI_HOKIBO",
        "9addf9bdb0c4ce69adb5bedc578c377ea6d51fae764a293f1b5037fb4e8cd1f4"
      ],
      [
        "SRC_TENGUKYO_MIYAKE_2023",
        "ab8fbbe7e79ca057049fd3267793434e92a3caac737e78d21f1a6d149c80db8f"
      ]
    ],
    "evidence": [
      [
        "uwajima_ushioni_cluster",
        "2c302c0db531655774c35a1cc817175270453ed772864b03d05522f1241d9499"
      ],
      [
        "matsuyama_tanuki_cluster",
        "686cdfb122eefa98eb30f39c786bd5cb47940fd1925221ef216554000e809572"
      ],
      [
        "iyo_basan_cluster",
        "ef89d817ec1fb21bec226384a373721b1172c84711b6a4cb042baa763a2ff68b"
      ],
      [
        "ishizuchi_tengu_cluster",
        "14fef68d894acbf55dc7d843653fa893b2d6b2e5357d4df587712834439fd061"
      ],
      [
        "dogo_myth_cluster",
        "744e402b073df49e719fc8be7c66f1e5b8a0dad5f21e497f53b020258ace4285"
      ],
      [
        "ishiteji_emon_saburo_cluster",
        "89e5f79bdd582e49d83167b16050d789726d9fc7948e92e3af5b5f68d0242b02"
      ],
      [
        "uwakai_sea_mystery_cluster",
        "b1b96dcae0296b42482b2c300aab63798b2879009b407cd037b6603fe934caed"
      ],
      [
        "kihoku_oni_cluster",
        "67a80e0d0e06ed186d85e074eec028bf6f18ed856458e5c1865142e2b8128449"
      ],
      [
        "yosuzume",
        "8f53bc60bdf05f9290281162d140972709b117a7411d6887436a59b3e322b78e"
      ],
      [
        "nobiagari",
        "0d76fbbaceeef18d1deff8d9ac47e0c9a46c21a057bfc870ea49781766abec60"
      ],
      [
        "kane_no_kami_no_hi",
        "5c3f865c5504d39e1696dad7d7645d58bba449b5d7cd3f9a868b54cfd41236a4"
      ]
    ],
    "research": [
      [
        "uwajima_ushioni_cluster",
        "0b25d4dbcfc0e4b22b979720129b5c729c1447b8886823a7d6a3265540ad1b5f"
      ],
      [
        "matsuyama_tanuki_cluster",
        "fe7982251d9d16bb0442c50961f7de405aef5eff2593670f818086608971c87f"
      ],
      [
        "iyo_basan_cluster",
        "a682460f7c3d1c2eb7731bda12813bf503ec4ef4da683478f5a64c801c52ad57"
      ],
      [
        "ishizuchi_tengu_cluster",
        "1d3831f3472349e505d37cbecb95a72f0957d7de436e0c75d35f763e3d912797"
      ],
      [
        "dogo_myth_cluster",
        "e264800edea018df9bc5264ced9622fb7b8e90b7db6e712036cfccf25edbf918"
      ],
      [
        "ishiteji_emon_saburo_cluster",
        "493cb72d8c8de7187262707f4a21087b51ac09547bb2c57c20f75417a0d66adf"
      ],
      [
        "uwakai_sea_mystery_cluster",
        "39ef584831c5947c29b7fc55f00875db9bb7cdb0c7547a4d4ad8f7f5459bf1ec"
      ],
      [
        "kihoku_oni_cluster",
        "f9a3f3f89c558f71044c5c9ec21de423bac5e6bd72c4f065601d35b890ef80c9"
      ],
      [
        "yosuzume",
        "d4396b440f4dff8cae9ba4973e6b2a600a87cf397c0d7c4d66be46a2900dce3e"
      ],
      [
        "nobiagari",
        "cb93fdd8f17ac00d0c779fd5c3cf465ef0446001fcd512b7426c8023d2c119b5"
      ],
      [
        "kane_no_kami_no_hi",
        "ad0c4a6fbfb449218ff8bbbb4ec9f76d164e4d69d4579513474ddbc9d4fbf6c1"
      ]
    ]
  };

  async function fixedCoreRows(kind, rows) {
    if (!globalThis.crypto?.subtle) throw new Error("安全なデータ確認にHTTPSまたはlocalhostが必要です。");
    const valid = [];
    for (const [id, expected] of CORE_RECORDS[kind]) {
      for (const row of normalizeArray(rows).filter(r => r && (r.id ?? r.legendId) === id)) {
        const bytes = new TextEncoder().encode(JSON.stringify(row));
        const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), b => b.toString(16).padStart(2,"0")).join("");
        if (hash === expected) { valid.push(row); break; }
      }
    }
    if (kind !== "research" && valid.length !== CORE_RECORDS[kind].length) throw new Error("既存図鑑のデータが確認できません。");
    return valid;
  }

  const STORAGE_KEY = "ehimeLegendNotebook";
  const IMAGE_NOTE = "この画像は伝承資料に残る原画ではありません。確認できる記録をもとに制作した図鑑用イメージです。";
  const TRADITION_LABELS = {
    festival_tradition: "祭礼に受け継がれた伝承",
    literary_legend: "読み物・講談として広まった伝説",
    early_modern_yokai_book: "江戸時代の妖怪本",
    folklore_collection: "地域で採集された伝承",
    myth_or_local_text: "古い地誌・神話に残る話",
    temple_legend: "寺院縁起に残る伝説",
    calendar_custom: "年中行事と神の来訪"
  };
  const GENERATED_MAP_IMAGE = "public/assets/ehime/generated/ehime_generated_map.png";
  const MAP_BOUNDS = {
    west: 132.0,
    east: 133.35,
    north: 34.35,
    south: 32.85
  };
  const MARKER_LABEL_OFFSETS = {
    matsuyama_tanuki_cluster: { x: -116, y: -76 },
    dogo_myth_cluster: { x: 134, y: -96 },
    ishiteji_emon_saburo_cluster: { x: -120, y: 108 },
    iyo_basan_cluster: { x: -292, y: -34 },
    ishizuchi_tengu_cluster: { x: 132, y: -28 },
    uwajima_ushioni_cluster: { x: 126, y: -64 },
    kihoku_oni_cluster: { x: -154, y: -150 },
    uwakai_sea_mystery_cluster: { x: -76, y: 82 }
  };

  const state = {
    legends: [],
    articles: [],
    locations: [],
    courses: [],
    sources: [],
    evidence: [],
    research: [],
    currentView: "home",
    filteredLegends: []
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  document.addEventListener("DOMContentLoaded", init);

  async function init() {
    registerStaticEvents();

    try {
      await loadAllData();
      cleanNotebookIds();
      state.filteredLegends = [...state.legends];
      populateFilters();
      renderAll();
    } catch (error) {
      showLoadError(error);
    }
  }

  async function loadJson(path) {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error(`${path} を読み込めませんでした。`);
    }
    return response.json();
  }

  async function loadOptionalJson(path) {
    try {
      return await loadJson(path);
    } catch (error) {
      console.warn(`${path} の読み込みをスキップしました。`, error);
      return null;
    }
  }

  async function loadAllData() {
    const [legendsData, articlesData, locationsData, coursesData, sourcesData, evidenceData, researchData] = await Promise.all([
      loadJson(DATA_PATHS.legends),
      loadJson(DATA_PATHS.articles),
      loadJson(DATA_PATHS.locations),
      loadJson(DATA_PATHS.courses),
      loadJson(DATA_PATHS.sources),
      loadJson(DATA_PATHS.evidence),
      loadOptionalJson(DATA_PATHS.research)
    ]);

    // Validate every collection before assigning any state. Append-only injection
    // is discarded; a damaged protected record never becomes visible.
    const verified = await Promise.all([
      fixedCoreRows("legends", legendsData.legends), fixedCoreRows("articles", articlesData.articles),
      fixedCoreRows("locations", locationsData.locations), fixedCoreRows("courses", coursesData.courses),
      fixedCoreRows("sources", sourcesData.sources), fixedCoreRows("evidence", evidenceData.legendEvidence),
      fixedCoreRows("research", researchData?.items)
    ]);
    [legendsData.legends, articlesData.articles, locationsData.locations, coursesData.courses, sourcesData.sources, evidenceData.legendEvidence] = verified;
    if (researchData) researchData.items = verified[6];
    state.legends = normalizeArray(legendsData.legends).filter((legend) => legend.displayInList !== false);
    state.articles = normalizeArray(articlesData.articles);
    state.locations = normalizeArray(locationsData.locations);
    state.courses = normalizeArray(coursesData.courses);
    state.sources = normalizeArray(sourcesData.sources);
    state.evidence = normalizeArray(evidenceData.legendEvidence);
    state.research = normalizeArray(researchData?.items);
  }

  function normalizeArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function registerStaticEvents() {
    $$("[data-target-view]").forEach((button) => {
      button.addEventListener("click", () => setView(button.dataset.targetView));
    });

    $("#ehimeSearch")?.addEventListener("input", applyFilters);
    $("#ehimeRegion")?.addEventListener("change", applyFilters);
    $("#ehimeEvidence")?.addEventListener("change", applyFilters);
    $("#ehimeReset")?.addEventListener("click", resetFilters);
    window.addEventListener("resize", () => {
      if (state.currentView === "map") {
        renderMap();
      }
    });

    $$("[data-close-detail]").forEach((button) => {
      button.addEventListener("click", closeDetail);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeDetail();
      }
    });
  }

  function renderAll() {
    renderDashboard();
    renderHome();
    renderMap();
    renderLegendGrid();
    renderCourses();
    renderNotebook();
    renderQuiz();
    renderSources();
  }

  function renderDashboard() {
    setText("#legendCount", state.legends.length);
    setText("#sourceCount", state.sources.length);
    setText("#readCount", getValidNotebookIds().length);
  }

  function renderHome() {
    const target = $("#todayLegend");
    if (!target || state.legends.length === 0) return;

    const todayIndex = getDayIndex() % state.legends.length;
    const legend = state.legends[todayIndex];
    target.innerHTML = `
      <article class="today-card">
        ${imageHtml(legend.imagePath, `${legend.name}の図鑑イラスト`)}
        <div>
          <p class="ehime-kicker">今日の伝承</p>
          <h3>${escapeHtml(legend.name)}</h3>
          <div class="badge-row">
            ${badge(legend.region, "green")}
            ${badge(legend.evidenceLabel || `確認度 ${legend.evidenceLevel}`, "rust")}
            ${badge(legend.scaryLabel || "")}
          </div>
          <p>${escapeHtml(legend.childDescription || legend.shortDescription || "")}</p>
          <div class="card-actions">
            <button type="button" data-open-detail="${escapeHtml(legend.id)}">もっと詳しく</button>
            <button type="button" class="secondary" data-notebook="${escapeHtml(legend.id)}">手帳に記録</button>
          </div>
        </div>
      </article>
    `;
    bindDynamicActions(target);
  }

  function renderMap() {
    // In geographic calibration mode ehime-map-debug.js owns both map and list.
    // Do not replace its already rendered SVG during data load, navigation or resize.
    if (document.documentElement.classList.contains("ehime-map-debug-mode")) return;

    const map = $("#ehimeMap");
    const list = $("#mapLegendList");
    if (!map || !list) return;

    map.innerHTML = "";
    list.innerHTML = "";
    map.setAttribute("aria-label", "生成背景地図で見る愛媛県のふしぎマップ");
    const markerLayer = renderGeneratedMap(map);

    const placements = getMapMarkerPlacements(state.legends);

    state.legends.forEach((legend) => {
      const location = findLocation(legend.locationId);
      const marker = document.createElement("button");
      marker.type = "button";
      marker.className = "map-marker";
      positionMapMarker(marker, location, placements.get(legend.id));
      marker.textContent = legend.name.replace("と", "と ");
      marker.addEventListener("click", () => openDetail(legend.id));
      markerLayer.appendChild(marker);

      const item = document.createElement("button");
      item.type = "button";
      item.innerHTML = `<strong>${escapeHtml(legend.name)}</strong><span>${escapeHtml(location?.summary || legend.municipality || "")}</span>`;
      item.addEventListener("click", () => openDetail(legend.id));
      list.appendChild(item);
    });
  }

  function renderGeneratedMap(map) {
    const image = document.createElement("img");
    image.className = "generated-map-image";
    image.src = GENERATED_MAP_IMAGE;
    image.alt = "";
    image.decoding = "async";
    image.setAttribute("aria-hidden", "true");

    const markerLayer = document.createElement("div");
    markerLayer.className = "generated-map-marker-layer";

    const note = document.createElement("p");
    note.className = "generated-map-note";
    note.textContent = "AI生成背景地図";

    map.append(image, markerLayer, note);
    return markerLayer;
  }

  function positionMapMarker(marker, location, placement) {
    if (placement) {
      marker.style.left = `${placement.x}%`;
      marker.style.top = `${placement.y}%`;
      marker.style.setProperty("--marker-label-x", `${placement.labelX}px`);
      marker.style.setProperty("--marker-label-y", `${placement.labelY}px`);
      return;
    }

    marker.style.left = `${location?.mapPosition?.x ?? 50}%`;
    marker.style.top = `${location?.mapPosition?.y ?? 50}%`;
  }

  function getMapMarkerPlacements(legends) {
    const placements = new Map();

    legends.forEach((legend) => {
      const location = findLocation(legend.locationId);
      if (!Number.isFinite(location?.lat) || !Number.isFinite(location?.lng)) {
        return;
      }

      const point = projectMapPosition(location.lng, location.lat);
      const offset = MARKER_LABEL_OFFSETS[legend.id] || { x: 0, y: 0 };
      placements.set(legend.id, {
        x: point.x,
        y: point.y,
        labelX: offset.x,
        labelY: offset.y
      });
    });

    return placements;
  }

  function projectMapPosition(lng, lat) {
    const x = (lng - MAP_BOUNDS.west) / (MAP_BOUNDS.east - MAP_BOUNDS.west) * 100;
    const y = (MAP_BOUNDS.north - lat) / (MAP_BOUNDS.north - MAP_BOUNDS.south) * 100;
    return {
      x: clamp(x, 2, 98),
      y: clamp(y, 4, 96)
    };
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function renderLegendGrid() {
    const grid = $("#legendGrid");
    if (!grid) return;

    setText("#resultCount", `${state.filteredLegends.length}件の伝承を表示しています。`);

    if (state.filteredLegends.length === 0) {
      grid.innerHTML = `<p class="empty-message">条件に合う伝承が見つかりませんでした。</p>`;
      return;
    }

    grid.innerHTML = state.filteredLegends.map((legend) => legendCardHtml(legend)).join("");
    bindDynamicActions(grid);
  }

  function legendCardHtml(legend) {
    return `
      <article class="legend-card">
        ${imageHtml(legend.imagePath, `${legend.name}の図鑑イラスト`)}
        <div class="legend-card__body">
          <h3>${escapeHtml(legend.name)}</h3>
          <p>${escapeHtml(legend.kana || "")}</p>
          <div class="badge-row">
            ${badge(legend.region, "green")}
            ${badge(legend.type)}
            ${badge(`確認度 ${legend.evidenceLevel}`, "rust")}
          </div>
          <p>${escapeHtml(legend.shortDescription || "")}</p>
          <div class="card-actions">
            <button type="button" data-open-detail="${escapeHtml(legend.id)}">もっと詳しく</button>
            <button type="button" class="secondary" data-notebook="${escapeHtml(legend.id)}">手帳に記録</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderCourses() {
    const grid = $("#courseGrid");
    if (!grid) return;

    grid.innerHTML = state.courses.map((course) => `
      <article class="course-card">
        <div class="badge-row">
          ${badge(course.region, "green")}
          ${badge(course.time, "rust")}
        </div>
        <h3>${escapeHtml(course.title)}</h3>
        <p>${escapeHtml(course.summary || "")}</p>
        <p>${escapeHtml(course.forKids || "")}</p>
        <div class="course-stops">
          ${normalizeArray(course.stops).map((stop) => `
            <button type="button" data-open-detail="${escapeHtml(stop.legendId)}">
              <strong>${escapeHtml(stop.title)}</strong><br>
              <span>${escapeHtml(stop.note || "")}</span>
            </button>
          `).join("")}
        </div>
      </article>
    `).join("");

    bindDynamicActions(grid);
  }

  function renderNotebook() {
    const list = $("#notebookList");
    if (!list) return;

    const ids = getValidNotebookIds();
    const legends = ids.map((id) => findLegend(id)).filter(Boolean);

    if (legends.length === 0) {
      list.innerHTML = `
        <article class="notebook-card">
          <h3>まだ記録はありません</h3>
          <p>図鑑カードや詳細画面から「手帳に記録」を押すと、読んだ伝承がここに残ります。</p>
        </article>
      `;
      return;
    }

    list.innerHTML = legends.map((legend) => `
      <article class="notebook-card">
        <h3>${escapeHtml(legend.name)}</h3>
        <div class="badge-row">${badge(legend.region, "green")}${badge(legend.type)}</div>
        <p>${escapeHtml(legend.shortDescription || "")}</p>
        <div class="card-actions">
          <button type="button" data-open-detail="${escapeHtml(legend.id)}">もう一度読む</button>
          <button type="button" class="secondary" data-remove-notebook="${escapeHtml(legend.id)}">記録を外す</button>
        </div>
      </article>
    `).join("");

    bindDynamicActions(list);
  }

  function renderQuiz() {
    const panel = $("#quizPanel");
    if (!panel) return;

    const quizItems = state.legends
      .flatMap((legend) => normalizeArray(legend.quiz).map((quiz) => ({ legend, quiz })));

    if (quizItems.length === 0) {
      panel.innerHTML = "<p>クイズは準備中です。</p>";
      return;
    }

    const index = getDayIndex() % quizItems.length;
    const item = quizItems[index];

    panel.innerHTML = `
      <div class="badge-row">${badge(item.legend.name, "green")}</div>
      <h3>${escapeHtml(item.quiz.question)}</h3>
      <div>
        ${normalizeArray(item.quiz.choices).map((choice) => `
          <button type="button" class="quiz-choice" data-answer="${escapeHtml(item.quiz.answer)}">${escapeHtml(choice)}</button>
        `).join("")}
      </div>
      <div id="quizFeedback" class="quiz-feedback" hidden></div>
    `;

    $$(".quiz-choice", panel).forEach((button) => {
      button.addEventListener("click", () => {
        const feedback = $("#quizFeedback");
        if (!feedback) return;
        const correct = button.textContent === button.dataset.answer;
        feedback.hidden = false;
        feedback.textContent = correct
          ? `正解です。${item.quiz.explanation || ""}`
          : `答えは「${item.quiz.answer}」です。${item.quiz.explanation || ""}`;
      });
    });
  }

  function renderSources() {
    const list = $("#sourceList");
    if (!list) return;

    list.innerHTML = state.sources.map((source) => `
      <article class="source-card">
        <div class="badge-row">${badge(source.type || "source", "green")}</div>
        <h3>${escapeHtml(source.title)}</h3>
        <p>${escapeHtml(source.organization || "")}</p>
        <p>${escapeHtml(source.note || "")}</p>
        <a href="${escapeAttribute(safeHttpURL(source.url) || "#")}" target="_blank" rel="noopener">資料を開く</a>
      </article>
    `).join("");
  }

  function openDetail(id) {
    const legend = findLegend(id);
    if (!legend) return;

    const article = findArticle(legend.articleId || legend.id);
    const location = findLocation(legend.locationId);
    const content = $("#detailContent");
    const modal = $("#legendModal");
    if (!content || !modal) return;

    addNotebook(id, false);

    content.innerHTML = `
      <div class="detail-layout">
        <aside class="detail-media">
          ${imageHtml(legend.imagePath, `${legend.name}の図鑑イラスト`)}
          <p class="generated-image-note">${escapeHtml(IMAGE_NOTE)}</p>
          <div class="badge-row">
            ${badge(legend.region, "green")}
            ${badge(TRADITION_LABELS[legend.traditionLayer] || legend.traditionLayer, "rust")}
            ${badge(legend.evidenceLabel || `確認度 ${legend.evidenceLevel}`, "rust")}
            ${badge(legend.scaryLabel || "")}
          </div>
          <p>${escapeHtml(location?.summary || "")}</p>
          <div class="card-actions">
            <button type="button" data-notebook="${escapeHtml(legend.id)}">手帳に記録</button>
          </div>
        </aside>
        <article>
          <header class="detail-title">
            <p>${escapeHtml(legend.kana || "")}</p>
            <h2 id="detailTitle">${escapeHtml(legend.name)}</h2>
          </header>
          <section class="detail-section">
            <h3>ひとことで</h3>
            <p>${escapeHtml(article?.lead || legend.shortDescription || "")}</p>
          </section>
          ${articleHtml(article)}
          ${recordInfoHtml(legend, location, article)}
          ${detailSourcesHtml(legend)}
        </article>
      </div>
    `;

    bindDynamicActions(content);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");

    const research = state.research.find((item) => item.id === id) || null;
    const evidence = state.evidence.find((item) => item.legendId === id) || null;
    document.dispatchEvent(new CustomEvent("ehime:detail-opened", {
      detail: {
        id,
        research,
        evidence,
        sources: state.sources,
        traditionLabel: TRADITION_LABELS[research?.traditionType || legend.traditionLayer] || legend.traditionType || ""
      }
    }));

    $(".legend-modal__close")?.focus();
    renderDashboard();
    renderNotebook();
  }

  function closeDetail() {
    const modal = $("#legendModal");
    const content = $("#detailContent");
    if (!modal) return;

    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (content) {
      content.innerHTML = "";
    }
  }

  function articleHtml(article) {
    if (!article) {
      return `<section class="detail-section"><p>詳しい記事は準備中です。</p></section>`;
    }

    return `
      ${normalizeArray(article.sections).map((section) => `
        <section class="detail-section">
          <h3>${escapeHtml(section.heading || "")}</h3>
          ${normalizeArray(section.body).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
        </section>
      `).join("")}
    `;
  }

  function recordInfoHtml(legend, location, article) {
    const sourceIds = [...new Set([
      ...normalizeArray(legend.sourceIds),
      ...normalizeArray(article?.sourceIds)
    ])];
    const sources = sourceIds.map(findSource).filter(Boolean);

    return `
      <section class="detail-section">
        <h3>記録情報</h3>
        ${location?.name ? `
          <dl class="record-location">
            <dt>伝承地・関係地</dt>
            <dd>${escapeHtml(location.name)}</dd>
          </dl>
        ` : ""}
        <div class="record-source-list">
          ${sources.map((source) => sourceRecordHtml(source)).join("")}
        </div>
      </section>
    `;
  }

  function sourceRecordHtml(source) {
    const rows = [
      ["資料名", source.title],
      ["記録者または編者", source.authorOrEditor],
      ["資料に記載された話者", source.informant],
      ["刊行年", source.publicationYear],
      ["刊行日", source.publicationDate],
      ["巻号", source.volumeIssue],
      ["ページ", source.pages],
      ["個別記録ID", source.recordId],
      ["資料種別", source.type],
      ["発行・公開機関", source.organization]
    ].filter(([, value]) => value !== null && value !== undefined && value !== "" && (!Array.isArray(value) || value.length));

    return `
      <article class="record-source-card">
        <h4>${escapeHtml(source.title || "記録資料")}</h4>
        <dl>
          ${rows.map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(Array.isArray(value) ? value.join("、") : String(value))}</dd>`).join("")}
        </dl>
        ${safeHttpURL(source.url) ? `<a href="${escapeAttribute(safeHttpURL(source.url))}" target="_blank" rel="noopener">資料を開く</a>` : ""}
      </article>
    `;
  }

  function detailSourcesHtml(legend) {
    const evidence = state.evidence.find((item) => item.legendId === legend.id);

    return `
      <section class="detail-section">
        <h3>確認メモ</h3>
        ${evidence ? `<p>確認度 ${escapeHtml(evidence.level)}</p>` : ""}
        ${evidence?.checked?.length ? `<h4>確認できたこと</h4><ul>${evidence.checked.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : ""}
        ${evidence?.needsFollowUp?.length ? `<h4>追加確認事項</h4><ul>${evidence.needsFollowUp.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : ""}
      </section>
    `;
  }

  function bindDynamicActions(root) {
    $$("[data-open-detail]", root).forEach((button) => {
      button.addEventListener("click", () => openDetail(button.dataset.openDetail));
    });

    $$("[data-notebook]", root).forEach((button) => {
      button.addEventListener("click", () => {
        addNotebook(button.dataset.notebook, true);
      });
    });

    $$("[data-remove-notebook]", root).forEach((button) => {
      button.addEventListener("click", () => {
        removeNotebook(button.dataset.removeNotebook);
      });
    });
  }

  function populateFilters() {
    const select = $("#ehimeRegion");
    if (!select) return;

    const regions = Array.from(new Set(state.legends.map((legend) => legend.region).filter(Boolean)));
    select.innerHTML = `<option value="">すべて</option>${regions.map((region) => `<option value="${escapeAttribute(region)}">${escapeHtml(region)}</option>`).join("")}`;
  }

  function applyFilters() {
    const keyword = ($("#ehimeSearch")?.value || "").trim().toLowerCase();
    const region = $("#ehimeRegion")?.value || "";
    const evidence = $("#ehimeEvidence")?.value || "";

    state.filteredLegends = state.legends.filter((legend) => {
      const haystack = [
        legend.name,
        legend.kana,
        legend.region,
        legend.municipality,
        legend.type,
        legend.traditionType,
        legend.shortDescription,
        legend.childDescription,
        ...normalizeArray(legend.areaTags)
      ].filter(Boolean).join(" ").toLowerCase();

      const matchesKeyword = keyword ? haystack.includes(keyword) : true;
      const matchesRegion = region ? legend.region === region : true;
      const matchesEvidence = evidence ? legend.evidenceLevel === evidence : true;

      return matchesKeyword && matchesRegion && matchesEvidence;
    });

    renderLegendGrid();
  }

  function resetFilters() {
    if ($("#ehimeSearch")) $("#ehimeSearch").value = "";
    if ($("#ehimeRegion")) $("#ehimeRegion").value = "";
    if ($("#ehimeEvidence")) $("#ehimeEvidence").value = "";
    state.filteredLegends = [...state.legends];
    renderLegendGrid();
  }

  function setView(view) {
    state.currentView = view || "home";

    $$("[data-ehime-view]").forEach((section) => {
      section.classList.toggle("is-active", section.dataset.ehimeView === state.currentView);
    });

    $$(".ehime-tabs [data-target-view]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.targetView === state.currentView);
    });

    if (state.currentView === "map") {
      requestAnimationFrame(renderMap);
    }

    $("#ehimeMain")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function getNotebook() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = JSON.parse(raw || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeNotebook(ids) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // localStorageが使えない場合でも表示は続ける。
    }
  }

  function getValidNotebookIds() {
    const validIds = new Set(state.legends.map((legend) => legend.id));
    return getNotebook().filter((id) => validIds.has(id));
  }

  function cleanNotebookIds() {
    const original = getNotebook();
    const cleaned = getValidNotebookIds();

    if (JSON.stringify(original) !== JSON.stringify(cleaned)) {
      writeNotebook(cleaned);
    }
  }

  function addNotebook(id, showMessage) {
    if (!findLegend(id)) return;
    const ids = getValidNotebookIds();
    if (!ids.includes(id)) {
      ids.unshift(id);
      writeNotebook(ids);
    }
    renderDashboard();
    renderNotebook();
    if (showMessage) {
      const legend = findLegend(id);
      window.alert(`${legend?.name || "伝承"}を探検手帳に記録しました。`);
    }
  }

  function removeNotebook(id) {
    const ids = getValidNotebookIds().filter((item) => item !== id);
    writeNotebook(ids);
    renderDashboard();
    renderNotebook();
  }

  function imageHtml(path, alt) {
    if (!path) {
      return `<div class="image-placeholder">画像準備中</div>`;
    }
    return `<img src="${escapeAttribute(safeHttpURL(path))}" alt="${escapeAttribute(alt || "")}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'image-placeholder',textContent:'画像準備中'}))">`;
  }

  function badge(text, tone = "") {
    if (!text) return "";
    const className = tone ? `badge badge--${tone}` : "badge";
    return `<span class="${className}">${escapeHtml(String(text))}</span>`;
  }

  function findLegend(id) {
    return state.legends.find((legend) => legend.id === id);
  }

  function findArticle(id) {
    return state.articles.find((article) => article.id === id);
  }

  function findLocation(id) {
    return state.locations.find((location) => location.id === id);
  }

  function findSource(id) {
    return state.sources.find((source) => source.id === id);
  }

  function setText(selector, value) {
    const element = $(selector);
    if (element) {
      element.textContent = String(value);
    }
  }

  function getDayIndex() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now - start) / 86400000);
  }

  function showLoadError(error) {
    const message = `
      <article class="notebook-card">
        <h3>データを読み込めませんでした</h3>
        <p>${escapeHtml(error.message || "JSONの読み込みに失敗しました。")}</p>
        <p>ローカルで見る場合は、プロジェクトのルートで python -m http.server 8000 を起動してください。</p>
      </article>
    `;
    ["#todayLegend", "#legendGrid", "#sourceList"].forEach((selector) => {
      const target = $(selector);
      if (target) target.innerHTML = message;
    });
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  // Escaping attribute characters alone cannot prevent javascript: URLs.
  function safeHttpURL(value) {
    if (!value) return "";
    try {
      const url = new URL(String(value), window.location.href);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function escapeAttribute(value) {
    return escapeHtml(value).replaceAll("`", "&#096;");
  }
})();