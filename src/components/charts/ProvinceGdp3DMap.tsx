import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import chinaGeoJson from '../../data/china-geo.json';
import { regions } from '../../data/regions';
import { byYearMetric, formatMetricValue, provinceMetrics, rankByValue } from '../../lib/data';
import { colorForGdpValue } from '../map/mapMetrics';

type ProvinceDatum = {
  code: string;
  name: string;
  geoName: string;
  value?: number;
  rank?: number;
  unit?: string;
  isTaiwan: boolean;
  x: number;
  y: number;
};

type SelectionState = {
  name: string;
  value: string;
  rank: string;
  source: string;
};

type TooltipState = SelectionState & {
  x: number;
  y: number;
};

const mapFeatureCollection = chinaGeoJson as any;
const provinceDepth = 1.55;
const selectedProvinceLift = 2.15;
const hoveredProvinceLift = 0.86;

function projectPoint(point: [number, number]): [number, number] {
  const [longitude, latitude] = point;
  return [(longitude - 104) * 1.45, (latitude - 35) * 1.72];
}

function ringsFromGeometry(geometry: any): Array<Array<[number, number]>> {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return geometry.coordinates;
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat();
  return [];
}

function columnPosition(region: { geoName: string; x: number; y: number }) {
  const feature = mapFeatureCollection.features.find((item: any) => item.properties?.name === region.geoName);
  const center = feature?.properties?.centroid ?? feature?.properties?.center;
  if (Array.isArray(center) && typeof center[0] === 'number' && typeof center[1] === 'number') {
    return projectPoint([center[0], center[1]]);
  }
  return [(region.x - 50) * 1.18, (50 - region.y) * 1.18];
}

function shapeFromRing(ring: Array<[number, number]>): THREE.Shape | undefined {
  if (ring.length < 3) return undefined;
  const points = ring.map((point) => {
    const [x, y] = projectPoint(point);
    return new THREE.Vector2(x, y);
  });
  return new THREE.Shape(points);
}

function selectionFromDatum(datum: ProvinceDatum | undefined): SelectionState {
  if (!datum) {
    return {
      name: '暂无',
      value: '暂无数据',
      rank: '暂无排名',
      source: '暂无来源',
    };
  }

  return {
    name: datum.name,
    value: formatMetricValue(datum.value, datum.unit),
    rank: datum.isTaiwan ? '台湾地区为美元口径' : datum.rank ? `大陆 GDP 第 ${datum.rank} 位` : '暂无可比排名',
    source: datum.value === undefined ? '该年暂无收录数据' : datum.isTaiwan ? '现价美元口径' : '现价人民币口径',
  };
}

function topMaterial(mesh: THREE.Mesh): THREE.MeshStandardMaterial {
  return (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
}

function sideMaterial(mesh: THREE.Mesh): THREE.MeshStandardMaterial | undefined {
  return Array.isArray(mesh.material) ? mesh.material[1] as THREE.MeshStandardMaterial : undefined;
}

export function ProvinceGdp3DMap({
  year,
  years,
  onYearChange,
  selectedCode,
  onRegionChange,
}: {
  year: number;
  years: number[];
  onYearChange: (year: number) => void;
  selectedCode: string;
  onRegionChange: (code: string) => void;
}) {
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const selectedCodeRef = useRef(selectedCode);
  const selectInScene = useRef<((datum: ProvinceDatum) => void) | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | undefined>();
  const provinces = useMemo<ProvinceDatum[]>(() => {
    const mainlandRows = byYearMetric(provinceMetrics, year, 'gdp_current_cny_billion');
    const rankMap = new Map(rankByValue(provinceMetrics, year, 'gdp_current_cny_billion').map((row, index) => [row.regionCode, index + 1]));
    const metricMap = new Map(mainlandRows.map((row) => [row.regionCode, row]));
    const taiwan = provinceMetrics.find((row) => row.regionCode === 'TW' && row.year === year && row.metric === 'gdp_current_usd_billion');

    return regions.map((region) => {
        const metric = region.code === 'TW' ? taiwan : metricMap.get(region.code);
        const [x, y] = columnPosition(region);
        return {
          code: region.code,
          name: region.name,
          geoName: region.geoName,
          value: metric?.value,
          rank: rankMap.get(region.code),
          unit: metric?.unit,
          isTaiwan: region.code === 'TW',
          x,
          y,
        };
      });
  }, [year]);

  const topThree = useMemo(
    () => provinces.filter((item) => !item.isTaiwan && item.value).sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, 3),
    [provinces],
  );

  const selectedDatum = provinces.find(item => item.code === selectedCode);
  const selection = selectionFromDatum(selectedDatum);

  useEffect(() => {
    selectedCodeRef.current = selectedCode;
    if (selectedDatum) selectInScene.current?.(selectedDatum);
  }, [selectedCode, selectedDatum]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const datumByGeoName = new Map(provinces.map((item) => [item.geoName, item]));
    const datumByCode = new Map(provinces.map((item) => [item.code, item]));
    const mainlandMax = Math.max(...provinces.filter((item) => !item.isTaiwan).map((item) => item.value ?? 0), 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#fffaf2');

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setWebglUnavailable(true);
      return;
    }
    setWebglUnavailable(false);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    stage.prepend(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 500);
    camera.up.set(0, 0, 1);
    camera.position.set(0, -96, 58);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 32;
    controls.maxDistance = 220;
    controls.maxPolarAngle = Math.PI / 2.03;
    controls.target.set(2, 1, 1.2);

    scene.add(new THREE.HemisphereLight('#ffffff', '#d2b27d', 2));
    const keyLight = new THREE.DirectionalLight('#ffffff', 2.8);
    keyLight.position.set(-18, -32, 58);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(122, 88),
      new THREE.MeshStandardMaterial({ color: '#fff7e8', roughness: 0.92 }),
    );
    base.position.z = -0.08;
    base.receiveShadow = true;
    scene.add(base);

    const provinceMeshes: THREE.Mesh[] = [];
    const bars = new Map<string, THREE.Mesh>();
    const mapGroup = new THREE.Group();
    const outlineMaterial = new THREE.LineBasicMaterial({ color: '#d8c9af', transparent: true, opacity: 0.72 });

    mapFeatureCollection.features.forEach((feature: any) => {
      const datum = datumByGeoName.get(feature.properties?.name);
      if (!datum) return;

      const fillColor = datum.isTaiwan ? '#f1c56c' : colorForGdpValue(datum.value);
      const top = new THREE.MeshStandardMaterial({
        color: fillColor,
        roughness: 0.7,
        metalness: 0.02,
        transparent: true,
        opacity: datum.code === selectedCodeRef.current ? 0.9 : 0.68,
        emissive: new THREE.Color(fillColor).multiplyScalar(datum.code === selectedCodeRef.current ? 0.22 : 0.06),
      });
      const side = new THREE.MeshStandardMaterial({
        color: new THREE.Color(fillColor).multiplyScalar(0.68),
        roughness: 0.82,
        metalness: 0.02,
        transparent: true,
        opacity: 0.78,
      });

      ringsFromGeometry(feature.geometry).forEach((ring) => {
        const shape = shapeFromRing(ring);
        if (!shape) return;

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: provinceDepth,
          bevelEnabled: true,
          bevelSegments: 1,
          bevelSize: 0.08,
          bevelThickness: 0.08,
        });
        const mesh = new THREE.Mesh(geometry, [top.clone(), side.clone()]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = {
          datum,
          baseColor: fillColor,
          kind: 'province',
          targetZ: datum.code === selectedCodeRef.current ? selectedProvinceLift : 0,
        };
        mapGroup.add(mesh);
        provinceMeshes.push(mesh);

        const linePoints = ring.map((point) => {
          const [x, y] = projectPoint(point);
          return new THREE.Vector3(x, y, provinceDepth + 0.08);
        });
        const lineGeometry = new THREE.BufferGeometry().setFromPoints(linePoints);
        mapGroup.add(new THREE.Line(lineGeometry, outlineMaterial));
      });
    });
    scene.add(mapGroup);

    provinces.forEach((datum) => {
      if (!datum.value) return;
      const normalized = datum.isTaiwan ? 0.2 : Math.pow(datum.value / mainlandMax, 0.72);
      const targetHeight = datum.isTaiwan ? 2.8 : 1.1 + normalized * 9;
      const radius = datum.isTaiwan ? 1.1 : 0.76 + normalized * 0.92;
      const color = datum.isTaiwan ? '#c5892f' : colorForGdpValue(datum.value);
      const geometry = new THREE.CylinderGeometry(radius, radius, 1, 32);
      geometry.rotateX(Math.PI / 2);
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.5,
        metalness: 0.08,
        emissive: new THREE.Color(color).multiplyScalar(0.1),
      });
      const bar = new THREE.Mesh(geometry, material);
      bar.castShadow = true;
      bar.receiveShadow = true;
      bar.position.set(datum.x, datum.y, provinceDepth + 0.2);
      bar.scale.z = 0.18;
      bar.userData = { datum, targetHeight, activeHeight: targetHeight, idleHeight: 0.44, baseColor: color, kind: 'bar' };
      scene.add(bar);
      bars.set(datum.code, bar);
    });

    const selectedRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.08, 8, 64),
      new THREE.MeshBasicMaterial({ color: '#0f766e', transparent: true, opacity: 0.9 }),
    );

    scene.add(selectedRing);

    const pulse = new THREE.Mesh(
      new THREE.RingGeometry(3.1, 3.8, 64),
      new THREE.MeshBasicMaterial({ color: '#0f766e', transparent: true, opacity: 0.18, side: THREE.DoubleSide }),
    );

    scene.add(pulse);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hovered: THREE.Mesh | undefined;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      renderer.setSize(width, height, false);
      const isNarrow = width < 640;
      camera.position.set(0, isNarrow ? -132 : -96, isNarrow ? 82 : 58);
      controls.target.set(2, isNarrow ? 0 : 1, 1.2);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const datumFromMesh = (mesh: THREE.Mesh | undefined): ProvinceDatum | undefined => mesh?.userData.datum;

    const setMeshEmphasis = (mesh: THREE.Mesh | undefined, active: boolean) => {
      if (!mesh) return;
      const material = topMaterial(mesh);
      const color = mesh.userData.baseColor;
      material.emissive.set(active ? '#fff1c2' : color);
      material.emissiveIntensity = active ? 0.46 : 0.08;
      if (mesh.userData.kind === 'province') {
        const isSelected = mesh.userData.datum.code === selectedCodeRef.current;
        material.opacity = active ? 0.95 : isSelected ? 0.9 : 0.68;
        mesh.userData.targetZ = active && !isSelected ? hoveredProvinceLift : isSelected ? selectedProvinceLift : 0;
      }
    };

    const moveSelectionMarker = () => {
      const selectedBar = bars.get(selectedCodeRef.current);
      selectedRing.visible = Boolean(selectedBar);
      pulse.visible = Boolean(selectedBar);
      if (!selectedBar) return;
      selectedRing.position.set(selectedBar.position.x, selectedBar.position.y, provinceDepth + selectedProvinceLift + 0.18);
      pulse.position.copy(selectedRing.position);
    };

    const setSelectedProvince = (datum: ProvinceDatum) => {
      selectedCodeRef.current = datum.code;
      provinceMeshes.forEach((mesh) => {
        const material = topMaterial(mesh);
        const side = sideMaterial(mesh);
        const isSelected = mesh.userData.datum.code === datum.code;
        material.opacity = isSelected ? 0.92 : 0.64;
        material.emissive.set(mesh.userData.baseColor);
        material.emissiveIntensity = isSelected ? 0.22 : 0.06;
        if (side) side.opacity = isSelected ? 0.9 : 0.72;
        mesh.userData.targetZ = isSelected ? selectedProvinceLift : 0;
      });
      moveSelectionMarker();
    };

    const pickAt = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(pickTargets, false)[0]?.object as THREE.Mesh | undefined;
    };

    const pickTargets = [...provinceMeshes, ...bars.values()];
    const pointerMove = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const hit = pickAt(event);

      if (hit !== hovered) {
        setMeshEmphasis(hovered, false);
        hovered = hit;
        setMeshEmphasis(hovered, true);
        renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
      }

      const datum = datumFromMesh(hit);
      if (!datum) {
        setTooltip(undefined);
        return;
      }

      setTooltip({
        ...selectionFromDatum(datum),
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };

    const pointerLeave = () => {
      setMeshEmphasis(hovered, false);
      hovered = undefined;
      renderer.domElement.style.cursor = 'grab';
      setTooltip(undefined);
    };

    let pressOrigin: { x: number; y: number } | undefined;
    const pointerDown = (event: PointerEvent) => { pressOrigin = { x: event.clientX, y: event.clientY }; };
    const pointerUp = (event: PointerEvent) => {
      const origin = pressOrigin;
      pressOrigin = undefined;
      if (!origin || Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 6) return;
      const datum = datumFromMesh(pickAt(event));
      if (!datum) return;
      onRegionChange(datum.code);
    };

    selectInScene.current = setSelectedProvince;
    setSelectedProvince(datumByCode.get(selectedCodeRef.current) ?? provinces[0]);
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', pointerMove);
    renderer.domElement.addEventListener('pointerleave', pointerLeave);
    renderer.domElement.addEventListener('pointerdown', pointerDown);
    renderer.domElement.addEventListener('pointerup', pointerUp);
    window.addEventListener('resize', resize);
    resize();

    let frameId = 0;
    const animate = (now: number) => {
      bars.forEach((bar, code) => {
        const target = code === selectedCodeRef.current ? bar.userData.activeHeight : bar.userData.idleHeight;
        const nextHeight = reducedMotion.matches ? target : THREE.MathUtils.lerp(bar.scale.z, target, 0.12);
        const provinceLift = code === selectedCodeRef.current ? selectedProvinceLift : 0;
        bar.scale.z = nextHeight;
        bar.position.z = provinceDepth + provinceLift + nextHeight / 2;
      });
      provinceMeshes.forEach((mesh) => {
        mesh.position.z = reducedMotion.matches ? mesh.userData.targetZ : THREE.MathUtils.lerp(mesh.position.z, mesh.userData.targetZ ?? 0, 0.12);
      });
      const selectedBar = bars.get(selectedCodeRef.current);
      if (selectedBar) {
        selectedRing.position.set(selectedBar.position.x, selectedBar.position.y, provinceDepth + selectedProvinceLift + 0.18);
        pulse.position.copy(selectedRing.position);
      }
      const pulseScale = 1 + (reducedMotion.matches ? 0 : Math.sin(now / 420) * 0.08);
      pulse.scale.setScalar(pulseScale);
      controls.update();
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(animate);
    };
    frameId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointermove', pointerMove);
      renderer.domElement.removeEventListener('pointerleave', pointerLeave);
      renderer.domElement.removeEventListener('pointerdown', pointerDown);
      renderer.domElement.removeEventListener('pointerup', pointerUp);
      selectInScene.current = null;
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      scene.traverse((object: THREE.Object3D) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material?.dispose?.();
      });
    };
  }, [provinces, onRegionChange]);

  return (
    <div className="threeDMap">
      <div className="threeDToolbar">
        <label className="mapYearSelect"><span>3D 地区</span>
          <select value={selectedCode} onChange={event => onRegionChange(event.target.value)}>{provinces.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select>
        </label>
        <label className="mapYearSelect">
          <span>3D 年份</span>
          <select value={year} onChange={(event) => onYearChange(Number(event.target.value))}>
            {years.map((itemYear) => (
              <option key={itemYear} value={itemYear}>
                {itemYear}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="threeDStage" ref={stageRef}>
        {webglUnavailable && <p className="emptyState" role="status">此设备暂时无法显示 3D 地图。<a href="#map">查看二维地图和地区指标</a></p>}
        {tooltip && (
          <div className="threeDTooltip" style={{ left: tooltip.x, top: tooltip.y }}>
            <strong>{tooltip.name}</strong>
            <span>{tooltip.value}</span>
            <small>{tooltip.rank}</small>
          </div>
        )}
      </div>

      <div className="threeDSelection">
        <div>
          <span>当前选中</span>
          <strong>{selection.name}</strong>
        </div>
        <div>
          <span>GDP</span>
          <strong>{selection.value}</strong>
        </div>
        <div>
          <span>排名 / 口径</span>
          <strong>{selection.rank}</strong>
        </div>
        <p>{selection.source}</p>
      </div>

      <div className="threeDMeta">
        <span>拖拽旋转视角，滚轮缩放，悬浮查看提示，点击地图省份触发柱体升起。</span>
        <span>Top 3：{topThree.map((item) => `${item.name} ${formatMetricValue(item.value, item.unit)}`).join(' / ')}</span>
      </div>
    </div>
  );
}
