# 自动发布规范

适用于另一台电脑、脚本或 Skill 向 `N0MoreToSay/n0moretosay.github.io` 自动发布。目标是 `main` 分支的仓库根目录。站点按日期展示各栏目最新条目。

## 文件与栏目

| 内容 | 路径 |
| --- | --- |
| 一篇文章、读后感、训练手记或相册 | `_entries/<slug>.md` |
| 该条内容的图片 | `assets/photos/<slug>/01.jpg`、`02.webp` 等 |

`slug` 使用小写英文字母、数字和短横线，建议用 `yyyy-mm-dd-来源-条目标识`，例如 `2026-12-23-weread-reading-note-01`。首次生成后，在发布端保存来源条目 ID 与 slug 的映射。修改标题、修改正文或重试时都沿用原路径。同一本书的多篇感悟各有自己的条目 ID。不要把账号 ID 或其他私人标识写进文件名。

| `section` | 发布内容 |
| --- | --- |
| `reading` | 读后感、选定的微信读书笔记 |
| `training` | 训练手记、选定的训练摘要和照片 |
| `journal` | 随笔、近况、普通文章 |
| `photos` | 单独发布的照片或相册 |

新栏目需先在站点增加栏目定义和页面。发布脚本遇到不认识的栏目值时应报错。

## Markdown 格式

文件使用 UTF-8，开头是两个 `---` 围起来的 YAML 字段，后面是 Markdown 正文。标题和摘要中的冒号、引号等由 YAML 序列化器处理。日期写成带引号的 `"YYYY-MM-DD"`，使用首次公开发布的日期。

| 字段 | 要求 |
| --- | --- |
| `title` | 必填，标题 |
| `section` | 必填，只能用上表中的值 |
| `date` | 必填，公开日期 |
| `summary` | 可选，首页和栏目页上的一句话摘要 |
| `book`、`author` | 可选，书名和作者，用于 `reading` |
| `cover`、`cover_alt` | 可选，封面路径及描述。相册应提供一张封面 |
| `photos` | 可选，封面之外的照片列表。每张填写 `src`，可填 `alt` 和 `caption` |

图片路径用站点根路径，如 `/assets/photos/<slug>/01.jpg`；Git 提交里的文件路径去掉开头的斜杠。正文也可以用 `![描述](/assets/photos/<slug>/03.jpg)` 引用图片。封面已经显示在正文上方，同一张图片只需要放在一个位置。

正文用 Markdown 段落、标题、列表和引用。避免原始 HTML、Jekyll Liquid 指令和带临时授权参数的图片 URL。发布前确认文章里的本地图片已存在，或者与文章一起提交。

### 微信读书示例

文件路径为 `_entries/2026-12-23-weread-reading-note-01.md`。

```markdown
---
title: "读完《小王子》之后"
section: "reading"
date: "2026-12-23"
summary: "重新读到离别的一段，记下这次的感受。"
book: "小王子"
author: "安托万·德·圣埃克苏佩里"
---

在这里填写选定的感悟。
```

微信读书同步留在来源电脑。只有明确选中公开的读后感才生成站内条目。全量书架、阅读进度、私人划线和 Cookie 留在来源电脑。训练记录同理，只写入你选定的手记、摘要和公开照片。

### 相册示例

文件路径为 `_entries/2026-12-23-winter-walk.md`，两张图片放到 `assets/photos/2026-12-23-winter-walk/`。

```markdown
---
title: "冬日散步"
section: "photos"
date: "2026-12-23"
summary: "傍晚散步时拍下的两张照片。"
cover: "/assets/photos/2026-12-23-winter-walk/01.jpg"
cover_alt: "夕阳照在路边的树上"
photos:
  - src: "/assets/photos/2026-12-23-winter-walk/02.jpg"
    alt: "小路尽头的背影"
    caption: "回家的路上"
---

随手拍于傍晚。
```

训练手记可用同样的封面和配图字段，将 `section` 改为 `training`，把公开的训练摘要和心得放在正文。纯文字随笔用 `journal`，省略图片字段。

## 令牌与提交

1. 为发布电脑创建只授权这一仓库的 GitHub 细粒度访问令牌，仓库权限选 `Contents: Read and write`。令牌存于本机凭据管理器，运行时读入。禁止写入仓库、正文、文件 URL 或日志。脚本只改动自己管理的内容文件和配图。
2. 读取最新 `main`。确认相同来源条目沿用原路径，确认同路径内容属于该发布任务。字节相同就跳过。手动改过的文章有冲突时保留远端内容，并报告冲突。
3. 把同一篇的文章和新增图片放在一个 Git 提交里。用 Git 时正常推送，拒绝更新则先检查最新分支。用 GraphQL 时沿用站内编辑器的 `createCommitOnBranch` 和 `expectedHeadOid`，将 Markdown 和图片分别作为文件添加项。禁止 force push。
4. 记录提交 SHA，检查 Pages 部署结果。正常条目的网页路径为 `/entries/<slug>/`。请求超时先检查远端原路径，确认是否已经提交，再决定是否重试。

提交到公开仓库的素材也会公开。草稿、微信读书原始导出、健身 App 原始数据和访问凭据留在发布电脑。

## 阅读与训练数据

活动记录是整份公开数据，和文章分开提交。同步端先筛出允许公开的条目，再写入以下两个文件。读书和训练可以分别更新。同一天未采集到数据时省略当天，明确没有阅读时填写 `minutes: 0`。日期统一用带引号的 `YYYY-MM-DD` 字符串，时长和数值使用 YAML 数字。

### 阅读数据 `_data/reading.yml`

```yaml
updated_on: "2026-12-23"
days:
  - date: "2026-12-22"
    minutes: 46
    books:
      - title: "小王子"
        minutes: 46
  - date: "2026-12-23"
    minutes: 0
current_books:
  - id: "the-little-prince"
    title: "小王子"
    author: "安托万·德·圣埃克苏佩里"
    updated_on: "2026-12-22"
    started_on: "2026-12-20"
    progress_percent: 65
    minutes: 86
finished_books:
  - id: "the-old-man-and-the-sea"
    title: "老人与海"
    author: "海明威"
    finished_on: "2026-12-21"
```

- `days` 每天一条，`date` 和 `minutes` 必填。`books` 可按书列出当天的阅读分钟数。
- 书目用公开且稳定的 `id`，完读后移到 `finished_books` 并沿用原 ID。书名为 `title`，在读按 `updated_on` 排序，读完按 `finished_on` 排序。
- 可选 `cover` 指向公开封面，例如 `/assets/photos/books/the-little-prince.jpg`。`progress_percent` 的范围为 0 到 100。`minutes` 表示这本书的累计分钟数。
- 发布关联文章时，在文章的 YAML 头部写 `section: "reading"` 和同一本书的 `book_id`。可以加 `reading_kind`，取值 `reflection`（心得）、`review`（书评）或 `comment`（短评）。同一本书可以关联多篇文章。

### 训练数据 `_data/training.yml`

```yaml
updated_on: "2026-12-23"
sessions:
  - date: "2026-12-23"
    title: "上肢力量训练"
    minutes: 55
    focus: "胸部、背部"
    volume_kg: 2880
    note: "记录当天的训练感受。"
    exercises:
      - name: "杠铃卧推"
        sets:
          - weight_kg: 60
            reps: 8
            rpe: 8
            rest_seconds: 120
          - weight_kg: 60
            reps: 7
        note: "记录动作调整。"
      - name: "坐姿划船"
        set_count: 3
```

- 每次训练填写 `date` 和 `title`。可选 `minutes`（分钟）、`distance_km`（公里）、`volume_kg`（公斤）、`calories_kcal`（千卡）、`avg_hr_bpm` 和 `max_hr_bpm`（次/分），以及 `focus`、`note`。
- 动作填 `name`。可以只填 `set_count`，也可以用 `sets` 逐组记录 `weight_kg`、`reps`（次）、`seconds`、`distance_m`（米）、`rpe`、`rest_seconds` 和 `note`。同一动作有逐组明细时，汇总以实际列出的组数为准。
- 训练日志可用 `entry: "/entries/<slug>/"` 链接到对应手记。图片放在手记里，和文章一起发布。
