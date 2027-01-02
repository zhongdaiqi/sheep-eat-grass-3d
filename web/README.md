# 小羊啃草 3D 网页试玩

本目录是微信小游戏现有 WebGL 场景的浏览器适配入口，复用仓库根目录的 `game.js`，并提供浏览器端的 `wx` API 兼容层。

## 本地运行

在仓库根目录启动静态服务器：

```bash
python3 -m http.server 8000
```

浏览器打开 `http://localhost:8000/web/`。请使用支持 WebGL 的现代浏览器。

## 自动验收

`npm install` 后运行 `npm run test:web`。Playwright 会启动 Chromium + SwiftShader，检查 WebGL 上下文、实际帧缓冲像素、启动错误，并保存 `web-preview.png`。

网页试玩不是微信开发者工具或真机测试的替代品。
