import { memo, useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import ReactECharts from 'echarts-for-react';
import chinaGeoJson from '../../data/china-geo.json';
import { regions } from '../../data/regions';
import { chartStyle, optionBase, palette } from '../../config/chart';
import { formatMetricValue } from '../../lib/data';
import type { RegionMeta } from '../../types';
import { colorForGdpValue, gdpPieces, geoRegionByName, getRegionDisplayMetric } from './mapMetrics';

const CHINA_MAP_NAME = 'china-economy-map';
echarts.registerMap(CHINA_MAP_NAME, chinaGeoJson as any);

export const ChinaMapCanvas = memo(
  function ChinaMapCanvas({
    year,
    selectedCode,
    onSelect,
  }: {
    year: number;
    selectedCode: string;
    onSelect: (region: RegionMeta) => void;
  }) {
    const [mapZoom, setMapZoom] = useState(1);
    const [mapResetKey, setMapResetKey] = useState(0);
    const chartRef = useRef<ReactECharts | null>(null);
    const mapViewRef = useRef<{ zoom?: number; center?: number[] }>({ zoom: 1 });
    const selectedGeoNameRef = useRef(regions.find((region) => region.code === selectedCode)?.geoName);
    const minMapZoom = 0.8;
    const maxMapZoom = 5;

    const mapData = regions.map((region) => {
      const metric = getRegionDisplayMetric(region.code, year);
      const isComparable = metric?.metric === 'gdp_current_cny_billion';
      const areaColor =
        region.code === 'TW'
          ? '#d99b35'
          : region.type === 'special'
            ? '#d8dee6'
            : colorForGdpValue(isComparable ? metric.value : undefined);

      return {
        name: region.geoName,
        value: isComparable ? metric.value : undefined,
        regionCode: region.code,
        shortName: region.name,
        metricValue: metric?.value,
        metricUnit: metric?.unit,
        source: metric?.source,
        itemStyle: { areaColor },
        emphasis: {
          itemStyle: { areaColor },
        },
      };
    });

    const option = {
      ...optionBase,
      grid: undefined,
      tooltip: {
        confine: true,
        trigger: 'item',
        formatter: (params: any) => {
          const region = geoRegionByName.get(params.name);
          const metric = region ? getRegionDisplayMetric(region.code, year) : undefined;
          return `${region?.name ?? params.name}<br />${formatMetricValue(metric?.value, metric?.unit)}<br />来源：${metric?.source ?? '暂无内置数据'}`;
        },
      },
      visualMap: {
        type: 'piecewise',
        left: 12,
        bottom: 16,
        itemWidth: 14,
        itemHeight: 12,
        itemGap: 8,
        pieces: gdpPieces,
        textStyle: { color: palette.muted },
        formatter: (_value: number, _value2: number, label: string) => label,
      },
      series: [
        {
          id: 'province-gdp-map',
          name: '省级 GDP',
          type: 'map',
          map: CHINA_MAP_NAME,
          roam: true,
          selectedMode: false,
          zoom: mapZoom,
          center: mapViewRef.current.center,
          scaleLimit: { min: minMapZoom, max: maxMapZoom },
          layoutCenter: ['50%', '50%'],
          layoutSize: '96%',
          labelLayout: { hideOverlap: true },
          label: {
            show: true,
            textBorderColor: '#fff',
            textBorderWidth: 2,
            color: '#344054',
            fontSize: 10,
            formatter: (params: any) => geoRegionByName.get(params.name)?.name ?? '',
          },
          emphasis: {
            label: {
              show: true,
              color: '#7a1410',
              fontWeight: 900,
              textBorderColor: '#fffaf2',
              textBorderWidth: 3,
            },
            itemStyle: {
              borderColor: '#c5892f',
              borderWidth: 2.2,
              shadowBlur: 14,
              shadowColor: 'rgba(197, 137, 47, 0.34)',
              shadowOffsetY: 1,
            },
          },
          itemStyle: {
            areaColor: '#fff2db',
            borderColor: '#ffffff',
            borderWidth: 0.8,
          },
          data: mapData,
        },
      ],
      media: [{
        query: { maxWidth: 560 },
        option: {
          series: [{
            id: 'province-gdp-map',
            label: {
              formatter: ({ name }: { name: string }) => {
                const region = geoRegionByName.get(name);
                return region && (mapZoom >= 1.8 || region.code === selectedCode) ? region.name : '';
              },
            },
          }],
        },
      }],
    };

    useEffect(() => {
      const instance = chartRef.current?.getEchartsInstance();
      const view = mapViewRef.current;
      if (!instance || !view.zoom) return;
      window.requestAnimationFrame(() => {
        instance.setOption({
          series: [
            {
              id: 'province-gdp-map',
              zoom: view.zoom,
              ...(view.center ? { center: view.center } : {}),
            },
          ],
        });
      });
    }, [year]);

    useEffect(() => {
      const instance = chartRef.current?.getEchartsInstance();
      const nextGeoName = regions.find((region) => region.code === selectedCode)?.geoName;
      if (!instance || !nextGeoName || selectedGeoNameRef.current === nextGeoName) return;
      if (selectedGeoNameRef.current) {
        instance.dispatchAction({ type: 'downplay', seriesIndex: 0, name: selectedGeoNameRef.current });
      }
      instance.dispatchAction({ type: 'highlight', seriesIndex: 0, name: nextGeoName });
      selectedGeoNameRef.current = nextGeoName;
    }, [selectedCode]);

    const rememberMapView = () => {
      const instance = chartRef.current?.getEchartsInstance();
      const chartOption = instance?.getOption() as { series?: Array<{ zoom?: number; center?: number[] }> } | undefined;
      const seriesOption = chartOption?.series?.[0];
      const zoom = seriesOption?.zoom ?? mapZoom;
      setMapZoom(zoom);
      mapViewRef.current = {
        zoom,
        center: seriesOption?.center,
      };
    };

    const setControlledZoom = (nextZoom: number) => {
      setMapZoom(nextZoom);
      mapViewRef.current = { ...mapViewRef.current, zoom: nextZoom };
    };

    return (
      <div className="chinaMapShell" data-zoom={mapZoom.toFixed(1)}>
        <div className="mapControls" aria-label="地图缩放控制">
          <button type="button" aria-label="缩小地图" disabled={mapZoom <= minMapZoom} onClick={() => setControlledZoom(Number(Math.max(minMapZoom, mapZoom - 0.4).toFixed(1)))}>
            -
          </button>
          <button
            type="button"
            onClick={() => {
              setControlledZoom(1);
              mapViewRef.current = { zoom: 1 };
              setMapResetKey((key) => key + 1);
            }}
          >
            复位
          </button>
          <button type="button" aria-label="放大地图" disabled={mapZoom >= maxMapZoom} onClick={() => setControlledZoom(Number(Math.min(maxMapZoom, mapZoom + 0.4).toFixed(1)))}>
            +
          </button>
        </div>
        <ReactECharts
          ref={chartRef}
          key={`china-map-${mapResetKey}`}
          option={option}
          notMerge={false}
          className="chinaGeoChart"
          style={chartStyle}
          onChartReady={(instance) => {
            if (selectedGeoNameRef.current) {
              instance.dispatchAction({ type: 'highlight', seriesIndex: 0, name: selectedGeoNameRef.current });
            }
          }}
          onEvents={{
            georoam: rememberMapView,
            click: (params: any) => {
              const region = geoRegionByName.get(params.name);
              if (!region) return;
              const instance = chartRef.current?.getEchartsInstance();
              if (selectedGeoNameRef.current) {
                instance?.dispatchAction({ type: 'downplay', seriesIndex: 0, name: selectedGeoNameRef.current });
              }
              instance?.dispatchAction({ type: 'highlight', seriesIndex: 0, name: region.geoName });
              selectedGeoNameRef.current = region.geoName;
              onSelect(region);
            },
          }}
        />
        <div className="mapHint">点选地区查看指标</div>
      </div>
    );
  },
  (previous, next) => previous.year === next.year && previous.selectedCode === next.selectedCode,
);
