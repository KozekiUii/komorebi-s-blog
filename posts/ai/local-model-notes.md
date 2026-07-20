---
title: 本地模型部署备忘
description: 记录资源受限设备上部署模型时需要关注的指标
slug: local-model-notes
published: 2026-07-18
category: ai
tags:
  - inference
  - edge-ai
draft: false
---

部署前先记录模型大小、峰值内存和单次推理耗时，再决定优化方向。

## 先建立基线

$$
speedup = \frac{T_{baseline}}{T_{optimized}}
$$
