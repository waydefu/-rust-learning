# Rust 學習工坊｜六代理全專案交叉審查報告

- 審查日期：2026-11-29（Asia/Taipei）
- 對象：`waydefu/-rust-learning`，`main` 固定快照 [`c2afdac2aa5f65f686b72afec21393ddeff94f4a`](https://github.com/waydefu/-rust-learning/commit/c2afdac2aa5f65f686b72afec21393ddeff94f4a)
- 範圍：109 個 Git 追蹤檔案；約 5,319 行 Rust、1,045 行 JS/MJS，21 章、8 份延伸教材、原生工具鏈、前端、測試、CI/CD、維運；另比對 5 個未合併 PR。
- 方法：6 位專項代理分別執行五輪審查，主代理統合證據、去重、核實 GitHub 設定、測試合併樹與線上首頁。此 PR **僅新增報告**，不修改程式、教材、已核准基準、既有 PR 或儲存庫設定。
- 證據標記：**已實測**＝本次執行；**靜態確證**＝源碼控制流程/契約可構成反例，未重新編譯 Rust；**待驗收**＝需要具備工具鏈、瀏覽器或真機的環境；**改善**＝尚未證實影響現行產品，不列為既有故障。

## 1. 執行裁決

**正式版本可維持；後續整合有條件 HOLD。** 已部署首頁 HTTP 200，且其完整 HTML SHA-256 與已核准 Pages 基準一致；目前無證據顯示正式網站已中斷。`main` #15 的既有 Actions 八項工作通過（含部署），#16–20 的各自 PR workflow 皆成功，但不能以此推定五份修改疊加後仍通過。主要優先項為主分支治理與堆疊 PR 整合，其次是建置／驗證交易、內容契約、瀏覽器進度與搜尋、新手教學一致性及負例閘門。

重要：報告所列 P1 指應優先處理的治理/整合阻擋，不等同已證實嚴重安全事件；P2 為可重現或有明確控制流程證據的功能、契約或品質缺口；P3 為維護、健壯性、觀測與待補驗證。沒有證據支持 P0 緊急停站。未以風險措辭冒充實際漏洞或已發生事故。

## 2. 已有正向證據與限制

| 項目 | 結果 | 來源/限制 |
|---|---|---|
| main SHA / CI | `c2afdac`，8/8 jobs success | [Actions 45585869061](https://github.com/waydefu/-rust-learning/actions/runs/45585869061)，2026-11-25；既有遠端 evidence，不是本次重跑 |
| #16–20 CI | 各自 workflow success | 見下表；#20 的 base 是 #18 分支而非 main |
| GitHub Pages 首頁 | HTTP 200、53,288 bytes | 本次 HTTP GET `https://waydefu.github.io/-rust-learning/`；只證明首頁可達，不是全站或真機驗收 |
| 線上代表性資源 | 6/6 HTTP 200；5/5 有核准基準的 payload SHA-256 相符 | 23:53 台灣時間，首頁、ownership、CSS、revision、渲染報告、搜尋索引；revision 完整 c2afdac，report 34 頁／31 Markdown／125 native highlights／0 fallback；搜尋 31 筆；非全站驗證 |
| 線上首頁 SHA-256 | `e4d86a12955c16aa7eba14684f0d81cba5f4edfcae99b69283e8d2883d0cce90` | 本次與 Pages baseline `index.html` 相等 |
| 核准 gzip 清單 | `b1676558cd86ae8294f9ec63a571ee19b426675fb6b1d62672d23a3b767e9105` | 本次重新計算；兩路徑各 51 筆且路徑唯一，不等同重新建置產物 |
| JS/MJS、shell 語法 | 15/15 `node --check`、1/1 `bash -n` | Node v24.22.3；主分支唯讀執行 |
| PR patch whitespace | 5/5 `git diff --check` | 各 origin 分支相對固定 main |
| Git 合併模擬 | 普通 merge 5/5 乾淨；逐一 squash #20 有衝突；替代路線 4/4 乾淨 | 本次 `git merge-tree` + `git commit-tree` 僅模擬 Git 樹與 parent，不變更遠端、共享工作樹或分支 |
| Rust / Docker / browser E2E | 本機未重新執行 | 無 `cargo`、`rustc`、Docker；代理發現現有瀏覽器二進位不相容或缺失；不可冒稱重跑原生、隔離、Playwright 或實機測試 |

正向設計：正式建置已純 Rust 化，Cargo workspace/lockfile、工具鏈版本、容器映像 digest、範例 stdout 契約、獨立核准產物逐檔雜湊、跨瀏覽器與無障礙驗證、部署 smoke 均已有基線。維持此能力，不恢復舊 Node renderer、不自動重生 baseline、不刪除有價值的回歸關卡。

## 3. 現有 PR 去重與整合

| PR / head | 目前 base | 修復範圍 | 遠端 CI |
|---|---|---|---|
| [#16](https://github.com/waydefu/-rust-learning/pull/16) `fa21a76` | main | 生成路徑與已存在靜態檔名碰撞拒絕（`site_write.rs`） | [綠](https://github.com/waydefu/-rust-learning/actions/runs/46271524015) |
| [#17](https://github.com/waydefu/-rust-learning/pull/17) `6194d61` | main | 預覽 trailing slash redirect 保留 query（`site_preview.rs`） | [綠](https://github.com/waydefu/-rust-learning/actions/runs/46271528224) |
| [#18](https://github.com/waydefu/-rust-learning/pull/18) `8c15622` | main | 每次負例均檢查前版產物，不只末尾 | [綠](https://github.com/waydefu/-rust-learning/actions/runs/46271532157) |
| [#19](https://github.com/waydefu/-rust-learning/pull/19) `9e8c495` | main | JSON 跳脫、章節 ID 驗證共用，更新維護文件 | [綠](https://github.com/waydefu/-rust-learning/actions/runs/46278311328) |
| [#20](https://github.com/waydefu/-rust-learning/pull/20) `8ba29c8` | `test/failed-build-invariants` (`8c15622`) | 疊加 #18；在獨立 fixture 跑負例且先驗證正例 | [綠](https://github.com/waydefu/-rust-learning/actions/runs/46278371570) |

五支皆為 Draft（本次 GitHub API）。#20 的 git ancestor 為 #18；#20 目前不是直接針對 main 的 PR。其他四支並無此依賴。因 repo 同時允許 squash、merge、rebase，不能假設既定合併策略。

**G-01 / P1（已實測）：stacked PR 整合阻擋。** 以固定 main 模擬逐一 squash `16→17→18→19→20`，#20 在 `scripts/regression/check-native.mjs` 發生內容衝突；`16→17→19→20` 乾淨。普通 merge 16→17→18→19→20 的模擬亦無衝突，因保留祖先關係；這些只是 Git-level tests，未執行整合後 Rust/CI。

推薦流程：
1. #16、#17、#19 分別解 Draft/審查/更新基底，在現行 HEAD 與必要 checks 綠後整合。
2. 將 #20 retarget 到 `main`，重新查 diff 確認包含 #18+20 全部正確變更，與最新 main 同步；不要直接合併進 #18 分支後就視為 main 已修。
3. 在新的精確候選 SHA 檢查六個 PR 閘門、root/Pages 51 檔基準、失敗不改產物和負例隔離；再合併 #20。#18 僅在 #20 完整整合及 CI 確認後標為 superseded/關閉；不要重複 squash。
4. 若一定採原本 stack，先用保留 ancestry 的合併 #18，再改 #20 base main 並重驗；若已 squash #18，必須重新整理 #20 commits/解衝突並重驗。
5. 本報告不執行合併、retarget、close、branch delete 或設定修改。任何遠端狀態改變應重新核對 SHA。

## 4. 確認問題與最小修復

以下檔案行號以 `c2afdac` 為準（#20 候選則看 `8ba29c8`）。所有反例都應在隔離暫存副本執行，不在真實課程/工作樹注入破壞性修改。此處的「應」是後續驗收條件，非宣稱已修。

### 4.1 治理、建置與驗證器

| ID / 優先級 | 證據與影響 | 最小修正及驗收 |
|---|---|---|
| G-02 / P1 | **已實測（GitHub API）。** `branches/main` protected=false；required_status_checks enforcement off/空；rulesets=[]。`docs/maintenance.md:5–7` 已有待辦，#19 僅更新文件。PR workflow 自身成功並非強制合併 gate；擁有寫入權限者可在沒過檢查時把程式進 main。main workflow 仍會阻止未通過檢查的正式部署，故非已證實站點破壞。 | 維護者建立 active main ruleset：PR、六項必要 checks、更新至最新 base、禁止 force/delete、適當的 bypass；單人 repo 不應設定無法滿足的必須他人核准。不要把僅 main 跑的 build/deploy 設為 PR gate，亦不啟 merge queue 除非支援 `merge_group`。重新讀 API 與用不影響 main 的 PR 確認紅/缺 job 不可合併。報告 PR 不更改設定。 |
| G-03 / P2 | **靜態確證（hardening）。** `.github/workflows/site.yml` 的 `actions/checkout@v…`、setup-node、upload-artifact、configure-pages、upload-pages-artifact、deploy-pages 均是可移動版本 tag；特別是 `:235–239,272` deploy 有 pages/id-token write。無證據顯示 action 曾遭竄改，現有 Cargo lock、容器 digest、最小權限皆是正向設計。 | 對官方 release 驗證其完整 40 hex commit SHA，固定所有 direct `uses:`，保留版本註解/更新 PR 流程；不抄未知來源 SHA，不將固定 direct action 說成全依賴 hermetic。六個 PR gate 與 main 八個 job 通過，部署 revision 正確。 |
| N-01 / P2 | **靜態確證、待 Rust 重現。** `native.rs:814–856,903–912` 先發布 `dist` 才在 `dev` 做獨立 `check`；`schema.rs:35–43` 容許 quiz map 缺 key，`reader.rs:23–26,178–190` 不渲染 quiz 但仍有 `#quick-check`；或改成合法 Markdown 的失效站內錨點。build 可成功，dev 在驗證失敗前已更換舊有效產物。`docs/architecture.md:23` 只承諾 writer 本身失敗保留前版，故本項是 dev 交易缺口而非已證實文件違約。 | 先將 checker 的 dist root 參數化，提供 writer staging validator callback，在 staging 完成檢查、尚未替換舊 dist 時執行；`dev` 驗證通過才 publish/serve。維持 plain build 與獨立 check 的語意，另在 Course load/preflight 攔截可判定的錯誤資料。測試先正向 build/check+51 路徑/雜湊快照，注入 missing quiz 或失效錨點，dev 非零且錯誤明確、未進 serve、前版完全不變；修正來源再通過。#18/#20 只修 build 負例，不涵蓋此路徑。 |
| N-02 / P3 | **靜態確證、待 Rust 重現。** `native_check.rs:111–204`、`site_check.rs:197–309` 驗結構、連結、索引及報告，未驗 quiz/flow 的 DOM 與 `page-data` 是否為當前來源。`native.rs:402–422` 的索引不含 site-data。合法更改 `quizzes.getting-started.prompt` 或 answer 後不重建，原有 dist 的 check 可能仍過；歷史 hash gate 在 CI 重建後會擋，這是 standalone freshness 缺口；文件並未承諾全字節同步，正常 CI 已有 build+baseline，經互審降 P3。 | 先保留現有獨立結構/語意 checker，再共用 expected artifact 計算（避免重複 renderer），比較來源對應衍生資料/必要輸出與靜態資源；不要以同源 compare 取代獨立 oracle，額外部署 `build-revision.txt` 要明確允許。測合法改 quiz／小量 CSS 後舊 dist check 拒絕且指名 stale path、重建後通過，現有 8 項 structural negatives 仍回正確診斷。優先不新增產物 manifest 以免無端更新 baseline。 |
| N-03 / P2 | **靜態確證（回歸防線）。** `examples.rs:352–367` 對 `rust test` 僅以 `rustc --test` 及執行 exit status 判定成功；零測試或全 `#[ignore]` 的測試可成功退出，仍增加 run 計數。現有 `content/testing.md` 兩個範例皆有實際測試，故不是現行教材已偽通過。 | 對明示 `rust test` 的 harness 驗證實際成功執行數至少 1（固定 Rust 1.85.1 的摘要/可可靠取得的測試結果）；不要將規則套至純 fragment 或合法零測試 Cargo project。CI 正例一真測試、部分 ignored；負例零個及全 ignored；錯誤診斷明確，不用 `--list` 當執行證據。 |
| Q-01 / P2 | **靜態確證（#20 待補）。** #20 `scripts/regression/check-native.mjs:60–98` 已新增隔離 fixture 與正向 setup，可避免大部分假通過；invalid base/missing content/schema 仍僅要求非零而未比對指定錯因。Cargo 才出錯、signal/異常終止也有被誤判的空間。`:110–121` 的 checker negative 已經檢查 mutation 與訊息，不應一概說所有負例只看 exit。 | 使用 `cargo build --locked --message-format=json` 定位既有 CLI executable，在 fixture 直接執行；要求無 spawn error、signal 為 null、非零 exit 且指定錯因/path（缺檔補診斷）。確認 mutation 真的改動、逐例比前版路徑/hash、復原正向 check；timeout/編譯/環境錯誤不算成功。加 N-01/N-02/N-03 反例，不自動刷新歷史 manifest。 |

### 4.2 瀏覽器互動

| ID / 優先級 | 證據與影響 | 最小修正及驗收 |
|---|---|---|
| F-01 / P2 | **靜態確證，待瀏覽器 E2E。** `src/assets/modules/navigation.js:110–121` 搜尋結果建立 href，未在同文件 fragment 跳轉前關閉 dialog。搜尋目前章節中實際存在的 heading，點選同頁 `#…` 不重載頁面，modal 可能仍阻擋閱讀/焦點。跨頁 link 與無 fragment 的手機 menu 不構成同一證據，後者撤回。 | 對搜尋結果普通 click/keyboard activation 判斷相同 origin/path/query 且有 hash，再關閉 dialog；保留 native anchor 行為、修飾鍵、新分頁；僅在實測必要時補 heading focus（原生 heading `tabindex=-1`）。驗證滑鼠/Enter、同/異 fragment、中文錨點、320/960px、焦點與 header 遮蔽，三瀏覽器抽樣。 |
| F-02 / P2 | **已實測（JS 最小 fixture，非真實瀏覽器）。** `src/assets/modules/progress.js:25–34,50–56` 只監聽 completed prefix，忽略 `last-chapter`、`last-section-*` 與 `key=null` 的 storage clear；render 也無合法章節不存在時的 CTA reset。以 Node 24 原始模組及最小 DOM/EventTarget 模擬：初始化 1/2、resume ownership；另一 tab 的 last-chapter 變 01 後仍指 ownership，clear 後實際 storage 為 0 但 UI 仍 1/2、resume 仍 ownership。 | 支援 last chapter/section、completion、clear，無合法章節時回模板原始 CTA/href；外部事件同步不應盲目覆蓋當頁無法持久化的 in-memory 完成狀態。實際 two-tab 測試標記/取消、切章/小節、clear/reload、儲存拒絕與 BFCache 回復；明確區分外部 clear 與本地 storage failure。 |

### 4.3 教材正確性與學習契約

本次統計 112 個 Rust fenced blocks：fragment 41、run 26、program 18、error 14、project 8、continuation 3、test 2。`rust run` 有 13 個由 runner 自動補 `fn main`，目前 UI 原樣複製（raw copy 本身沒有錯）。

| ID / 優先級 | 證據與影響 | 最小修正及驗收 |
|---|---|---|
| E-01 / P2 | **靜態確證（UX/教學契約）。** `examples.rs:166–193,311–316` 自動包 main；`highlight.rs:551–559` 對 run 無片段提示，`reader.js:8–12` 複製 raw。`guide.md:15–25` 要求猜再執行，但僅示範完整 main.rs（`getting-started.md:97–127`）。26 run 中 13 無 main：ownership fence 93/140/179/202/293，iterators 19/37/55/70/89，smart-pointers 50/63/75。`platform.spec.mjs:73–75` 未覆蓋全部片段。 | 共用 runner 的 snippet 判定，標明「完整程式」或「片段：放進 fn main()」，指南一次說明；保留 copy raw 以不破壞原契約，另提供完整程式複製可選而非強迫重寫。26 個標籤需與 runner 契約一致，驗 exact clipboard payload；如提供完整複製，實際編譯並比 stdout。 |
| E-02 / P2 | **靜態確證（教材錯誤）。** `content/memory-compiler.md:25–29` 時序 T1 `let b = a;` 後 T2 `b.push('!');`，b 未宣告 mut，照抄會遭 E0596；未被 fenced block 捕捉。 | 改 `let mut b = a`；新增可執行例 `let a=String::from("abc"); let mut b=a; b.push('!'); assert_eq!(b,"abc!");` 並指定無輸出。負例驗不可變 binding 診斷。 |
| E-03 / P2 | **靜態確證（教材過度泛化）。** `content/iterators.md:27–29` 描述 `None` 必然結束、`into_iter()` 必拿走集合所有權；一般 `Iterator` 不一定 fused，`&Vec`/`&mut Vec` 的 IntoIterator 使用借用。 | 說明 `None` 是目前沒有下一項，FusedIterator/.fuse() 才保證後續一直 None；對擁有的 Vec 消耗，借用形式保留集合。測非 fused `from_fn` 依序 Some(1),None,Some(3)，fused 連續 None，以及借用走訪後 `v.len()` 仍可用。 |
| E-04 / P2 | **靜態確證（教材矛盾）。** `content/memory-compiler.md:50–56` 對 `choose<'a>` 稱呼叫端只需讓被選來源有效；第 10 章 `generics-traits-lifetimes.md:79–81,96` 與 `site-data.json:242–251` 正確說明共同有效期。回傳型別無法公開哪個來源被選。 | A01 說明使用回傳值須在兩個 input 借用共同有效範圍內。以外層長 a、內層短 b（執行時即使選 a）跨 b scope 使用結果應 E0597；同 scope 成功；另示只綁 a lifetime 的 `first` 可越出 b 的 scope。 |
| E-05 / P2 | **靜態確證（驗收缺口，不是現有邏輯 bug）。** `guessing-game.md:25–57` 的 interactive program 僅 metadata compile（`examples.rs:120,355–367` stdin null、program 非 run）；external project `:392–408` 只驗 exit；`ownership.md:293–297` 定義 first_word 但沒有呼叫。猜數字 0/101 檢查是刻意留給習題，不是錯誤。 | 抽取同一 fence，獨立 stdin regression：空 EOF、`abc`／空白、20/80、0/101（依現教材太小/大）、42 結束、輸出與 timeout/exit 精確驗證；rand 測 range，timer 驗語意輸出不硬綁耗時；first_word 補一般字串、空白、中文斷言。純 test fixture 不應改網站基準；變更教材段落才需人工核准輸出。 |

## 5. P3 重點改善、非當前重大故障

下面保留在可分期 backlog，不用來阻擋不相干的 #16/#17 修復，也不表示線上已出現相同反例。N-02 已在上表列出。

| ID | 證據、邊界 | 建議及驗收 |
|---|---|---|
| D-01 章節與資料關聯 | `native.rs:337–355,393–398` 驗 catalog 順序及 group 唯一性，`reader.rs:158–173,204–219` 卻依 stage flatten 決定閱讀前後章；目前 stage 正確，交換中間兩 stage 的唯讀資料推導為 01–04→10–14→05–09→15–21，01→02 單一瀏覽器測試仍可能綠，正常重新建置歷史基準會攔截。此外 quiz/flow map 可有未知 slug 的 orphan 項，完全未取用故產物可能不變。`landing.rs:129–175` 已拒絕 duplicate、unsafe、empty stage，勿報成漏洞。 | Course load 驗必要 quiz 及 quiz/flow 外鍵（flow 為可選，不強制每章有 flow）；由 catalog 決定 pagination 或約束 stage flatten 等於 01–21；驗所有 21 章前後邊、首尾、未知 slug 拒絕/錯誤定位。現行正常資料不需更新 baseline。 |
| R-01 原生 runner 健壯性 | `examples.rs:125–154` 主程序正常退出後不清理殘留子程序，README 僅保證 Unix timeout group 終止；目前教材無 background subprocess，Docker 有隔離與資源限制。`:441–488` 共用 scratch/cwd；目前當前非受信任敵意程式並不是支援契約。 | 說明背景/分離程序不支援；用獨立 harmless snippet marker 檢驗跨例狀態、必要時隔離每 snippet CWD；timeout regression。不要在 try_wait 已 reap 後盲目 kill group（reuse race），不先設計沉重多 OS 程序管理。 |
| R-02 預覽並行／URL 邊界 | `site_preview.rs:245–259,282–287` 迴圈串行處理、每次 I/O timeout 非整體 request deadline。#17 已修 redirect query；目前非生產用途，無實際阻塞 UX 數據。 | loopback 動態 port 測閒置連線＋第二個 GET、HEAD、空/百分比編碼 query、chapter 308 及 Location chain，量測後才考慮固定且有界 worker/總時限。#17 已有單元測試，追加真 HTTP 邊界不用重寫 server。 |
| R-03 writer 恢復 | `site_write.rs:117–136` 一般錯誤有回復設計，但硬中斷在兩次 rename 中間可能留下 previous 且 dist 暫缺；不承諾 crash-atomic/並行 writer。#16 已用 create_new 防靜態資源覆蓋。 | fault injection 測輸出 rename fail→舊 dist 完整；restore fail→備份保留並提示路徑；補單 writer 與人工 recovery 指引，不自動刪除/復原。另測生成子路徑的 parent 是資源 regular file、hash 不變。 |
| Q-02 fixture symlink 與 baseline schema | #20 `check-native.mjs:53–55` cp dereference=true 會折疊 symlink 語意；目前沒有 symlink negative，非已知測試錯誤。歷史 gzip 當前每組 51 筆且唯一。 | 專用暫存 symlink fixture 由測試在隔離區建立，不指向正式 repo；負例確認根目錄不受影響。驗 manifest count==unique size、path 與 hash 格式；不自動改 baseline。 |
| Q-03 真 HTTP、無 JS、跨瀏覽器 | `platform.spec.mjs:11–25,124–138` 預設 route.fulfill 不是真 HTTP；`TEST_ORIGIN` 的 platform helper 拼 base，但 `measure-mobile.mjs:5` 期待完整 base URL；JS-off 分支固定 fixture，即使指定 TEST_ORIGIN 仍可能未驗真實服務。已有 CI HTTP smoke、真預覽、跨瀏覽器及部署檢查，非完全缺乏 HTTP 測試。 | 統一單一 `TEST_BASE_URL=http://127.0.0.1:4173/-rust-learning/` 契約與 `new URL`，僅明示 fixture mode route mock；verify 現有真預覽 lifetime 跑 full Chromium，代表性跨瀏覽器 subset 驗導航/focus/storage；無 JS 真 HTTP 不註冊 fixture route。404/MIME/redirect、320/810/811/985/986 breakpoints，labs Vec 0/8、Rc 0/4、Future reset。不要建立全瀏覽器×全裝置×全題的龐大組合，不全套測 production。 |
| Q-04 部署 smoke counts | `site.yml:303` 固定 pages=34、markdown=31；現時吻合，未來新增教材可能在發布後無謂驗收失敗。 | build_pages 從 canonical catalog 得 N，要求本地 report markdown=N、pages=N+3，將預期 counts 與 report digest 傳給 deploy job；保留 semantic zero fallback、revision、artifact ID/attempt guards；live digest+count+revision 必須吻合同次建置，有限重試，不以線上 report 自證。原核准基準仍需人工審核實際內容差。 |
| O-01 效能／真機 | `site_check.rs:254–269,310–317` 計算首頁/共用 HTML 引用的非 JSON 資源，未遞迴所有 JS/CSS 依賴；現有 layout 已列出已知模組入口，未證實目前漏算。實測首頁 53,288 bytes、`src/assets` 13 個檔案共 63,650 bytes，合計上界 116,938 bytes；懶載搜尋 JSON 215,973 bytes 不屬初載。現無證據超 160k。`measure-mobile.mjs` 是 Pixel 7 模擬、每頁三次，無 FCP/LCP/CLS 硬 SLO；README 已說明。 | 保留 160k 預算；用 ResourceTiming 驗初載實際依賴與搜尋第一次需求、壓縮前/transfer bytes 分列；POCO F8 Ultra 及其他真 Android/iOS 裝置記錄 OS、瀏覽器、網路、部署 SHA，三次冷載入 FCP/LCP/CLS 與操作延遲。沒有真機資料不稱已驗收，不隨意設定不具依據的門檻。 |
| O-02 維運文件小幅一致性 | `docs/maintenance.md:5–9` 主版本仍敘述 #15 開啟，#19 已部分更新；`architecture.md:29` npm dev wrapper 可用但 README 建議純 Cargo，非故障。Markdown 未加 backticks 的 Rust 符號為可讀性/跨平台差異，原生渲染器已轉文字 escape，未證實正式頁缺字。 | 後續根據實際合併與 API 結果維護一次權威文件，記錄 stack 處置、實際 gate 與推薦 Cargo 入口。按需要補 code span，不大規模改寫。 |

## 6. 五輪交叉審查與最終共識（30 個代理輪次）

六位代理各自實際完成五輪；主代理獨立執行 Git/API/HTTP/語法檢查，未把主代理說成第七位專項代理。R2、R4 有代理間直接互相傳遞質疑與回覆，合併同類問題、下修不確定或被現有 CI 抑制的風險；R5 逐一簽核僅報告 PR。以下是決策摘要，非逐字會話紀錄。

| 專項 | R1 獨立查證 | R2 交叉質疑 | R3 可驗收反例 | R4 方案互辯 | R5 裁決 |
|---|---|---|---|---|---|
| Rust core | 建置、型別、checker、schema、章序 | 與 runtime/CI/education 核對 missing quiz、freshness、Markdown escape | 隔離負例、21 章 adjacency、orphan、合法 quiz 修改；排除 landing 已攔截的 stage 假陽性 | 保留 CLI 分工；dev staging；freshness 降 P3 | GO 報告；code 按 scope 整合驗證 |
| Native runtime | `dev` 交易、zero-test、writer、preview、scratch | 和 core/CI/ops 核對契約、harness、fixture | staged callback、診斷、測試摘要、fault injection、真 loopback | P2 dev/zero-test；未測背景程序與 freshness 等降 P3，反對過度 OS 工程 | GO 報告；code conditional |
| Frontend | 搜尋 modal、storage sync、互動與無 JS | 與教材/CI 互核 raw copy、HTTP URL；原始 JS fixture 實跑 | 同頁焦點、兩 tab、clear、邊界矩陣 | 保留 native link/focus 與 in-memory progress；拒絕過度矩陣 | GO 報告；撤回同章手機 menu 推論，真 browser/真機待驗 |
| Education | 112 Rust 區塊、run 契約、三處技術內容、互動範例 | 和 frontend/core/CI 查指南、raw markup、驗證範圍 | 13 個片段定位、E0596/E0597、non-fused/Borrow、stdin transcript | 先精準訂正；只改指南不足但無須第二 copy 按鈕；測試缺口非現有故障 | GO 報告；E02→E04→E01→E03→E05 |
| Quality/CI | API rules、action tag、stack、負例、baseline、HTTP | 與其他五位代理核對 gate 與錯因、stack base | 最小治理、精確執行檔/診斷、real HTTP 與 report digest 驗收 | freshness 同源比對只代表同步；普通 build/check 分立，治理不阻擋報告 | GO 報告；HOLD 未重新驗證整合，不宣稱 settings 已改 |
| Integration/Ops | 合併模擬、資料契約、維護狀態 | 與 core/runtime/CI 核對 #20 base、merge options、效能邊界 | 獨立模擬候選及線上六資源；替代兩種整合樹相同 | stack 處置、單人治理不鎖死、stage/效能降 P3 | GO 報告；最終 SHA CI 與 live revision 才能關閉整合待辦 |

**主要互辯結果：**
- 三方共同確認 `dev` 的問題，保留 `build` 的 generation 職責與獨立 `check`，而非聲稱 plain build 未完整語義 check 違約；不新增雙 renderer。
- N-02/章序/orphan 由 P2 想法降 P3；現行有效資料、freeze baseline 和既有 pipeline 降低立即發布風險。check 的同源 expected bytes 只能證明同步，不能證明正確性。獨立固定 oracle 必須保留。
- runtime 正常退出後的程序清理從 P2 降 P3：現在無相關教材，且不以受信任例子當安全邊界。硬中斷恢復同理。
- 教材 inline `<T>`/`*reference` 文字遺失的疑慮排除：`main.rs:204–206,215` 已將 Html/InlineHtml 事件轉成 Text escape。EDU-01 改列 P2 教學契約，非 P1 剪貼簿故障。
- F-01 桌面同頁 fragment 問題保留；同章無 fragment 手機 menu 推論撤回。labs、無 JS 與無障礙僅補驗收，無證據不升級成產品缺陷。
- 真 HTTP 使用既有 CI jobs 的成本內方案；不設不可靠的全組合矩陣或精準計時門檻。
- #20 的正向 setup 與隔離已是實際改善，不應要求重修 #18 的既有問題。stack 需 retarget/retest，不因五個獨立綠燈直接合併。

## 7. 優先修復計畫（建議分支，不在本 PR 實作）

| 批次 | 範圍 | 完成判準 |
|---|---|---|
| A：整合治理 | G-01、G-02 | 修正 stack 策略；final integration SHA 六門 success；main 八門+live revision。維護者啟用 ruleset 並查證，過渡人工驗收不得當成 enforced。 |
| B：Native correctness | N-01、N-03、Q-01；低風險同批測 N-02、D-01 | 隔離負例具精確錯因，失敗不替換 dist，0/all ignored 拒絕，正向原基準 51×2 不變。先語義後 freshness，維持原 8 個 checker negatives。 |
| C：前端定向改善 | F-01/F-02 | 真 Chromium full suite 與跨瀏覽器代表 subset；同頁錨點焦點、跨 tab/reset/不允許 storage；no-JS fallback；受影響輸出逐檔人工核准。 |
| D：教材訂正與驗證 | E-02 → E-04 → E-01 → E-03；E-05 可先測試並行 | 技術解釋及正負例、13+13 run 標籤/clipboard；猜數/first_word 等定向 fixtures，不強制每個 program 執行。內容/UI 改變才依核准流程變更 baseline。 |
| E：CI hardening | G-03、Q-02/Q-03/Q-04 | 官方 SHA pins、負例隔離、統一 TEST_BASE_URL、報告 digest/預期 counts、部署 revision；不新增 release bypass。 |
| F：維護／後續量測 | R-01/R-02/R-03、O-01/O-02 | 先測後改、以實際完整證據優化；真機紀錄明確區別模擬；無必要不重構。 |

必要 CI jobs（PR）：教材與網站驗證、無 Node 的 Rust CLI 驗證、跨瀏覽器與 Android 模擬、Rust 品質與依賴稽核、隔離環境教材驗證、Rust 測試覆蓋率。其中 coverage/mobile 是現有觀測範圍，不冒稱全面 coverage 或實機。合併後另驗「建置與上傳 Pages 產物」和「發布 GitHub Pages」。成功必須對應最新 head／測試合併 ref／base，同一候選完整 success，skipped/cancelled、舊 SHA 或 stacked base 的舊綠皆不算。

## 8. 本次最終結論

- **GO：** 單一 report-only PR。六位代理完成五輪並一致同意報告可以發布到審查分支，無程式修改。
- **正式站：** 核對部署 revision、代表性 HTTP 與雜湊後沒有發現版本漂移；保持現役版本，無停站要求。
- **HOLD：** 不准把 #16–20 的獨立 CI 綠當成全部已解決；依正確整合路線及最新 SHA 驗收後才決定程式合併。P2/P3 待辦可分支實作，不無條件阻擋無關修復。
- **限制：** 未在本機執行 Rust/Cargo、隔離 Docker、完整真實瀏覽器端到端或實體手機；未執行新整合 CI；未更改 GitHub rulesets、Draft 或任何現有 PR。已實跑的 Git/Node fixture/HTTP/語法與遠端既有證據已分列。未發現需立即停站的證據不等同「全程式無 bug」。
