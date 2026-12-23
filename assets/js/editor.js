(() => {
  "use strict";
  const form = document.querySelector("#editor-form");
  const fields = form.elements;
  const tokenInput = document.querySelector("#github-token");
  const auth = document.querySelector("#editor-auth");
  const preview = document.querySelector("#editor-preview");
  const photos = document.querySelector("#editor-photos");
  const status = document.querySelector("#editor-status");
  const publish = form.querySelector('button[type="submit"]');
  const markdown = window.markdownit({ html: false });
  const markupCheck = window.markdownit({ html: true });
  markdown.renderer.rules.image = () => "[图片]";
  const requestedBook = new URLSearchParams(location.search).get("book");
  const selectedBook = Array.from(document.querySelectorAll("[data-public-book]"))
    .find(book => book.dataset.publicBook === requestedBook);
  const draftKey = "n0moretosay-editor-v1" + (selectedBook ? ":" + selectedBook.dataset.publicBook : "");
  const fieldNames = ["section", "date", "title", "summary", "book", "author", "reading_kind", "body"];
  const imageTypes = new Map([
    ["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"],
    ["image/avif", "avif"], ["image/gif", "gif"]
  ]);
  const owner = "N0MoreToSay";
  const repo = "n0moretosay.github.io";
  const branch = "main";
  let slug;
  let photoUrls = [];

  function today() {
    const date = new Date();
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((part, index) => index ? String(part).padStart(2, "0") : part).join("-");
  }

  function draft() {
    return Object.fromEntries(fieldNames.map(name => [name, fields[name].value]));
  }

  function saveDraft() {
    try {
      localStorage.setItem(draftKey, JSON.stringify({ ...draft(), slug }));
    } catch {
      status.textContent = "浏览器无法保存草稿，请在离开页面前保留正文。";
    }
  }

  function setDefaults() {
    fields.date.value = today();
    if (selectedBook) {
      fields.section.value = "reading";
      fields.book.value = selectedBook.dataset.title;
      fields.author.value = selectedBook.dataset.author;
    }
  }

  function restoreDraft() {
    setDefaults();
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey));
      if (!saved) return;
      for (const name of fieldNames) {
        if (typeof saved[name] === "string") fields[name].value = saved[name];
      }
      if (/^\d{4}-\d{2}-\d{2}-[a-f0-9-]{36}$/.test(saved.slug)) slug = saved.slug;
    } catch {
      status.textContent = "无法读取本地草稿。";
    }
  }

  function renderPreview() {
    document.querySelector("#book-fields").hidden = fields.section.value !== "reading";
    preview.replaceChildren();
    const title = document.createElement("h2");
    title.textContent = fields.title.value || "未命名文章";
    const body = document.createElement("div");
    body.innerHTML = markdown.render(fields.body.value);
    preview.append(title, body);
  }

  function renderPhotos() {
    for (const url of photoUrls) URL.revokeObjectURL(url);
    photoUrls = [];
    photos.replaceChildren();
    for (const file of fields.images.files) {
      if (!imageTypes.has(file.type)) continue;
      const url = URL.createObjectURL(file);
      photoUrls.push(url);
      const img = document.createElement("img");
      img.src = url;
      img.alt = file.name;
      photos.append(img);
    }
  }

  function article(data, paths) {
    const metadata = { title: data.title.trim(), section: data.section, date: data.date };
    if (data.summary.trim()) metadata.summary = data.summary.trim();
    if (data.section === "reading") {
      for (const name of ["book", "author"]) {
        if (data[name].trim()) metadata[name] = data[name].trim();
      }
      metadata.reading_kind = data.reading_kind;
      if (selectedBook && selectedBook.dataset.title === data.book.trim()) {
        metadata.book_id = selectedBook.dataset.publicBook;
      }
    }
    if (paths.length) metadata.cover = "/" + paths[0];
    const lines = Object.entries(metadata).map(([name, value]) => name + ": " + JSON.stringify(value));
    if (paths.length > 1) {
      lines.push("photos:");
      for (const photo of paths.slice(1)) lines.push("  - src: " + JSON.stringify("/" + photo));
    }
    const body = data.body.trim().replaceAll("{%", "{&#37;").replaceAll("{{", "{&#123;");
    return ["---", ...lines, "---", "", body, ""].join("\n");
  }

  function hasRawHtml(tokens) {
    return tokens.some(token =>
      token.type === "html_block" || token.type === "html_inline" ||
      (token.children && hasRawHtml(token.children)));
  }

  async function request(token, query, variables) {
    const response = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(60000)
    });
    if (response.status === 401 || response.status === 403) {
      throw new Error("GitHub 授权失败，请检查令牌和仓库写入权限。");
    }
    if (!response.ok) throw new Error("GitHub 请求失败（" + response.status + "）。");
    const payload = await response.json();
    if (payload.errors?.length) throw new Error(payload.errors[0].message);
    return payload.data;
  }

  function toBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let index = 0; index < bytes.length; index += 16384) {
      binary += String.fromCharCode(...bytes.subarray(index, index + 16384));
    }
    return btoa(binary);
  }

  async function commit(token, data, images) {
    const path = "_entries/" + slug + ".md";
    const github = await request(token, `query($owner:String!, $repo:String!, $ref:String!, $path:String!) {
      repository(owner:$owner, name:$repo) {
        ref(qualifiedName:$ref) { target { oid } }
        object(expression:$path) { oid }
      }
    }`, { owner, repo, ref: "refs/heads/" + branch, path: branch + ":" + path });
    const repository = github.repository;
    if (repository?.object) {
      throw new Error("此草稿的发布文件已存在，请先查看仓库确认是否已发布。");
    }
    const head = repository?.ref?.target?.oid;
    if (!head) throw new Error("无法读取仓库的发布分支。");
    const paths = images.map((file, index) => "assets/photos/" + slug + "/" + (index + 1) + "." + imageTypes.get(file.type));
    const contents = new TextEncoder().encode(article(data, paths)).buffer;
    const additions = [{ path, contents: toBase64(contents) }];
    for (let index = 0; index < images.length; index++) {
      additions.push({ path: paths[index], contents: toBase64(await images[index].arrayBuffer()) });
    }
    const result = await request(token, `mutation($input:CreateCommitOnBranchInput!) {
      createCommitOnBranch(input:$input) { commit { oid } }
    }`, { input: {
      branch: { repositoryNameWithOwner: owner + "/" + repo, branchName: branch },
      expectedHeadOid: head,
      message: { headline: "Publish site entry" },
      fileChanges: { additions }
    } });
    if (!result.createCommitOnBranch?.commit?.oid) throw new Error("GitHub 未确认发布。");
  }

  form.addEventListener("input", event => {
    if (!fieldNames.includes(event.target.name)) return;
    saveDraft();
    renderPreview();
  });
  fields.images.addEventListener("change", renderPhotos);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (publish.disabled) return;
    const data = draft();
    const images = Array.from(fields.images.files);
    if (!data.title.trim() || (!data.body.trim() && !images.length)) {
      status.textContent = "请填写标题，并添加正文或配图。";
      return;
    }
    if (hasRawHtml(markupCheck.parse(data.body, {}))) {
      status.textContent = "正文里有原始 HTML。请改用 Markdown，或将 HTML 放入代码块。";
      return;
    }
    if (images.some(file => !imageTypes.has(file.type))) {
      status.textContent = "请选择 JPG、PNG、WebP、AVIF 或 GIF 图片。";
      return;
    }
    if (images.reduce((size, file) => size + file.size, 0) > 10 * 1024 * 1024) {
      status.textContent = "一次发布的照片总大小最多为 10 MB。";
      return;
    }
    const token = tokenInput.value.trim();
    if (!token) {
      auth.open = true;
      tokenInput.focus();
      status.textContent = "请输入 GitHub 访问令牌。";
      return;
    }
    if (!confirm("将这篇文章和所选照片发布到公开网站？")) return;
    tokenInput.value = "";
    publish.disabled = true;
    const editingFields = [...fieldNames.map(name => fields[name]), fields.images];
    for (const field of editingFields) field.disabled = true;
    status.textContent = "正在提交文章和照片…";
    try {
      slug ||= data.date + "-" + crypto.randomUUID();
      saveDraft();
      await commit(token, data, images);
      slug = undefined;
      form.reset();
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // The GitHub commit has already succeeded.
      }
      setDefaults();
      renderPreview();
      renderPhotos();
      status.textContent = "已提交到 GitHub，网站更新后即可看到。";
    } catch (error) {
      status.textContent = "发布未确认。草稿仍在当前页面。" + error.message;
    } finally {
      for (const field of editingFields) field.disabled = false;
      publish.disabled = false;
    }
  });

  restoreDraft();
  renderPreview();
})();
