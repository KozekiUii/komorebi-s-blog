---
title: 欢迎来到技术笔记
description: 说明这个博客如何组织 Linux、嵌入式和 AI 学习记录
slug: welcome
published: 2026-07-20
category: linux
tags:
  - linux
  - notes
draft: false
---

这里会记录可以复现、可以验证的技术学习过程。

## 内容组织

笔记按主题分类，通过标签建立交叉联系。后续可以从 [[设备树入门]] 继续阅读嵌入式方向的示例。

```bash
uname -a
```

## 发布流程

```mermaid
flowchart LR
  A[Obsidian 写作] --> B[Git 提交]
  B --> C[推送仓库]
  C --> D[EdgeOne 构建]
```

这个流程不依赖数据库，Markdown 文件就是文章源文件。
