# Dr.Foot 奶油金預約 Demo

純靜態網頁，可直接部署到 GitHub Pages。此資料夾僅包含網站檔案，不含 Sites 設定與憑證。

## 發布

將本資料夾內容放在目標儲存庫根目錄（不要多包一層資料夾）。在儲存庫 Settings → Pages，選擇 Deploy from a branch，分支 main、資料夾 /(root)，儲存後等待部署完成。

官方說明：https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

發布網址通常為 https://帳號.github.io/儲存庫名稱/ 。示範 QR Code 連結在網址後加上 ?ref=DF001 或 ?ref=DF002。

## 功能與限制

- 六步單畫面預約流程，奶油金配色。
- 台灣時間當日為第 1 天，最晚為第 45 天；週日休息僅為示範排班。
- 完整預約說明使用頁內彈窗。
- DF001、DF002 是示範轉介代碼與虛構人員。正式環境需要後端核對代碼、排班與可用時段。
- 目前為 Demo，不會傳送或保存客戶資料，也不會成立實際預約。
- GitHub Pages 僅提供靜態頁面；正式收件必須串接另外的後端 API。

在本機直接開啟 index.html 即可預覽；網站資源皆使用相對路徑，支援 GitHub Pages 的儲存庫子路徑。
