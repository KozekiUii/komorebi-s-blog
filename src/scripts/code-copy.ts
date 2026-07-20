const codeBlocks = document.querySelectorAll<HTMLElement>(".article-content pre");

for (const block of codeBlocks) {
  const code = block.querySelector("code");
  if (!code) continue;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "code-copy";
  button.textContent = "复制代码";
  button.addEventListener("click", async () => {
    if (await copyText(code.textContent ?? "")) {
      button.textContent = "已复制";
      window.setTimeout(() => (button.textContent = "复制代码"), 1600);
    } else {
      button.textContent = "复制失败";
    }
  });
  block.append(button);
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  }
}
