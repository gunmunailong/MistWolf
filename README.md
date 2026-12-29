<img src="icon.png" alt="雾夜狼踪" width="100" align="right">

# 雾夜狼踪 · MistWolf

在 12 人中找出藏身的狼。每轮只能查 4 个人，你能凭几组数字锁定它们吗？

## 下载试玩 · v1.0.1

| 平台 | 下载 | 使用方法 |
| --- | --- | --- |
| 安卓 8.0 及以上 | [下载 APK](https://github.com/gunmunailong/MistWolf/raw/refs/heads/main/downloads/MistWolf-1.0.1.apk) | 安装后打开，使用系统 WebView |
| Windows 64 位 | [下载安装包](https://github.com/gunmunailong/MistWolf/raw/refs/heads/main/downloads/MistWolf-1.0.1-Setup-x64.exe) | 双击安装，再次运行可更新或卸载 |
| 浏览器 | [下载单文件网页版](https://github.com/gunmunailong/MistWolf/raw/refs/heads/main/index.html) | 保存到本地，用浏览器打开 |

三种版本都可离线游玩，无需注册。下载游戏请直接点击上表，免去下载整个源码包的步骤。

这是首个公开测试版，安装包尚未经过真机验证。Windows 安装包未签名，安卓包使用项目自签名证书。[查看 SHA-256 校验值](downloads/SHA256SUMS.txt) · [反馈问题](https://github.com/gunmunailong/MistWolf/issues)

## 玩法

简单模式 3 狼，困难模式 4 狼。每局从夜晚开始。

1. 点存活格揭晓昨夜死者。每只狼独立随机选目标，允许重复。新局可选是否误杀同伴。夜亡只公开编号。
2. 每轮选 4 名存活者，查验其中的狼数。存活不足 4 人时跳过查验。
3. 处决后公开身份。处决到狼可继续，处决到好人则停止，也可以放弃。狼全部死亡即胜，全部好人死亡即败。

行末能填写 0～4。选择颜色后点四格即可标记一组，不同组可重叠。查验后点“标记本次”可带入查验结果。结束阶段前可修改笔记，夜间只能查看。

## 1.0.1

新局偏好与旧局规则分别保存和显示。损坏存档跳过加载，空目标列表有保护。涂色时保留选人提示。结算独立显示处决和夜亡狼数，使用独立页面避免连续关闭弹窗后卡住。

进度保存在当前浏览器或应用的本地存储中。单机身份数据保存在设备本地。标题采用 Noto Serif CJK SC 子集，字体许可见 HTML 文件末尾。

运行回归测试需 Node.js，执行 `node test.cjs`。打包源代码见 android 和 windows 文件夹。私钥没有包含在项目中。

## 本地构建

在 x86-64 Linux 上使用 Python 3、cryptography、GCC 和支持 i386pep 的 GNU binutils。以下命令在项目根目录执行。

```sh
python3 windows/build.py
gcc -fshort-wchar -no-pie -o build/test-setup windows/test-win32.c build/win/setup.o build/win/data.o
./build/test-setup
python3 android/build.py ../mistwolf-private
java android/Verify.java build/MistWolf-1.0.1.apk index.html
```

Windows 输出在 build/win 下，当前用户安装，优先通过 Edge 打开本地游戏文件，没有检测到 Edge 时交给默认浏览器。再次打开安装包可更新或卸载。安装包没有商业代码签名。测试程序使用模拟的 Win32 调用，发布前仍需在 Windows 验收。

安卓输出在 build 下，最低 API 26，目标 API 34。使用系统 WebView 和打包的本地 HTML，无网络权限。为减少构建依赖，构建脚本直接生成单 Activity 的 DEX、二进制清单和资源表，用 APK v2 签名。验证工具需完整 JDK 17 或更高版本，检查签名、游戏内容、对齐和 DEX 校验值，不替代真机安装。

首次运行安卓打包命令会在作为参数传入的目录创建签名私钥和证书。请保存在仓库以外，切勿公开。构建升级版需使用同一签名密钥并递增 versionCode。重新生成的密钥不能用于覆盖安装此前其他密钥签名的版本。
