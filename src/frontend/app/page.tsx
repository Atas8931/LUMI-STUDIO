'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Arrow } from '../components/Marks';
import { Reveal } from '../components/Site';
import { Viewer, PhotoButton, useSwipe } from '../components/Viewer';
import { number, type HomeData } from './photos';
import { LoadStatus, useHome } from '../components/Api';

function Title({ text }: { text: string }) {
  const split = text.lastIndexOf(' ');
  if (split < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, split)} <em>{text.slice(split + 1)}</em>
    </>
  );
}

function Hero({ slides, studio }: Pick<HomeData, 'slides' | 'studio'>) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manual, setManual] = useState(false);
  const [visible, setVisible] = useState(false);
  const [preview, setPreview] = useState(false);
  const hero = useRef<HTMLElement>(null);
  const running = !paused && visible && !preview;
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setPaused(reduce.matches);
    motion();
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(hero.current!);
    document.addEventListener('visibilitychange', update);
    reduce.addEventListener('change', motion);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      reduce.removeEventListener('change', motion);
    };
  }, []);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setManual(false);
      setIndex((i) => (i + 1) % slides.length);
    }, 5000);
    return () => clearTimeout(timer);
  }, [index, running, slides.length]);
  function advance(by: number) {
    setManual(true);
    setIndex((i) => (i + by + slides.length) % slides.length);
  }
  const swipe = useSwipe(advance);
  const active = slides[index];
  return (
    <>
      <section
        className={'hero' + (manual ? ' manual' : '')}
        ref={hero}
        aria-label="摄影作品轮播"
        {...swipe}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') advance(-1);
          if (e.key === 'ArrowRight') advance(1);
        }}
      >
        {slides.map((photo, i) => (
          <img
            className={'slide slide-' + photo.id + (index === i ? ' shown' : '')}
            src={photo.src}
            alt={photo.alt}
            aria-hidden={index !== i}
            fetchPriority={i === 0 ? 'high' : 'low'}
            key={photo.id}
          />
        ))}
        <div className="intro">
          <h1>
            <Title text={studio.name} />
          </h1>
          <p>{studio.tagline}</p>
        </div>
        <div className="hero-foot">
          <div className="timeline">
            <span>{number(index + 1)}</span>
            <span className="rail">
              <i key={index} style={{ animationPlayState: running ? 'running' : 'paused' }} />
            </span>
            <span>{number(slides.length)}</span>
            <button
              aria-label={paused ? '播放轮播' : '暂停轮播'}
              onClick={() => setPaused(!paused)}
            >
              <svg
                width="14"
                height="16"
                viewBox="0 0 14 16"
                aria-hidden="true"
                fill="currentColor"
              >
                <path d={paused ? 'M2 1L13 8 2 15Z' : 'M2 2h2v12H2zM9 2h2v12H9z'} />
              </svg>
            </button>
          </div>
          <a className="scroll" href="#selected" aria-label={'向下浏览' + studio.selected_title}>
            <span>向下浏览</span>
            <Arrow direction="down" />
          </a>
          <div className="slide-controls">
            <button
              className="photo-title"
              onClick={() => setPreview(true)}
              aria-label={'全屏查看「' + active.name + '」'}
            >
              <span key={active.id}>{active.name}</span>
            </button>
            <button className="circle" aria-label="上一张" onClick={() => advance(-1)}>
              <Arrow direction="left" />
            </button>
            <button className="circle" aria-label="下一张" onClick={() => advance(1)}>
              <Arrow />
            </button>
          </div>
        </div>
      </section>
      {preview && <Viewer items={slides} start={index} close={() => setPreview(false)} />}
    </>
  );
}

export default function Home() {
  const [open, setOpen] = useState<number | null>(null);
  const { data, failed, retry } = useHome();
  if (!data) {
    return (
      <div className="home-status">
        <LoadStatus name="首页" failed={failed} retry={retry} />
      </div>
    );
  }
  const { slides, studio, selected } = data;
  return (
    <>
      <Hero slides={slides} studio={studio} />
      <section className="selected" id="selected" aria-label={studio.selected_title}>
        <Reveal className="section-title">
          <div>
            <p className="eyebrow">{studio.selected_title}</p>
            <h2>
              <Title text={studio.selected_title_en} />
            </h2>
          </div>
          <Link href="/portfolio/" className="inline-link">
            全部作品 <Arrow direction="diagonal" />
          </Link>
        </Reveal>
        <div className="editorial">
          {selected.map((photo, i) => (
            <Reveal key={photo.id}>
              <PhotoButton featured photo={photo} open={() => setOpen(i)} />
            </Reveal>
          ))}
        </div>
        <Reveal className="browse">
          <Link href="/portfolio/" className="inline-link">
            浏览全部作品 <Arrow />
          </Link>
        </Reveal>
      </section>
      <section className="manifesto" aria-label="摄影理念">
        <Reveal>
          <p className="eyebrow">摄影理念</p>
          <p className="manifesto-line">
            把光线、风，和那些
            <em>细小的瞬间</em>
            留在照片里。
          </p>
          <Link href="/contact/" className="inline-link">
            预约一次拍摄 <Arrow direction="diagonal" />
          </Link>
        </Reveal>
      </section>
      {open !== null && <Viewer items={selected} start={open} close={() => setOpen(null)} />}
    </>
  );
}
