'use client';

import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { useApi } from './Api';
import { number, type Photo } from '../app/photos';
import { Arrow } from './Marks';

export function useSwipe(move: (by: number) => void) {
  const origin = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart(e: TouchEvent) {
      const t = e.touches[0];
      origin.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd(e: TouchEvent) {
      if (!origin.current) return;
      const t = e.changedTouches[0],
        x = t.clientX - origin.current.x,
        y = t.clientY - origin.current.y;
      if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.6) move(x < 0 ? 1 : -1);
      origin.current = null;
    },
  };
}

export function Viewer({
  items,
  start,
  close,
}: {
  items: Photo[];
  start: number;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(start);
  const move = (step: number) => setIndex((i) => (i + step + items.length) % items.length);
  const current = items[index];
  const { data, failed, retry } = useApi<Photo>('/api/photos/' + encodeURIComponent(current.id));
  // 列表已包含图片和标题，等待详情或请求失败时仍可翻页。
  const photo = data ?? current;
  const touch = useSwipe(move);
  useEffect(() => {
    const node = dialog.current!;
    const focus = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      if (focus instanceof HTMLElement) focus.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label="全屏查看作品"
      className="viewer"
      onCancel={close}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') move(-1);
        if (e.key === 'ArrowRight') move(1);
      }}
      {...touch}
    >
      <div className="viewer-bar">
        <span>
          {number(index + 1)}　/　{number(items.length)}
        </span>
        <button aria-label="关闭预览" onClick={close}>
          <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path d="m2 2 20 20M2 22 22 2" />
          </svg>
        </button>
      </div>
      <div
        className="viewer-stage"
        onClick={(e) => {
          if (e.currentTarget === e.target) close();
        }}
      >
        <img key={photo.id} src={photo.src} alt={photo.alt} />
      </div>
      <button className="viewer-prev" aria-label="上一张" onClick={() => move(-1)}>
        <Arrow direction="left" />
      </button>
      <button className="viewer-next" aria-label="下一张" onClick={() => move(1)}>
        <Arrow />
      </button>
      <p aria-live="polite">
        {photo.name}
        <span>{photo.category}</span>
      </p>
      {failed && (
        <div className="detail-error" role="alert">
          详情加载失败，已显示列表信息。
          <button onClick={retry}>重试</button>
        </div>
      )}
    </dialog>
  );
}

export function PhotoButton({
  photo,
  open,
  featured = false,
}: {
  photo: Photo;
  open: () => void;
  featured?: boolean;
}) {
  return (
    <button className="work" onClick={open} aria-label={'全屏查看「' + photo.name + '」'}>
      <span className="frame">
        <img src={photo.src} width={photo.w} height={photo.h} loading="lazy" alt={photo.alt} />
      </span>
      <span className="caption">
        {photo.name}
        <span>
          {photo.category}
          {featured && '　/　' + photo.category_en}
        </span>
      </span>
    </button>
  );
}
