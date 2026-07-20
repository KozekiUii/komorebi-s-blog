const diagrams = document.querySelectorAll<HTMLElement>('pre[data-language="mermaid"]');

if (diagrams.length > 0) {
  const { default: mermaid } = await import("mermaid");
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "dark" });

  for (const [index, block] of [...diagrams].entries()) {
    const code = block.querySelector("code");
    const container = document.createElement("div");
    container.className = "mermaid-diagram";
    container.textContent = code?.textContent ?? "";
    block.replaceWith(container);
    container.id = `mermaid-${index}`;
  }
  await mermaid.run({ nodes: [...document.querySelectorAll<HTMLElement>(".mermaid-diagram")] });
}

export {};
