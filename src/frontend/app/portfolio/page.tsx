'use client';

import { useState } from 'react';
import type { PortfolioData } from '../photos';
import { LoadStatus, useApi } from '../../components/Api';
import { Viewer, PhotoButton } from '../../components/Viewer';
import { Reveal } from '../../components/Site';

export default function Portfolio() {
  const [filter, setFilter] = useState('全部');
  const [open, setOpen] = useState<number | null>(null);
  const query = filter === '全部' ? '' : '?category=' + encodeURIComponent(filter);
  const { data, lastData, failed, retry } = useApi<PortfolioData>('/api/photos' + query);
  const categories = lastData?.categories ?? [];
  const works = data?.photos ?? [];
  return (
    <section className="portfolio">
      <div className="section-title">
        <div>
          <p className="eyebrow">作品集</p>
          <h1>
            Port<em>folio</em>
          </h1>
        </div>
        <div className="filters" role="group" aria-label="按类别筛选">
          {categories.map((c) => (
            <button
              aria-pressed={filter === c}
              key={c}
              onClick={() => {
                setOpen(null);
                setFilter(c);
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {!data && <LoadStatus name="作品集" failed={failed} retry={retry} />}
      {data && !works.length && (
        <p className="load-status" role="status">
          暂无作品
        </p>
      )}
      <div className="masonry" key={filter}>
        {works.map((photo, i) => (
          <Reveal key={photo.id}>
            <PhotoButton photo={photo} open={() => setOpen(i)} />
          </Reveal>
        ))}
      </div>
      {open !== null && <Viewer items={works} start={open} close={() => setOpen(null)} />}
    </section>
  );
}
