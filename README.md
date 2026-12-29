# 计科五科备考日历（2027.01.14 — 06.30）

面向南航大一计算机科学与技术拔尖创新班的纯前端移动端优先 PWA 学习日历，零后端、断网可用，统筹 **CET-4、大英赛（NECCS）、软考初级“程序员”、蓝桥杯（C/C++）与 CCPC**，同时护航必修课首次修读 GPA ≥ 3.3。

## 本地预览（电脑或同局域网手机）

在项目根目录（`outputs/`）运行任意静态文件服务器即可（需通过 HTTP/HTTPS 打开，Service Worker 离线缓存才能注册生效）：

```powershell
cd D:\Antigravity\2026-12-29\nuaa-study-calendar\outputs
python -m http.server 8080 --bind 0.0.0.0
```

- 电脑浏览器打开：`http://localhost:8080`
- 同一 Wi-Fi 下手机打开：`http://<电脑局域网IP>:8080`

## 1 分钟免费公网部署（推荐，手机随时随地用 + 支持 PWA 安装）

### 方式一：GitHub Pages（完全免费）
1. 在 GitHub 新建一个仓库（如 `nuaa-study-calendar`），将本目录全部文件上传到仓库根目录。
2. 进入仓库 **Settings → Pages → Build and deployment**，Source 选择 `Deploy from a branch`，分支选 `main` / `/ (root)`，保存。
3. 等待 1 分钟即可获得 `https://<你的用户名>.github.io/nuaa-study-calendar/` 专属 HTTPS 网址。

### 方式二：Vercel / Cloudflare Pages
1. 打开 Vercel 或 Cloudflare Pages，导入上述仓库或直接拖入本目录（Framework Preset 选 `Other`，无需构建命令，输出目录即当前根目录）。
2. 自动生成 HTTPS 域名。

## 手机端安装为类 App（PWA 离线可用）

- **iOS（Safari）**：打开部署好的 HTTPS 网址 → 点底部「分享」按钮 → 选择「添加到主屏幕」→ 点「添加」。
- **Android（Chrome / Edge）**：打开网址 → 点右上角菜单 → 选择「安装应用」或「添加到主屏幕」。
- 首次打开后页面与脚本会自动离线缓存，宿舍断网也能正常查看与打卡；在「备份与PWA」页可随时导出/导入 JSON 在手机和电脑间同步数据。
