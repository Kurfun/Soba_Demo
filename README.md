# SoBa X NTPU（北大漂流書櫃）

封面頁、登入頁與校園交換系統（漂流書櫃／好書交換／失物招領）整合在同一個 Vue 3 + TypeScript + Vite 專案。
**登入、刊登與申請都已串接真實後端**（ASP.NET Core + SQL Server，見 `SobaApi` 專案）。`src/campus/api.ts` 的記憶體 mock 現在只剩單元測試使用。

## 頁面與路由

| 路徑 | 頁面 | 說明 |
| --- | --- | --- |
| `/` | 封面（`src/views/LandingView.vue`） | 右上「登入」與「加入這場循環」「分享一件好物」都連到登入頁 |
| `/login` | 登入（`src/views/LoginView.vue`） | 帳號＋密碼＋驗證碼（由後端驗證） |
| `/app` | 校園交換系統（`src/campus/CampusApp.vue`） | 需先登入，未登入會被導回 `/login` |

## 登入方式

- **帳號登入**：帳號、密碼、驗證碼都要正確。密碼由後端驗證，登入狀態是後端發的 HttpOnly Cookie（`soba.auth`），重新整理頁面會向 `/api/auth/me` 還原。
- 後端種子帳號（開發用）：`alice / alice123`、`bob / bob123`、`admin / admin123`。
- **訪客登入**：登入頁的「訪客登入」按鈕（`POST /api/auth/guest`），每次都建立全新的訪客身分（訪客 1、訪客 2…）。訪客可刊登漂流書櫃與失物招領、可上傳圖片；不能刊登好書交換、不能提出申請（後端強制，前端只是不顯示做不到的選項），也看不到「我的申請」。
- 「現有身分」免密碼選擇器與右上角切換身分已移除（有真登入後它們不安全），登入後右上角只顯示目前使用者與登出按鈕。
- 驗證碼目前仍在前端產生與比對。

## 後端網址

- 開發時預設連 `http://localhost:5136`（後端 `launchSettings.json` 的 http 埠號），請先啟動後端再執行 `npm run dev`。
- 要指定其他網址，建置或啟動前設定環境變數 `VITE_API_BASE`，例如 `VITE_API_BASE=https://your-api.example.com npm run build`。
- 後端需在 `Cors:AllowedOrigins` 允許前端網址（預設已允許 `http://localhost:5173`）。

## 執行

```sh
npm install
npm run dev        # 開發
npm test           # API 規則測試（vitest）
npm run build      # 型別檢查 + 打包
npm run lint
```

## 中／英切換

- 標題旁的圓球開關（中●／●英）可切換整個網站的語言，選擇會記在瀏覽器（localStorage），重新整理後仍保留。
- `src/i18n.ts`：`tr('中文', 'English')` 依目前語言回傳文字；後端或程式產生的中文訊息用 `trMsg()` 對照翻成英文（新增訊息時請補在 `MESSAGES`）；網站英文名稱在 `BRAND`。
- 使用者輸入的內容（標題、描述、備註、暱稱、種子刊登內容）不翻譯；分類與地點在資料庫仍存中文，只在顯示時翻譯。

## 我的通知

導覽列的「我的通知」分兩區：**收到的申請**（別人對我的刊登提出的申請，後端 `GET /api/me/received-requests`）與**我提出的申請**（`GET /api/me/requests`）。每一筆都可以點刊登標題進入詳情頁，物主在詳情頁接受或拒絕。

## 地點與 Google 地圖導航

刊登的「交付地點／保管單位」若是警衛室、圖書館、商學院、學生餐廳、電資院/LAB，會顯示成連結，點了在新分頁開啟 Google 地圖導航到該地點的精確座標；「其他」只顯示文字。座標對照表在 `src/campus/types.ts` 的 `LOCATION_COORDS`，新增地點時要同時改前端 `LOCATIONS` 與後端 `ListingRules.Locations`。

## 檢舉與管理

- 登入的學生在刊登詳情頁可按「檢舉這筆刊登」（`POST /api/listings/{id}/report`）；訪客、物主本人不行，同一人對同一筆只能檢舉一次。
- 管理員多一個「檢舉管理」頁（`GET /api/reports`），可隱藏或恢復被檢舉的刊登。

## 結構

- `src/router/index.ts`：路由與登入守衛
- `src/views/`：LandingView（封面）、LoginView（登入）
- `src/components/CaptchaBox.vue`：SVG 驗證碼（前端產生、不分大小寫）
- `src/campus/`：校園交換系統（`api.ts` mock API、`types.ts`、`store.ts`、`components/`、`api.test.ts`）
- `src/style.css`、`src/theme.css`：封面／登入頁樣式（自動加上 `.landing` 範圍）
- `src/campus/campus.css`：系統樣式（自動加上 `.campus` 範圍）
- `src/base.css`：全域重設
- `postcss.config.js`：把上述兩組樣式各自限定在自己的範圍內，兩邊的 `.brand`、`.filters`、`.card` 等同名 class 不會互相覆蓋。之後新增或修改這些 CSS 檔不需要改動任何設定。

## 接上真正的後端時

- `src/campus/http.ts`：共用 fetch（帶 Cookie、統一錯誤處理）；`authApi.ts` 負責登入，`listingApi.ts` 負責刊登與申請，全部是非同步。
- `store.attempt()` 是非同步的；後端回 401（登入過期）時會清除登入狀態並導回登入頁。
- 圖片上傳：刊登表單選好圖片後，先在瀏覽器縮成最長邊 1024 px 的 JPEG（`imageResize.ts`），按「送出」時用 `listingApi.uploadImage()` 上傳到 `POST /api/uploads`（後端檢查檔案內容是 JPG／PNG／GIF／WebP、最大 5 MB），再把回傳的 `/uploads/xxx.jpg` 放進刊登。資料庫只存網址；顯示時 `imageSrc()` 會接上後端網址。
- 驗證碼目前在前端比對，正式版應改由後端產生與驗證。
- 登入頁的示範帳號提示只是開發用，上線前請移除。

## 部署到 GitHub Pages

1. 推送到 GitHub 的 `main` 分支。
2. 到 Settings → Pages，Source 選 **GitHub Actions**（免費帳號通常需要公開儲存庫）。
3. `.github/workflows/deploy.yml` 會自動測試、以儲存庫名稱為 `base` 建置，並複製 `index.html` 為 `404.html`，讓 history 模式的深層連結可重新整理。

## 安全與隱私注意事項

- 帳號與密碼已改由後端驗證（密碼以雜湊儲存），前端不再保存密碼；但種子帳號的密碼寫在後端原始碼中，**僅供展示，請勿輸入真實密碼**。
- 權限一律由後端檢查（物主或管理員），前端的按鈕顯示只是方便使用者，不能當作安全機制。
- 刊登文字若含電話或 Email 會被拒絕；請勿上傳含個資的照片（如學生證）。
- 字型仍從 Google Fonts 載入；如需完全離線或避免第三方請求，請改為自行託管字型。
- `.env` 已加入 `.gitignore`，請勿提交金鑰。

## GitHub Pages 示範版（資料預設，不需要後端）

- 設定 `VITE_DEMO=true`（`.env.demo` 已設好）時，前端不會連後端，改由 `src/campus/demoServer.ts` 在瀏覽器裡模擬所有 API，內建預設資料（刊登、申請、檢舉）。
- 功能與正式版相同：中／英切換、我的通知（送出＋收到）、檢舉與管理員「檢舉管理」、地點 Google 地圖導航、圖片上傳（以 data URL 暫存）。
- 資料只存在瀏覽器記憶體，重新整理會還原；登入身分存在 sessionStorage。
- 示範帳號：`alice / alice123`、`bob / bob123`、`admin / admin123`（或直接用「訪客登入」）。
- 指令：`npm run dev:demo`（本機看示範版）、`npm run build:demo`（建置示範版）；一般的 `npm run dev` / `npm run build` 仍然連真實後端。
- `.github/workflows/deploy.yml` 已改成用 `npm run build:demo`，推到 `main` 即自動部署到 GitHub Pages（Settings → Pages → Source 選 GitHub Actions）。
- 之後若要改回連真實後端，把 workflow 的 `build:demo` 改回 `build`，並在建置時設定 `VITE_API_BASE`。
