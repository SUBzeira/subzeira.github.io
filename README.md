# N0MoreToSay

个人站点使用 GitHub Pages 和 Jekyll。首页按日期显示读书、训练、随笔、相册各栏最新一条内容。

## 发布

1. 从首页的「写文章」进入站内编辑器，选择栏目并填写正文、配图。
2. 发布前预览。在 GitHub 创建仅授权此仓库的细粒度访问令牌，开启 `Contents: Read and write` 权限，将令牌填入发布授权。文字草稿保存在当前浏览器。
3. 点击「发布文章」。文章与照片会一起提交到 `main`，站点随后构建。只发布愿意公开的内容。

另一台电脑、脚本或 Skill 推送内容时，按[自动发布规范](PUBLISHING.md)组织文件。

也可以直接在仓库创建 `_entries/唯一名称.md`，按以下格式填写。

```markdown
---
title: "文章标题"
section: reading
date: "2026-12-23"
summary: "显示在首页和栏目页的一句话摘要"
book: "书名"
author: "作者"
---
在这里用 Markdown 写正文。
```

`section` 可填 `reading`、`training`、`journal` 或 `photos`。`book` 和 `author` 适用于读书，可以省略。正文支持 Markdown 图片，例如 `![照片说明](/assets/photos/example.jpg)`。

需要封面时，在文件头加 `cover: /assets/photos/example.jpg` 和 `cover_alt: "照片说明"`。相册可用以下格式保存多张照片，文章页会显示可点开大图的照片组。

```yaml
photos:
  - src: /assets/photos/example.jpg
    alt: "照片描述"
    caption: "可选的图注"
```

## 发布设置

GitHub 仓库 **Settings → Pages → Deploy from a branch → main → / (root)**。本地预览可用 `bundle install` 和 `bundle exec jekyll serve`。

本站封面图来自 Unsplash，替换路径为 `assets/images/cover.jpg`。
