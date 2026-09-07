import { useEffect, useState } from 'react';

export function useYearPlayer(years: number[]) {
  const [yearIndex, setYearIndex] = useState(years.length - 1);
  const [playing, setPlaying] = useState(false);
  const selectedYear = years[yearIndex] ?? years[0];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setYearIndex((index) => (index + 1) % years.length);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playing, years.length]);

  return { selectedYear, yearIndex, setYearIndex, playing, setPlaying };
}

