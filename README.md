# 中国经济发展可视化

一个基于 React、Vite、ECharts、D3 和 Three.js 的交互式中国经济数据可视化项目。项目整合全国长期趋势、省级年度数据、台湾地区指标、国际 GDP 对比和数据来源说明，用于展示中国经济规模扩张、产业结构变化、区域分化和国际位置演变。

## 功能概览

- 全国经济趋势：展示 GDP 总量、人均 GDP、实际增速和三次产业结构变化。
- 省级交互地图：支持按年份查看地区指标，点击省份查看详情。
- 3D GDP 地图：用 Three.js 展示省级 GDP 柱体和交互提示。
- 动态排行榜：展示 1978-2025 年省级 GDP 排名变化。
- 区域发展分析：包含总量与人均水平散点图、省级深度探索等视图。
- 国际对比：按美元现价口径展示中国与主要经济体 GDP 对比。
- 数据下载：提供省级经济数据 Excel 和数据来源清单 CSV。

## 技术栈

- React 19
- TypeScript
- Vite 7
- ECharts / echarts-for-react
- D3
- Three.js
- Framer Motion
- Vitest

## 数据说明

项目内置数据位于 `src/data/`，下载用工作簿位于 `outputs/`。数据来源包括：

- 国家统计局国家数据：年度数据、分地区年度数据
- World Bank World Development Indicators
- IMF World Economic Outlook Database
- 行政院主计总处统计资料
- DataV GeoAtlas 中国省级边界 GeoJSON

注意：本项目数据主要用于前端可视化展示。跨来源、跨币种和跨时期口径存在差异，正式研究或发布前应回溯原始统计表逐项复核。

## 本地运行

安装依赖：

```bash
npm install
```

启动开发服务器：

```bash
npm run dev
```

默认访问地址：

```text
http://127.0.0.1:5173/
```

## 常用脚本

```bash
npm run dev      # 启动本地开发服务器
npm run build    # TypeScript 检查并构建生产版本
npm run preview  # 预览生产构建
npm run test     # 运行 Vitest 测试
```

## 项目结构

```text
src/
  components/     # 页面组件、图表和地图
  config/         # 图表配置
  data/           # 内置 CSV、GeoJSON 和数据源元信息
  hooks/          # 播放年份等交互状态
  lib/            # 数据加载、转换和测试
  utils/          # 格式化工具
outputs/          # 可下载的数据工作簿
```

## 构建

```bash
npm run build
```

构建产物会输出到 `dist/`，该目录不纳入版本控制。
