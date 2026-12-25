# DSH 插件工作区

个人 DeepSeek Harness（DSH）插件源码集合。每个插件放在独立的子目录中，目录本身就是一个可以直接安装的 DSH bundle。

## 插件

| 目录 | 包名 | 版本 | 说明 |
| --- | --- | --- | --- |
| [dsh-session-overview](./dsh-session-overview) | `@local/session-overview-sidebar` | 1.0.0 | 会话概览侧栏：左侧“聊天”区、工作区/Git 概览、DeepSeek 余额、子智能体与按会话的 MCP 开关。 |

各插件的功能、数据来源和限制见其目录内的 README。

## 在其他电脑上安装

前置条件：这台电脑已安装 DeepSeek Harness（当前开发环境为 0.4.0-alpha.1）和 Git。本仓库是私有仓库，因此需要先在这台电脑上登录有权限的 GitHub 账号。

> 私有仓库直接用 Git 地址安装时，这台电脑的 Git 必须已经能通过 HTTPS 访问该仓库（已配置 GitHub 凭据）；否则请先按方法一克隆，再从本地目录安装。DSH/pnpm 在安装时禁用了终端交互，不会弹出账号密码输入。

### 方法一：克隆后从本地目录安装（推荐）

```bash
gh auth login          # 如果还没登录 GitHub
gh repo clone 404-BugNotFound/dsh-plugins ~/dsh-plugins
```

已经配置好 Git 凭据时也可以用：

```bash
git clone https://github.com/404-BugNotFound/dsh-plugins.git ~/dsh-plugins
```

然后打开 DSH 的 **插件（Plugins）→ 添加插件（Add plugin）**，填入插件目录的**绝对路径**。例如：

- Windows：`C:\Users\<你的用户名>\dsh-plugins\dsh-session-overview`
- macOS：`/Users/<你的用户名>/dsh-plugins/dsh-session-overview`
- Linux：`/home/<你的用户名>/dsh-plugins/dsh-session-overview`

安装完成后确认插件已启用。如果界面没有立即更新，刷新页面或重启 DSH。

### 方法二：让 DSH 直接从 GitHub 安装

把下面这条地址完整粘贴到 DSH 的 **插件 → 添加插件** 输入框（安装仓库 `main` 分支里的 `dsh-session-overview` 子目录）：

```text
https://github.com/404-BugNotFound/dsh-plugins.git#main&path:/dsh-session-overview
```

也可以在 DSH 会话中让智能体执行：

```text
plugin_manager install_bundle target: "https://github.com/404-BugNotFound/dsh-plugins.git#main&path:/dsh-session-overview"
```

需要固定版本时，把 `main` 换成某次提交的完整 40 位 SHA。地址中的 `&path:` 是 pnpm 用来选择仓库子目录的参数，请把整条地址作为一条内容输入。

从私有仓库直接安装需要这台电脑的 Git 已配置 GitHub 凭据（例如先执行 `gh auth login`，再执行 `gh auth setup-git`）；如果 Git 拉取失败，用方法一克隆后安装即可。

### 常见问题：`could not read Username for 'https://github.com': terminal prompts disabled`

这表示这台电脑的 Git 没有可用的 GitHub HTTPS 凭据，而 pnpm 在安装时又不会弹出登录提示。私有仓库不能用匿名 HTTPS 拉取。

先在这台电脑上配置凭据（macOS 示例，其他系统同理）：

```bash
gh auth login
gh auth setup-git
git ls-remote https://github.com/404-BugNotFound/dsh-plugins.git
```

最后一条能列出仓库的引用后，回到 DSH 重试 **添加插件**。

如果这台电脑只能通过 SSH 访问 GitHub（先确认 `ssh -T git@github.com` 成功），也可以按 pnpm 的提示在本机改写 GitHub 的 HTTPS 地址：

```bash
git config --global url."git@github.com:".insteadOf "https://github.com/"
```

或者直接使用方法一：先 `gh repo clone`，再从本地目录安装，不需要 pnpm 访问 GitHub。

> 安装时出现的 pnpm `Update available` 提示与本错误无关。

## 开发

- 每个插件目录自带 `package.json` 和 DSH 插件清单（`dsh.bundle` / `dsh.client`），当前插件是纯 JavaScript，没有构建步骤。
- 本机开发时，在 DSH 的 **插件 → 添加插件** 中选择插件目录，会以 `link:` 方式安装。修改源码后刷新页面或重启 DSH 即可生效。
- 运行某个插件的测试：

```powershell
cd dsh-session-overview
npm test
```

- 新增插件：在本工作区新建独立的子目录，让该目录本身成为可安装的 DSH bundle，并在上面的“插件”表格中登记。
