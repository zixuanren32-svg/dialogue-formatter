# Dialogue Formatter

一个跨平台桌面端文本格式化工具，用于提取被中文/日文直角引号 `「」` 包裹的台词内容。默认界面语言为日语，可切换中文。

## 功能

- 支持直接粘贴文本。
- 支持导入 `.doc`、`.docx`、`.md`、`.txt` 文件。
- 仅提取 `「」` 中的正文内容，并删除引号。
- 每段台词之间插入两个换行符。
- 支持跨行台词和同一段文本中的多个 `「」`。
- 不支持嵌套台词，嵌套内容会按普通文本处理。
- 未检测到引号时输出为空，并提示 `未检测到台词`。
- 对未闭合开始引号、未匹配结束引号进行警告，忽略不完整内容。
- 支持一键复制、保存为 `.txt` 文件。
- 默认保存文件名格式：`dialogue_output_YYYYMMDD_HHMMSS.txt`。
- 保存最近 10 次操作记录，所有数据仅保存在本地。

## 技术方案

- Electron
- React
- TypeScript
- Vite
- mammoth：提取 `.docx` 正文
- word-extractor：尽力提取 `.doc` 正文

`.doc` 是旧版 Word 二进制格式，个别复杂或损坏文件可能无法完整提取。遇到这类文件时，建议先用 Word/WPS 转为 `.docx`。

## 本机运行

当前电脑的普通终端里暂时没有全局 `npm`，但 Codex 自带运行时里有 Node 和 `pnpm`。在这台机器上建议先执行：

```bash
export PATH="/Users/zixuan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
PNPM="/Users/zixuan/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm"
```

首次安装依赖：

```bash
$PNPM install
```

如果 Electron 下载慢或失败，可以使用已验证可用的镜像命令：

```bash
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ \
ELECTRON_CUSTOM_DIR='v{{ version }}' \
ELECTRON_CUSTOM_FILENAME=electron-v33.4.11-darwin-arm64.zip \
$PNPM install --config.confirm-modules-purge=false
```

开发运行：

```bash
$PNPM dev
```

生产构建后启动桌面应用：

```bash
$PNPM build
$PNPM start
```

如果你之后安装了标准 Node.js LTS 和 pnpm，也可以直接使用：

```bash
pnpm install
pnpm dev
```

启动后会打开 Electron 桌面窗口。

## 测试

```bash
pnpm test
```

## 构建渲染层

```bash
pnpm build
```

## 打包

打包当前系统：

```bash
pnpm dist
```

macOS 打包：

```bash
pnpm dist:mac
```

默认 macOS 产物是 `.zip`，因为部分 macOS 环境会限制 `hdiutil` 生成 `.dmg`。如果需要单独尝试 DMG：

```bash
pnpm dist:mac:dmg
```

Windows 11 打包建议在 Windows 11 机器上执行：

```bash
pnpm install
pnpm dist:win
```

也可以把项目上传到 GitHub，然后在 Actions 里运行 `Build Windows` 工作流。构建完成后，在 workflow 页面下载 `dialogue-formatter-windows` artifact，把里面的 `.exe` 安装包或 `.zip` 发给 Windows 用户即可。

产物会输出到 `release/` 目录。macOS 通常会生成 `.dmg` 和 `.zip`，Windows 通常会生成安装包和 `.zip`。

## 代码结构

```text
src/
  main/          Electron 主进程：导入、保存、剪贴板
  preload/       安全桥接 API
  renderer/      React 桌面界面
  shared/        台词提取规则和文件名工具
test/            核心规则测试
scripts/         本地开发启动脚本
```

后续增加新格式化规则时，优先放在 `src/shared/`，再由界面调用。
