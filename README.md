# 枫穹 · Maple Canopy

仰望红枫，等一阵风。枝梢随风起伏，偶尔有一两片叶子飘过右下角的光斑。

**[在线打开壁纸](https://taylor1007.github.io/maple-canopy/)** · [下载离线 HTML](https://github.com/Taylor1007/maple-canopy/releases/latest/download/Maple-Canopy.html) · [下载 Windows Lively 包](https://github.com/Taylor1007/maple-canopy/releases/latest/download/Maple-Canopy-Lively.zip) · [观看 12 秒视频](https://github.com/Taylor1007/maple-canopy/releases/latest/download/Canopy.mp4)

[![枫穹动态壁纸预览](preview.jpg)](https://taylor1007.github.io/maple-canopy/)

## 使用

- **浏览器**　打开上方在线链接，或下载 HTML 后用 Chrome 或 Edge 打开。无需安装依赖。移动鼠标或轻触屏幕可唤出右下角控制栏。
- **Windows 桌面**　安装 [Lively Wallpaper](https://github.com/rocksdanister/lively)，将上方的 `Maple-Canopy-Lively.zip` 直接拖入 Lively，无需解压。请使用发布页里的壁纸包，仓库的 Source code ZIP 用于开发。
- **静态图**　可直接保存[红枫底图](src/assets/crown.png)。

| 快捷键 | 浏览器操作 |
| --- | --- |
| W | 吹阵风 |
| 空格 | 播放或暂停 |
| F | 切换全屏（支持全屏的浏览器） |

在设置中可以调节风力、柔光和帧率。页面在后台时会暂停动画，系统选择减少动态时默认暂停，WebGL 2 不可用时会显示静态底图。若桌面版因系统减少动态设置而静止，可尝试打开浏览器版并手动播放。

还可以打开[聊天界面效果演示](https://taylor1007.github.io/maple-canopy/#demo)。这是独立的视觉原型，不会安装到 Codex，也不连接任何聊天服务。演示消息只保留在当前页面，设置偏好保存在本机。

## English

**[Open the live wallpaper](https://taylor1007.github.io/maple-canopy/)** or download the [standalone HTML](https://github.com/Taylor1007/maple-canopy/releases/latest/download/Maple-Canopy.html) and open it in a browser. Press **W** for wind, **Space** to pause, or **F** for fullscreen. Move the pointer or tap for controls.

On Windows, drag the [Lively ZIP](https://github.com/Taylor1007/maple-canopy/releases/latest/download/Maple-Canopy-Lively.zip) directly into [Lively Wallpaper](https://github.com/rocksdanister/lively/wiki/Lively-Wallpaper-File). The desktop package hides the controls. WebGL 2 enables animation. A still image is shown when WebGL 2 is unavailable.

## 构建

使用 Node.js 22 执行 `node build.mjs`，无须安装额外依赖。生成的 `index.html` 用于静态托管，`dist/Maple-Canopy.html` 可以离线使用。把 `dist/lively/` 里的三个文件直接压缩到 ZIP 根目录即可制作 Lively 包。

底图与透明叶片纹理由 AI 生成。实时动画使用 WebGL 2 绘制独立叶片网格和细枝，并计算摇曳、飘落和光照。发布页的 MP4 是实时效果的短片，未做无缝循环。欢迎下载用作个人壁纸。
