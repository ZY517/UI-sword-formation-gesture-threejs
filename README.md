# 万剑归宗 · 大庚剑阵 · 手势操控版

基于 Three.js + React Three Fiber 的全屏 3D 修仙飞剑阵网页特效，支持 MediaPipe 手势识别操控。

## 效果展示

- 300-800 把发光飞剑组成球形剑阵，沿球面轨道高速旋转
- 金色剑光、青绿色灵气、蓝紫色尾焰、粒子拖尾
- 动态深空星云背景（星尘、流星、空间裂隙）
- 三层旋转发光法阵圆环（符文、刻度和粒子流）
- 脉冲能量核心
- Bloom、Afterimage、Vignette、Chromatic Aberration、Noise 后期特效
- "万剑齐发"大招：飞剑收缩 → 爆射 → 冲击波 → 闪白 → 屏幕震动 → 重新聚合

## 运行方法

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

## 手势操控

| 手势 | 效果 |
|------|------|
| ✋ 张开手掌 | 剑阵扩散 |
| ✊ 握拳 | 剑阵聚合，能量核心增强 |
| ☝️ 食指点出 | 万剑齐发大招 |
| 👈 左右滑动 | 控制剑阵旋转方向和速度 |
| 🤲 双手张开 | 最大爆发状态 |
| 🙏 双手合拢 | 护体剑盾状态 |

> 点击右侧面板「开启摄像头」按钮激活手势识别。需要浏览器摄像头权限。
> 手势识别基于 MediaPipe Hands，支持 21 个关键点检测，含防抖和冷却机制。

## 控制面板

右侧玻璃拟态控制面板提供：
- 飞剑数量 (50-800)
- 剑阵半径 (2-20)
- 旋转速度 (0.05-3)
- Bloom 强度 (0-3)
- 拖尾强度 (0-2)
- 粒子数量 (500-5000)
- 高配/低配模式切换
- 聚合/扩散/万剑齐发/护体剑盾/重置/摄像头 控制按钮

## 性能说明

- 默认 300 把飞剑
- 高配模式：800 把飞剑 + 5000 粒子
- 低配模式：150 把飞剑 + 1000 粒子（移动端自动降级）

## 技术栈

- Vite 5 + React 18 + TypeScript
- Three.js + @react-three/fiber + @react-three/drei
- @react-three/postprocessing (Bloom, Vignette, ChromaticAberration, Noise, Afterimage)
- @mediapipe/tasks-vision (手势识别)

## 项目结构

```
sword-formation-gesture-threejs/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── README.md
├── src/
│   ├── main.tsx                  # 入口
│   ├── App.tsx                   # 主组件
│   ├── vite-env.d.ts
│   ├── components/
│   │   ├── SwordFormationScene.tsx  # 3D 场景编排
│   │   ├── SwordSwarm.tsx           # 飞剑群 (InstancedMesh)
│   │   ├── MagicCircle.tsx          # 法阵圆环
│   │   ├── EnergyCore.tsx           # 能量核心
│   │   ├── StarField.tsx            # 星空背景
│   │   ├── GestureController.tsx    # 手势控制器
│   │   ├── ControlPanel.tsx         # 控制面板 UI
│   │   └── CameraPreview.tsx        # 摄像头预览
│   ├── hooks/
│   │   ├── useHandGesture.ts        # MediaPipe 手势识别
│   │   └── useSwordFormation.ts     # 剑阵状态机
│   ├── utils/
│   │   ├── gestureUtils.ts          # 手势分类工具
│   │   └── mathUtils.ts             # 数学工具函数
│   └── styles/
│       └── global.css               # 全局样式
```

## 上传到 GitHub

```bash
# 初始化仓库
git init
git add .
git commit -m "init: 万剑归宗·大庚剑阵 手势操控版"

# 连接远程仓库并推送
git remote add origin https://github.com/你的用户名/sword-formation-gesture-threejs.git
git branch -M main
git push -u origin main
```

## 注意事项

- 需要现代浏览器（支持 WebGL 2.0 和 WebAssembly）
- 摄像头功能需要 HTTPS 或 localhost
- MediaPipe 模型从 CDN 加载，首次使用需要网络
- 移动端会自动启用低配模式
