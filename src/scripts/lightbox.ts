const articleImages = document.querySelectorAll<HTMLImageElement>(".article-content img");

if (articleImages.length > 0) {
  const dialog = document.createElement("dialog");
  dialog.className = "image-dialog";
  dialog.innerHTML = '<button type="button">关闭</button><img alt="" />';
  document.body.append(dialog);
  const dialogImage = dialog.querySelector("img");

  dialog.querySelector("button")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  for (const image of articleImages) {
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    image.setAttribute("aria-label", `${image.alt || "文章图片"}，点击放大`);
    const open = () => {
      if (!dialogImage) return;
      dialogImage.src = image.currentSrc || image.src;
      dialogImage.alt = image.alt;
      dialog.showModal();
    };
    image.addEventListener("click", open);
    image.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") open();
    });
  }
}
