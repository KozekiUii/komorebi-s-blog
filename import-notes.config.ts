export const importNotesConfig = {
  sources: [
    { directory: "Linux", category: "linux" },
    { directory: "嵌入式", category: "embedded" },
    { directory: "C++", category: "embedded" },
    { directory: "CyberRT", category: "embedded" },
    { directory: "rk3588vedio推流", category: "embedded" },
    { directory: "深度学习", category: "ai" },
  ],
  excludedRelativePaths: [
    "rk3588vedio推流/PLAN.md",
    "rk3588vedio推流/阶段4-优化Web与简历包装.md",
  ],
  excludedNames: ["未命名.md"],
  minimumBytes: 30,
} as const;
