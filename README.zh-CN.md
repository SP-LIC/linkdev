# linkdev：跨端联动开发工作流

[English](README.md) | 简体中文

让 AI 对照同一份契约，在多个端（例如客户端和服务器）上开发、审核、验证同一个功能的工作流。它不依赖任何具体的项目、语言或 AI 工具。

## 设计

**规则和项目信息分开。**

- 工作流（本仓库）：只有规则。定义阶段、关卡、产出文件和通过标准，不含任何项目的路径、命令或语言。
- 项目清单 `linkdev.yaml`：一个项目的事实。有哪几端、各端的规范入口、生成与验证命令、联调、QA 和交付条件。全员共用，不含本机路径。
- 本机设置 `linkdev.local.yaml`：各仓库在这台机器上的位置，以及这台机器做不了什么。每个使用者一份。

后两个文件放在项目的工作区里，由接入阶段生成。换项目时重新生成清单；新成员或新机器只需重新生成本机设置；技能本身始终不变。

**契约是中心。** 各端之间的约定（协议、错误码、时序、配置结构）写在变更目录的 `contract.md` 里，先于任何一端的代码确定下来。配置字段的含义以负责人给的真实样例值为准；关于现有代码的说法必须带上读到它的代码位置。

**两条路径，按改动大小选。** 小改动（几个字段或至多三条消息、不新增配置表、没有风险或拿不准的地方）走轻量路径：五个关卡，一个新会话。其余走完整路径，十一个关卡。两条路径都保留三件事：契约在改代码之前确认；验收由没有写这段代码的上下文来做；进度记在文件里。

**每个变更一本台账。** 要问负责人的问题、决定、豁免和延后、发现的问题、临时改动，都只在 `ledger.md` 里记一次，其他文档用编号引用。一件事决定一次，之后直接引用；同一个缺口不会在每个关卡重复提出。

**会话分工明确。** 只有负责人对话的那个会话可以启动阶段。审核和 QA 在新的上下文里进行，不修改被审的内容，也不启动别的阶段。

**运行环境不固定。** 同一个项目里，有人用 Windows，有人用 Linux 或虚拟机。依赖特定环境的命令在清单里写明运行条件：条件满足时 AI 就在所在环境运行；不满足时到它能操作的另一个环境运行；两处都不行才交给人。流程不假设有几台机器。机器缺少的能力在它的 `linkdev.local.yaml` 里记一次。

**不绑定工具。** 技能是普通的 Markdown，文件头只有 `name` 和 `description` 两个字段，不依赖任何工具特有的机制。所有进度都记在文件里，换工具或换人之后可以接着做。

**用了代替手段必须写明。** 每一端按优先顺序列出验证手段。标了 `required:` 的手段不可用时停下；标了 `fallback:` 的手段在它前一条不可用时代替，报告里要写明什么不可用、代替手段检查了什么、哪些内容因此没有验证。需要那个缺失手段才能做的检查记为未执行，不记为通过。

**语言。** 技能用英文写。工作流产出的文档用清单里 `project.doc_language` 指定的语言写。

## 阶段

### 轻量路径

| 关卡 | 阶段 | 技能 | 产出 |
|---|---|---|---|
| G2 | 提案：契约和验收清单写在一份文档里，另加任务 | `linkdev-propose` | `proposal.md`、`tasks.md` |
| G5 | 负责人确认提案 | — | |
| G8 | 契约落地、实现、联调 | `linkdev-apply` | 代码 |
| G10 | 验收：代码审核和验收清单，在一个新会话里完成 | `linkdev-accept` | `acceptance.md` |
| G11 | 负责人同意归档 | `linkdev-archive` | 归档 |

走轻量路径的条件，以及改动超出范围时怎么切换到完整路径，见 `skills/linkdev/references/light-path.md`。轻量路径的代价是：提案里的错误要到验收时才发现，而不是在写代码之前。所以只要对配置含义或现有行为有拿不准的地方，就走完整路径。

### 完整路径

| 关卡 | 阶段 | 技能 | 产出 |
|---|---|---|---|
| — | 接入项目（每个项目一次） | `linkdev-onboard` | `linkdev.yaml`、`linkdev.local.yaml` |
| G1 | 需求准入审核 | `linkdev-intake` | `intake.md` |
| G2 | 提案 | `linkdev-propose` | `proposal.md`、`contract.md`、`design.md`、`specs/`、`tasks.md` |
| G3 | 测试用例 | `linkdev-testcases` | `testcases.md` |
| G4 | 提案审核 | `linkdev-review-spec` | `review-spec.md` |
| G5 | 负责人确认提案 | — | |
| G6 | 契约落地 | `linkdev-apply` | 契约源的改动、每一端的生成产物 |
| G7 | 逐端实现 | `linkdev-apply` | 代码，逐端验证 |
| G8 | 联调 | `linkdev-apply` | `integration.md` |
| G9 | 代码审核 | `linkdev-review-code` | `review-code.md` |
| G10 | QA | `linkdev-qa` | `qa-report.md` |
| G11 | 负责人同意归档 | `linkdev-archive` | 归档 |

关卡的条件没有全部满足时，只有每一项都被负责人决定的豁免或延后覆盖、并记在台账里，才可以勾选。

入口技能 `linkdev` 会判断一个变更处在哪个阶段、下一步做什么。

## 安装

linkdev 的用法和 OpenSpec 一样：命令装一次，然后在启动 AI 工具的目录里运行 `linkdev init`。需要 Node.js 16 或更高版本，没有其他依赖。

从本地克隆安装命令。私有仓库和公开仓库都可以这样装：

```
git clone <仓库地址> linkdev
npm install -g ./linkdev
```

命令链接到这个文件夹：请保留它，以后在里面 `git pull` 就能升级。如果仓库是公开的，下面这一行也可以，不用克隆：

```
npm install -g github:<owner>/<repo>
```

然后在启动 AI 工具的目录里运行：

```
linkdev init
```

`linkdev init` 把技能复制到该目录的工具文件夹里。在那里启动 AI 工具，让它使用 linkdev。

| 命令 | 作用 |
|---|---|
| `linkdev init [DIR]` | 把技能装进 `DIR`（默认是当前目录）。那里已有的工具文件夹（`.claude`、`.agents`）都会装；一个都没有时两个都装。同时确保工作区的 `.gitignore` 里列着 `linkdev.local.yaml` |
| `linkdev init --tools claude,agents` | 只为指定的工具安装 |
| `linkdev init --target <skills-dir>` | 另外装到一个技能目录，用于上面没列出的工具 |
| `linkdev init --workspace <path>` | 把这个目录链接到另一个仓库里的项目工作区 |
| `linkdev update [DIR]` | 在 `DIR` 里已安装 linkdev 的地方重装当前版本 |
| `linkdev status [DIR]` | 显示装了什么、是否找得到项目工作区 |
| `linkdev remove [DIR]` | 从 `DIR` 移除 linkdev 技能和工作区链接 |
| `linkdev check [CHANGE_DIR] [--full \| --listed]` | 检查变更目录里的不一致，见下文 |

安装类命令只动名为 `linkdev` 和 `linkdev-*` 的技能目录，同一文件夹里的其他技能不受影响。

**项目工作区。** 放 `linkdev.yaml` 的目录。默认是接入项目的那个仓库里的 `linkdev/`，和 `openspec/` 这类目录并列。如果同一个项目的另一个仓库里也要启动 AI 工具，在那里运行 `linkdev init --workspace <那个 linkdev 目录的路径>`；它会写一个只有一行的 `.linkdev-workspace` 链接，让技能找到同一份清单。AI 工具必须能访问工作区和每一端的目录。

所用工具不支持技能时，见 `skills/linkdev/references/without-skills.md`。

## 检查变更

```
linkdev check                 # 项目工作区里的每个变更
linkdev check <change-dir>    # 一个变更：放 gates.md 的目录
linkdev check --full          # 同时在每个仓库的每个文件里搜索 LINKDEV-TEMP
linkdev check --listed        # 只在登记过的和未推送的文件里搜索 LINKDEV-TEMP
```

它读变更目录里的文件，报告下面这些情况，并给出文件和行号：

- 已被某个决定替换、但在提案、契约、设计、规格、任务或测试用例里仍然出现的说法；
- 被引用但没有定义的台账编号；
- 关卡已勾选，但它标记下的任务没有勾选、也没有豁免覆盖；
- 还没有移除的临时改动，以及各仓库代码里仍然存在的 `LINKDEV-TEMP` 标记；
- 台账里的固定取值被写成了别的语言或拼错；
- 标为已关闭却没有写明由哪份报告复核的问题，以及修复者和复核者是同一个的问题（“Fixed by” 与关闭它的那份报告表头的 `by` 相同）；
- 报告头里 `stage` 或 `verdict` 的取值不认识；报告写着 `independent: false` 时给出提示；
- 无法解析的 JSON 代码块和 JSON 文件；
- 未回答的问题、等待复核的问题，作为提示列出。

发现问题时退出码为 1。它不修改任何东西。

**在哪里搜索 `LINKDEV-TEMP`。** 对 `linkdev.local.yaml` 里的每个仓库，它读这几类文件：与 `HEAD` 有差异的、未受管且没有被忽略的、上游分支还没有的提交改到的、台账的临时改动行里登记的。各仓库同时读取，每次运行只读一遍。读不了的文件会被跳过，例如被运行中的服务器占用的锁文件。

| 模式 | 读哪些文件 | 能发现 |
|---|---|---|
| `--listed` | 台账里登记的文件、未推送提交里的文件 | 登记过但没移除的改动；未推送提交里没登记的标记 |
| 默认 | 上面这些，加上与 `HEAD` 有差异的文件和未受管的文件 | 另外还有未提交工作里没登记的标记 |
| `--full` | 所有受管和未受管的文件 | 另外还有已提交并推送、但台账里没有登记的标记 |

默认模式对每个仓库要执行一次 `git status`。在本地磁盘上很快；工作目录在网络或共享文件系统上时很慢（经 sshfs 访问一个 28,000 个文件的仓库大约一分钟）。`--listed` 只读 `.git` 和登记过的文件，在那种环境下只要几秒，并且会在输出里说明它没有搜索什么。`--full` 读整个仓库。代码审核或验收开始之前、归档之前，用 `--full` 跑一次。

## 接入项目

1. 在启动 AI 工具的仓库里运行 `linkdev init`。
2. 在那里启动 AI 工具，让它运行 `linkdev-onboard`。它会探查每一端和共享契约源，创建 `linkdev/` 以及其中的 `linkdev.yaml` 和 `linkdev.local.yaml`，把清单里的命令实际运行一遍，并为每个缺口给出解决办法。AI 工具必须能访问每一端的目录。
3. 审阅并确认清单。需要你决定的缺口逐个答复；这台机器缺少的能力，一次决定好用什么办法代替。

## 多人、多项目

| 内容 | 位置 | 谁共用 |
|---|---|---|
| 工作流（本仓库） | 安装为 `linkdev` 命令 | 所有项目、所有人 |
| 工作区：`linkdev.yaml`、跨端变更文档 | 接入项目的那个仓库里的 `linkdev/` | 该项目的所有人 |
| `linkdev.local.yaml` | 在工作区里，被 git 忽略 | 每个使用者一份，不共用 |
| 安装的技能副本 | 每个运行过 `linkdev init` 的目录 | 该目录 |
| 各端代码、契约源 | 各自的仓库 | 不变 |

- **同一项目的另一位成员**：安装命令，取得放工作区的那个仓库，在那里运行 `linkdev init`，然后让 AI 执行 `linkdev-onboard` 的 “Machine setup” 一节，生成自己的 `linkdev.local.yaml`。
- **另一个项目**：在那个项目的仓库里运行 `linkdev init`，让 AI 运行 `linkdev-onboard`。本仓库不需要任何改动。
- **日常使用**：在运行过 `linkdev init` 的目录里启动 AI 工具，并让它能访问每一端的目录。

## 目录结构

```
skills/
  linkdev/                 入口；references/ 放共用的原则和约定，
                           templates/ 放清单和各个产出文件的模板
  linkdev-onboard/         接入项目、设置机器
  linkdev-intake/          需求准入
  linkdev-propose/         提案
  linkdev-testcases/       测试用例
  linkdev-review-spec/     提案审核
  linkdev-apply/           契约落地、逐端实现、联调
  linkdev-review-code/     代码审核
  linkdev-qa/              QA
  linkdev-accept/          轻量路径的验收
  linkdev-archive/         归档
bin/linkdev.js             linkdev 命令：init、update、status、remove、check
test/run.js                命令的测试，以及技能之间一致性的测试
package.json               包定义，版本号在这里
```

## 项目自己的审核、用例和 QA 定义

项目已经有自己的审核标准、用例生成规则或测试自动化时，技能不用改：把这些文件的位置登记在清单的 `roles` 和 `qa` 下，工作流会在通用做法之上应用它们。有三件事始终不变：关卡和产出位置不变；发现的问题记进台账；同一份内容不以两种格式各存一份。

## 规格引擎

清单里的 `spec.engine` 取下面之一：

- `openspec`：基础文档（提案、设计、规格、任务）和归档由 OpenSpec 处理；本工作流的其他文件放进同一个变更目录。
- `plain`：不依赖工具，按目录约定管理文件。

## 修改工作流

修改本仓库里的文件，运行 `npm test`，并提高 `package.json` 里的 `version`。`README.md` 和 `README.zh-CN.md` 的内容要保持一致。使用者更新自己的克隆（或重装命令），再在每个装了技能的目录里运行 `linkdev update`。不要改安装出来的副本：`linkdev update` 会覆盖它们。
