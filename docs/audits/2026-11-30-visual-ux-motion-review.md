# Rust 學習工坊｜純視覺、UI/UX、動效與教學互動補充審查

- 日期：2026-11-30（Asia/Taipei）
- 固定審查基準：[main c2afdac](https://github.com/waydefu/-rust-learning/commit/c2afdac2aa5f65f686b72afec21393ddeff94f4a)
- 既有 [主分支 CI](https://github.com/waydefu/-rust-learning/actions/runs/45585869061) 成功；本次未重跑。
- 本文件補充 [#21 全專案工程審查](https://github.com/waydefu/-rust-learning/pull/21)，與 [#22 原生整合](https://github.com/waydefu/-rust-learning/pull/22)、[#23 教材與學習體驗修復](https://github.com/waydefu/-rust-learning/pull/23) 去重。開立時三者尚未合併；不判定候選修復已完成。
- 方法：同一助理以六個專業視角交叉分析，並非六個獨立執行代理。未完成每人五輪實際討論、全檔逐行掃描、線上瀏覽器畫面、實體手機或動效 trace。以下是靜態審查、設計假設與驗收計畫，不是已完成的全站實測。
- 本 PR 僅新增報告；不更動程式、教材、CI、部署、其他 PR 或產物基準。

## 1. 裁決與六個專業視角

保留原生 Rust SSG、語義 HTML、漸進增強、SVG/CSS/WAAPI；優先把工程優勢轉化為零基礎使用者可感知的教學品質。現有架構含 21 章、8 份延伸教材、互動模型、測驗、搜尋、進度和跨瀏覽器驗證。沒有證據要求全面換框架或緊急下線。

| 角色 | 審查重點 | 結論 |
|---|---|---|
| A01 Rust 架構 | typed schema、渲染器、預覽、測試 | 不重複 #21/#22；維持單一渲染器、獨立固定基準 |
| A02 前端 | 模組初始化、狀態、導覽、降級 | 補無 JS 手機導航、穩定實驗室插入點與故障隔離 |
| A03 教學 | 概念正確、因果、預測與驗證 | 優先深化現有模型而非加入大量裝飾 |
| A04 純視覺 | 構圖、字體、色彩、節奏、品牌 | 由技術文件型介面走向互動研究工坊；須實際截圖確認 |
| A05 UI/UX | 手機、鍵盤、閱讀位置、搜尋、無障礙 | 建立可復現的閱讀與操作情境驗收 |
| A06 動效/效能 | 連續性、時間規格、減少動態、互動延遲 | 動效以表達因果為先；維持資源預算 |

後續真實五輪代理審查應依序完成：R1 獨立取證、R2 官方規範與設計對標、R3 互相質疑與反例、R4 方案取捨及原型、R5 重現和簽核。此表不冒稱已發生的代理討論。

## 2. 具體發現與去重

P1＝優先處理的可用性缺口；P2＝功能或品質改善；P3＝設計或維護待驗。靜態證據不等同瀏覽器重現。

| ID | 等級／證據 | 發現與驗收 |
|---|---|---|
| UX-01 | P1／靜態 | `tools/site-render/templates/layout.html` 的手機選單按鈕預設 hidden，`src/assets/site.css:313–323` 在 <=810px 隱藏 sidebar；沒有 JS 時手機不能使用主課程導覽（仍有其他閱讀連結）。新增原生可操作的導覽降級，例如可展開 details 或明確完整目錄連結，JS 開啟時不重複呈現。320/390/810px 真 HTTP、JS off，能從任意章到任意章；鍵盤、焦點、返回正常。 |
| UX-02 | P2／靜態；#21 F-02/#23 已處理候選 | `progress.js:25–34,50–56` 忽略 storage clear、last-chapter/section 事件，無 fallback reset。先檢查 #23 最新 diff/CI，不另開重複修復；雙分頁實測清除、拒絕持久化、BFCache、CTA。 |
| UX-03 | P2／改善；部分與 #23 重疊 | `navigation.js` 搜尋顯示標題及描述，未顯示實際內文命中片段。新增安全 text node/mark、中文和 Rust 錯誤碼、搜尋結果排序、鍵盤焦點及空/錯誤狀態；同文件錨點 modal 問題沿用 #21 F-01/#23。 |
| UX-04 | P2／靜態維護風險 | `concept-labs.js` 以 h2 ordinal mount 插入五種實驗室，插入或重排標題後可能偏離目標概念；並非現行錯置已證實。改由顯式語義 anchor 或受驗證資料契約定位；重排教材測試、缺失/重複 anchor 診斷。 |
| UX-05 | P2／靜態健壯性 | `app.js` 順序初始化全部模組；單一初始化拋錯可阻止後續功能。先加入定向 fault test，必要時獨立初始化及明確錯誤紀錄；不得吞掉 pageerror 讓 CI 假綠。正文與原生導航須維持可用。 |
| UX-06 | P2／測試範圍 | `tests/platform.spec.mjs:114–121` axe tags 只覆蓋至 WCAG 2.1；既有規則值得保留。確認 runner 支援 WCAG 2.2 tags，加入鍵盤焦點未被 sticky header 遮蔽、target spacing、reflow、文字放大、screen reader 手動驗收；不能用 axe 無違規宣稱全面合規。 |
| UX-07 | P3／#21 R-02 | `site_preview.rs:245–287` 循序處理連線，並非 GitHub Pages 生產效能故障。只有量測真 HTTP 顯示影響時才引入有界 worker。 |
| PERF-01 | P2／量測缺口 | `measure-mobile.mjs` 收集冷載入 FCP/LCP/CLS 與資源資料，沒有 INP 指標。先檢查 #23 是否已補互動量測；加入具代表性搜尋、選單、測驗、lab 操作及 Event Timing/trace，不把 lab 延遲冒稱場域 INP。 |

## 3. 純視覺設計評估（靜態，待截圖確認）

已讀 `site.css`、`motion.css`、`concept-labs.css` 及 home/layout/reader/stage/chapter-card/quiz/ownership-lab 模板。現有深藍 #131b2d、Rust 橙 #ff9b76、淺底 #f7f8fc、深色表面 #171e2e；四個學習階段具有橙、藍、紫、綠區別，教材 note 以文字標籤及色彩區分。正文約 1.03rem、line-height 1.9，桌面內容欄上限 785px；手機調整為 1rem/1.88。已具有一致性，不應因追求視覺噱頭而破壞可讀性。

| 區域 | 原始碼所見 | 設計方向與驗收 |
|---|---|---|
| Hero | 深色漸層、雙欄、靜態 ownership.svg | 保留主標與立即開始 CTA；小型可操作所有權演示，靜態 fallback；首屏不因裝飾延遲正文 |
| 課程卡片/路線 | 四階段、多欄卡片與完成標記 | 強化章節先後、前置關係和當前進度，減少重複框線；手機保留明確線性路徑 |
| 教材閱讀 | 三欄、H2/H3、同類 callout | 依內容功能調整視覺重量，維持中文斷行；在文字、圖解、範例與小測之間建立節奏 |
| 程式碼 | 深色程式碼塊、複製、語法色 | 清楚區分 fragment/run/error/program，stdout、編譯診斷與原始碼；沿用 #21 E-01/#23 契約 |
| 深淺模式 | root tokens、系統偏好與使用者切換 | 統一 semantic surface/ink/border/focus tokens，驗每種 note、disabled、hover、focus、code，而非只看首頁 |
| 手機 | 810/985/600/360px breakpoints | 驗證窄螢幕、橫向程式碼、目錄可返回、軟鍵盤搜尋、長中文標題；必要時才更動斷點 |

參考對標（供後續實際瀏覽，不宣稱本輪已逐站完成視覺分析）：[Linear](https://linear.app/) 的介面精度、[Vercel Docs](https://vercel.com/docs) 的技術閱讀、[Brilliant](https://brilliant.org/) 的互動教育、[Stripe Docs](https://docs.stripe.com/) 的技術資訊組織。只借鑑原則，不複製他站品牌、素材或介面。

## 4. 動效系統

目前 `motion.js` 有 WAAPI cancel/finish 清理、rAF scroll 指示、ResizeObserver、即時 reduced-motion 監聽，歡迎動畫只在 session 第一次首頁出現且不攔截點擊；`motion.css` 避免隱藏正文及 theme 色彩過渡。這些是正向基礎。

| 層級 | 建議規格（設計起點，非實測） | 規則 |
|---|---|---|
| L1 微互動 | 100–220ms | 按鈕、複製、測驗、選取；不移動閱讀焦點 |
| L2 介面轉場 | 200–400ms | dialog/drawer 等；鍵盤與關閉即時可用；不得阻塞操作 |
| L3 教學狀態 | 400–1000ms 或手動步進 | 狀態連續、可跳過、可重播/前後步、靜態等價描述 |

現有 CSS 時間：按鈕 180ms、dialog 220ms、記憶體箭頭 320ms、桌面 hero 文字 480ms/圖 620ms、welcome 1250ms；行動版有覆蓋，不是所有裝置都用相同時間。注意 CSS 後段覆蓋前段規則，宜在改動時整合 motion tokens，不把單純 CSS cascade 說成 bug。動效以 transform/opacity 為優先，不能僅因使用 GPU 相關屬性便聲稱 60fps；需 performance trace。減少動態時直接切換終態，保留文字狀態、所有控制、鍵盤與理解能力；重複點擊、途中切換系統偏好、頁面返回均要驗。

## 5. 教學互動升級

以「建立直覺 → 觀察 → 預測 → 操作 → 驗證」為教學循環。首先深化已有 ownership、Vec、iterator、Rc、race、Future 六種概念模型，再擴充 lifetime、Copy/Clone、trait dispatch、Arc/Mutex；不要將概念模擬稱為實際 Rust 編譯器或記憶體配置。

- Ownership：對應程式逐行高亮、a/b 有效性、owner 箭頭、借用開始/結束及 drop。借用須在 drop 前結束；物理 stack 位置與最佳化不作語言保證。
- Vec：以 len/capacity/重新配置對照，明示增長倍率非 Rust 保證；不得把每次擴容說成必定搬遷到不同實體位置。
- Iterator：顯示 lazy adapter 與實際逐元素消費；一般 Iterator 不一定 fused，與 #23 教材訂正一致。
- Rc：強引用、弱引用與循環引用分階段，不能把資料 drop 與控制區配置釋放混為一談。
- Race：呈現邏輯競態與 Mutex 保護，不把 safe Rust 描繪為允許未同步 data race。
- Future：poll/Pending/Waker/Ready，喚醒並不保證下一次 poll 就完成。

每一模型須有明確初始狀態、操作前預測、狀態轉換、可讀結果、重設、邊界行為及 reduced-motion/non-JS 等價說明。避免所有模型共用無語意的方塊動畫。

## 6. 驗收與實作順序

| 批次 | 交付 | 完成證據 |
|---|---|---|
| V1 | 去重及功能缺口 | #22/#23 最新候選與 main 核對；手機 no-JS、anchor、初始化負例 |
| V2 | Design/Motion tokens 與視覺規格 | 固定同一 SHA、viewport、theme、字型與動畫狀態，人工設計審核前後截圖 |
| V3 | 首頁、課程路線、閱讀、搜尋 | 320/390/768/1024/1440px，深淺兩色；另測 810/811、985/986 邊界。驗長標題、長 code、空搜尋、進度、焦點 |
| V4 | 教學模型 | 先 ownership prototype，完成預測、逐步、重播、語意正確性與可及性；再推廣 |
| V5 | 動效效能與真機 | Chromium/Firefox/WebKit 代表性流程、低階模擬、實際 Android/iOS；記錄裝置、OS、瀏覽器、網路與 SHA |
| V6 | 複審及發布 | 精確候選 SHA 的 CI、人工核准 visual diffs、root/Pages 產物差異、部署 revision/HTTP；不自動重生固定基準 |

保留現行 160 kB 資源預算；記錄原始資源與實際 transfer bytes 的不同。場域 Core Web Vitals 良好目標：LCP <=2.5s、INP <=200ms、CLS <=0.1，以 mobile/desktop 分開的 p75 評估。現有三次 cold-load 中位數只是 lab evidence，不等同場域通過。無實際數據時不填分數、不承諾幀率。WCAG 2.2 AA 為驗收目標；24×24 CSS px 最小目標尺寸有例外，44×44 為優先手機易用性設計目標而非一律 AA 強制門檻。

可先使用原生 CSS/SVG/WAAPI；不為了重構而引入 React、GSAP、Three.js 或 WASM。若確有需求，以原型、實測、可及性及資源預算證明價值。視覺變更必須附逐檔產物差異及回歸證據，按 AGENTS.md 的人工核准流程調整基準。

## 7. 參考依據

- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) 及 [2.2 新增項目](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- [W3C Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum) 與 [Target Size Minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)
- [web.dev Core Web Vitals 門檻研究](https://web.dev/articles/defining-core-web-vitals-thresholds)；[Web Vitals](https://web.dev/articles/vitals)
- [MDN WAAPI](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API) 與 [prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)
- 教材後續對照入口：[Rust Book 繁中](https://rust-lang.tw/book-tw/title-page.html)、[Rust Book 官方](https://doc.rust-lang.org/book/)、[Rustlings](https://rustlings.rust-lang.org/)（待逐章內容對標）。

## 8. 最終結論

GO：提交本補充審查文件。HOLD：不能宣告純視覺、實機、動效或全站無障礙已通過；先取得實際渲染證據及跨裝置測試。沒有新的程式變更，也沒有重跑 CI；不將六視角分析說成獨立代理團隊的 30 個實際討論回合。工程修復由既有 PR 及 #21 報告統合，本報告聚焦下一階段設計與互動升級。
