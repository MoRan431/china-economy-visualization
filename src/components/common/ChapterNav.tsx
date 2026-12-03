import { useEffect, useState } from 'react';

const chapters = [
  ['overview', '总览'],
  ['timeline', '时间快照'],
  ['trend', '全国趋势'],
  ['map', '区域地图'],
  ['race', '动态排行'],
  ['quality', '区域分化'],
  ['international', '国际对比'],
  ['sources', '数据说明'],
];

export function ChapterNav() {
  const [active, setActive] = useState('overview');
  useEffect(() => {
    const nodes = chapters.map(([id]) => document.getElementById(id));
    let frame = 0;
    const refresh = () => {
      const current = nodes.filter((node) => node && node.getBoundingClientRect().top <= 115).at(-1);
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setActive(atEnd ? 'sources' : current?.id ?? 'overview');
      frame = 0;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(refresh);
    };
    refresh();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header className="masthead">
      <a className="brand" href="#overview" aria-label="经济图谱首页">
        <img width="31" height="31" src="/atlas-mark.svg" alt="" />
        经济图谱
      </a>
      <nav className="pageNav" aria-label="页面章节导航">
        {chapters.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={id === active ? 'location' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <label className="chapterPicker">
        <span>章节</span>
        <select
          aria-label="跳转到章节"
          value={active}
          onChange={(event) => {
            window.location.hash = event.target.value;
          }}
        >
          {chapters.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </header>
  );
}
