---
title: 设备树入门
description: 认识设备树节点、属性和 compatible 匹配
slug: device-tree-basics
published: 2026-07-19
category: embedded
tags:
  - linux
  - device-tree
draft: false
---

设备树用于描述不能由内核自动探测的硬件。

```c
serial@4000 {
    compatible = "vendor,uart";
    status = "okay";
};
```

完成基础概念后，可以回到 [[欢迎来到技术笔记|首页说明]]。
