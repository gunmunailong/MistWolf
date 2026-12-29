<img src="icon.png" alt="雾夜狼踪" width="100" align="right">

# 雾夜狼踪 · MistWolf

在 12 人中找出藏身的狼。白天能知道一组人里有几只狼。你能在最后一名好人倒下前找出所有狼吗？

## 下载试玩 · v2.0.0

| 平台 | 下载 | 使用方法 |
| --- | --- | --- |
| 安卓 8.0 及以上 | [下载 APK](https://github.com/gunmunailong/MistWolf/raw/refs/heads/main/downloads/MistWolf-2.0.0.apk) | 安装后打开，使用系统 WebView |
| Windows 64 位 | [下载安装包](https://github.com/gunmunailong/MistWolf/raw/refs/heads/main/downloads/MistWolf-2.0.0-Setup-x64.exe) | 双击安装，再次运行可更新或卸载 |
| 浏览器 | [下载单文件网页版](https://github.com/gunmunailong/MistWolf/raw/refs/heads/main/index.html) | 保存到本地，用浏览器打开 |

三种版本都可离线游玩，无需注册。下载游戏请直接点击上表，免去下载整个源码包的步骤。

本版已通过 2,500 局模拟对局、安卓包签名与内容校验、Windows 模拟安装测试。尚未完成真机安装和画面验收。Windows 安装包未签名，安卓包使用项目自签名证书。[查看 SHA-256 校验值](downloads/SHA256SUMS.txt) · [反馈问题](https://github.com/gunmunailong/MistWolf/issues)

## 五种模式

每局 12 人，从夜晚开始。首次打开默认选择经典模式，之后记住最近的选择。

| 模式 | 狼数 | 每晚行动 | 白天查验 |
| --- | ---: | --- | --- |
| 新手 | 3 | 狼群共一刀 | 4 人 |
| 经典 | 4 | 狼群共一刀 | 每轮任选 2、3 或 4 人 |
| 专家 | 4 | 狼群共一刀 | 3 人 |
| 简单 | 3 | 每只狼各一刀 | 4 人 |
| 困难 | 4 | 每只狼各一刀 | 4 人 |

1. **夜晚**　点任一存活格揭晓死者，只公布编号。每晚一刀时系统随机选一只存活的狼行动。每狼一刀时所有狼同时行动，目标重复只死一人。新局可选「可误杀同伴」或「只袭击好人」。
2. **查验**　选择存活者，确认后得知其中的狼数。每轮可查一次，存活人数少于本模式的最低查验人数时跳过。
3. **处决**　处决后公开身份。处决到狼可继续，处决到好人则停止，也可以放弃。狼全部死亡即胜，全部好人死亡即败。

## 2.0 标注指南

- 点 A～F 颜色，选择 **1～4 格**，可只涂色，也可记录确数或范围。不同颜色允许重叠，格子底部显示组别字母。数字上限随组内人数调整。
- 例如查到四人中有两狼，点「标记本次」并保存到 A。次日其中一人夜亡，点 A 再点空色 B，取消死者，选「范围」依次点 1 和 2，保存后 A 保留原始记录，B 记下剩余三人中有 1～2 狼。
- 点已有颜色可修改或删除整组。橡皮只清数字。行末可填 0～4。查验和处决阶段结束前都能标注，已选目标会保留。夜间只能查看。

## 版本更新

2.0.0 保留 1.0.1 的简单和困难模式，增加新手、经典、专家及新版标注。暂未加入评分系统。安卓使用与 1.0.1 相同的签名，可直接尝试覆盖更新。Windows 可用新安装包选择更新。在同一存储位置读取到有效的 1.0.1 存档时，会按原模式和夜晚规则继续游戏。

进度保存在当前浏览器或应用的本地存储中。单机身份数据保存在设备本地。标题采用 Noto Serif CJK SC 子集，字体许可见 HTML 文件末尾。

运行回归测试需 Node.js，执行 `node test.cjs`。打包源代码见 android 和 windows 文件夹。私钥没有包含在项目中。

## 本地构建

在 x86-64 Linux 上使用 Python 3、cryptography、GCC 和支持 i386pep 的 GNU binutils。以下命令在项目根目录执行。

```sh
python3 windows/build.py
gcc -fshort-wchar -no-pie -o build/test-setup windows/test-win32.c build/win/setup.o build/win/data.o
./build/test-setup
python3 android/build.py ../mistwolf-private
java android/Verify.java build/MistWolf-2.0.0.apk index.html
```

Windows 输出在 build/win 下，当前用户安装，优先通过 Edge 打开本地游戏文件，没有检测到 Edge 时交给默认浏览器。再次打开安装包可更新或卸载。安装包没有商业代码签名。测试程序使用模拟的 Win32 调用，发布前仍需在 Windows 验收。

安卓输出在 build 下，最低 API 26，目标 API 34。使用系统 WebView 和打包的本地 HTML，无网络权限。为减少构建依赖，构建脚本直接生成单 Activity 的 DEX、二进制清单和资源表，用 APK v2 签名。验证工具需完整 JDK 17 或更高版本，检查签名、游戏内容、对齐和 DEX 校验值，不替代真机安装。

首次运行安卓打包命令会在作为参数传入的目录创建签名私钥和证书。请保存在仓库以外，切勿公开。构建升级版需使用同一签名密钥并递增 versionCode。重新生成的密钥不能用于覆盖安装此前其他密钥签名的版本。
