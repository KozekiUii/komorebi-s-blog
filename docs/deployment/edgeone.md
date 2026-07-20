# EdgeOne Pages 免费部署

本项目是纯静态 Astro 站点，不需要服务器和数据库。EdgeOne Pages 的构建参数已写入根目录 `edgeone.json`。

## 一、推送到 GitHub

在 GitHub 新建一个空仓库，不要自动生成 README、许可证或 `.gitignore`。然后在项目目录执行：

```powershell
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin codex/personal-tech-blog
```

如果希望以后使用 `main` 作为发布分支，可在确认内容后合并或重命名分支。

## 二、导入 EdgeOne Pages

1. 登录 EdgeOne Pages 控制台。
2. 选择从 Git 仓库导入，并授权读取刚才的仓库。
3. 选择发布分支。
4. 框架选择 Astro，确认以下参数：

```text
安装命令：npm ci
构建命令：npm run build
输出目录：dist
Node.js：22.17.1
```

5. 开始部署，等待构建完成。

这些参数与 EdgeOne 官方 Astro 静态站点配置一致。当前项目不需要 `@edgeone/astro`，因为所有页面都在构建阶段生成到 `dist`，没有 SSR 或云函数。

## 三、启用免费二级域名

部署成功后，EdgeOne 会给项目分配可访问的二级域名。复制完整地址，例如：

```text
https://example.edgeone.app
```

然后在 `site.config.ts` 的作者字段后加入：

```ts
siteUrl: "https://example.edgeone.app",
```

替换为你的真实地址，再执行：

```powershell
npm run verify
git add site.config.ts
git commit -m "chore: configure production site url"
git push
```

设置 `siteUrl` 后会启用 canonical 链接、`/rss.xml` 与 `/sitemap-index.xml`。

## 四、日常发布

1. 在 Obsidian 中编辑已批准的技术目录，或直接编辑 `posts/` 下的 Markdown。
2. 如果修改的是 Vault 技术目录，执行 `npm run import:notes`。
3. 查看 `reports/import-report.md`，确认没有误收私人内容，并处理需要关注的来源、缺图和链接提示。
4. 本地执行 `npm run dev` 预览。
5. 执行 `npm run verify`。
6. 使用明确路径执行 `git add`，提交并推送 Git；不要执行 `git add .`，以免把整个 Vault 上传。
7. EdgeOne 检测到新提交后自动重新构建。

你不需要手动上传 `dist`，也不要把 `dist` 提交到 Git。

当前批量导入的目录和排除文件由根目录 `import-notes.config.ts` 控制。发布集合只包含生成后的 `posts/imported/` 与 `public/attachments/imported/`，原始 Obsidian 目录和 `.obsidian/` 不会进入仓库。

## 排错

- 构建提示坏链接：运行 `npm run check:content`，根据文件名和链接标题修正。
- 页面没有新文章：确认 `draft` 为 `false`，日期和分类字段格式正确。
- 背景不显示：确认图片在 `public/backgrounds/`，配置路径以 `/backgrounds/` 开头。
- 搜索没有结果：确认 EdgeOne 执行的是 `npm run build`，而不是单独执行 `astro build`。
- 导入检查提示漂移：重新执行 `npm run import:notes`，检查报告后再运行 `npm run verify`。
- 部署后链接不完整：确认 `siteUrl` 使用完整 `https://` 地址且末尾没有多余路径。

## 官方参考

- [EdgeOne Pages 框架部署指南](https://edgeone.ai/document/160427672961769472)
- [edgeone.json 配置说明](https://pages.edgeone.ai/document/edgeone-json)
