# 润府 143 · 住宅三维工作台

本地运行的住宅三维编辑器，包含可继续编辑的全屋白模、户型图纸、家具库、尺寸校核和多视角设计方案。

![客厅日景，示意方案](./outputs/润府143-日夜方案/日景/01-客厅望向地台.png)

[当前白模存档](./Models/Projects/runfu143/current.json) · [使用说明](./outputs/本次交付/使用说明.txt) · [模型索引](./模型索引.md) · [灯光与日夜方案 PDF](./outputs/润府143-日夜方案/设计修改方案.pdf)

## 在 Windows 上打开

1. 下载整个仓库并解压到可写目录，或运行 `git clone --depth 1 https://github.com/MonsterMoriarty/Runfu143.git`。
2. 双击根目录的 `打开三维工作台.cmd`。启动程序使用随附的 Windows Python 运行环境。浏览器地址为 <http://127.0.0.1:48773/>。
3. 保留服务窗口。修改后等网页显示“已写入本机”再关闭。若另一份工作台已占用同一端口，先关闭那份服务。

工作台从本机读取模型和保存修改。PNG 出图、GLB 导入导出可在本机完成。SKP 转换需要本机安装兼容的 SketchUp，项目按 SketchUp 2022 配置。外部全景对照需要网络。

## 白模和存档

- [Models/Projects/runfu143](./Models/Projects/runfu143) 保存此户型的状态。默认全高 2700 mm。网页用 `original/baseline.json`、`current.json` 和 `assets/` 共同还原场景。
- [Models/Library](./Models/Library) 是共享的自定义家具库。[DesignLibrary/models](./DesignLibrary/models) 存放单独建模的家具和构件。
- 每个项目独立保存。完整备份请复制整个 `Models` 目录。下载副本后的新修改只在本机保存，不会自动传到 GitHub。
- 图片和交付模型是不同设计阶段的快照。继续编辑以项目存档为准。

## 编辑和出图

打开“移动”可直接拖动主体、推拉尺寸，并查看与墙柱、门、窗和地台的四向平面净距。可添加文字框、镜像家具、开洞补墙。通过“存档与导出”下载模型或导出平面俯视、轴测、反向轴测 PNG。

| 目录 | 内容 |
| --- | --- |
| [inputs](./inputs) | DWG 图纸和平面参考图 |
| [outputs/Studio3](./outputs/Studio3) | 浏览器编辑器、Python 服务和 Windows 运行环境 |
| [本次交付](./outputs/本次交付) | 交付时的 GLB、SKP、Blender 文件和校核报告 |
| [三套配色](./outputs/三套配色预览) | 陶土烟橡、靛蓝黄铜、苔绿梅紫的对照图 |
| [日夜方案](./outputs/润府143-日夜方案) | 日景、夜景、灯位、机位及 Blender 场景 |
| [work/v3](./work/v3) | 编辑器构建、交互逻辑和检查脚本 |

## 重建编辑器

安装 Python 3 和 Node.js 后，在仓库根目录执行以下命令。

```powershell
Set-Location work
python v3/build.py
node --check ../outputs/Studio3/app.js
node v3/movement.cjs
python v3/check-sheets.py
```

构建更新编辑器前端，保留 `Models` 下的存档。离线渲染、旧版迁移和部分专项检查脚本还需 Blender、原始开发资源或测试样本。

公开版不含本机自动保存历史、测试副本、第三方参考图库和笔记、重复压缩包或离线渲染开发环境。随附组件沿用各自的许可。模型和图纸用于设计沟通，现场施工前请复核尺寸。

