# Komoribi Notes

一个面向 Linux、嵌入式开发和 AI 学习记录的静态个人博客。文章在 Obsidian 中编写，通过 Git 管理，推送到远程仓库后由 EdgeOne Pages 构建发布。

## 本地开始

建议使用 Node.js 22.17.1，最低不能低于 22.12.0。

```powershell
npm ci
npm run dev
```

浏览器访问 `http://localhost:4321`。提交或发布前执行：

```powershell
npm run verify
```

## 用 Obsidian 写文章

把项目根目录作为一个 Obsidian Vault 打开，文章放在以下目录：

```text
posts/
├── linux/
├── embedded/
└── ai/
```

新文章使用以下 frontmatter：

```yaml
---
title: 文章标题
description: 一句话摘要
slug: unique-english-slug
published: 2026-07-20
category: linux
tags:
  - linux
  - driver
draft: false
---
```

规则：

- `slug` 在所有文章中必须唯一，只使用小写英文、数字和连字符。
- `category` 只能是 `linux`、`embedded` 或 `ai`。
- `draft: true` 的文章不会发布。
- 支持 `[[文章标题]]` 与 `[[文章标题|显示文字]]`。
- Obsidian 附件放入 `attachments/`，使用 `![[图片.png]]`。开发和构建前会自动同步到静态资源目录。
- 发布前运行 `npm run check:content`，会检查重复 slug、坏链接和附件引用。

## 切换全站背景

1. 把图片放到 `public/backgrounds/`。
2. 修改 `site.config.ts` 中的 `background.image`。
3. 按需调整桌面端和移动端焦点、遮罩透明度、面板透明度与模糊强度。

```ts
background: {
  image: "/backgrounds/blog-background.png",
  position: {
    desktop: "center 44%",
    mobile: "58% center",
  },
  overlayOpacity: 0.5,
  panelOpacity: 0.84,
  blurPx: 18,
}
```

使用网络图片前请确认你拥有授权。当前背景来自本地临时素材，若未来将博客公开，建议替换为自有或许可明确的图片。

## 批量发布 Vault 中的技术笔记

导入规则集中在 `import-notes.config.ts`。当前只读取 `Linux/`、`嵌入式/`、`C++/`、`CyberRT/`、`rk3588vedio推流/` 和 `深度学习/`，不会读取 `求职/`、`科研/`、`日记/`、小林 Coding 转载目录、简历项目规划或未命名空笔记。

```powershell
npm run import:notes
npm run verify
```

导入命令会原子更新以下公开产物：

- `posts/imported/`：规范化后的文章；
- `public/attachments/imported/`：文章实际引用的本地图片；
- `reports/import-manifest.json`：源笔记与公开 slug 的映射；
- `reports/import-report.md`：来源确认、缺图和未公开 Wiki 链接等审计结果。

识别到来源链接的笔记会显示具体转载地址；疑似转载但无法确认原始地址的笔记会明确标为“转载整理，原始来源待确认”。发布前应查看报告，不要为了消除提示而猜测来源。

为避免误传整个 Obsidian Vault，不要执行 `git add .`。只提交博客源码、上述公开产物和你明确修改的配置文件。

## 发布

完整流程见 [EdgeOne Pages 部署说明](docs/deployment/edgeone.md)。首次获得免费二级域名后，把它填入 `site.config.ts` 的 `siteUrl`，再重新构建并推送，届时会启用 canonical、RSS 和 sitemap。

## 常用命令

```text
npm run dev           启动本地开发服务器
npm run import:notes  重新生成公开技术笔记和附件
npm run check:imports 检查公开产物是否与源笔记一致
npm test -- --run     运行单元测试
npm run check         类型检查和内容检查
npm run build         生成 dist 并建立 Pagefind 索引
npm run test:e2e      运行浏览器端测试
npm run verify        执行全部验证
```
