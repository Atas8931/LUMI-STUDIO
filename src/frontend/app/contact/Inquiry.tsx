'use client';

import { useState, type FormEvent } from 'react';
import { Arrow } from '../../components/Marks';

function today() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

export function Inquiry() {
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  function prepare(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) || '').trim();
    const fields = [
      ['name', !value('name'), '请填写姓名。'],
      ['contact', value('contact').length < 3, '请填写可联系到你的微信号、电话或邮箱。'],
      ['date', !value('date') || value('date') < today(), '请选择今天或以后的日期。'],
    ] as const;
    const invalid = fields.find(([, bad]) => bad);
    if (invalid) {
      setError(invalid[2]);
      (form.elements.namedItem(invalid[0]) as HTMLInputElement).focus();
      return;
    }
    setError('');
    setStatus('');
    setDraft(
      [
        'Lumi Studio · 拍摄预约',
        '姓名　' + value('name'),
        '联系方式　' + value('contact'),
        '期望日期　' + value('date'),
        value('message') && '留言　' + value('message'),
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setStatus('已复制，请将预约单发送给摄影师。');
    } catch {
      setStatus('请长按或选中上面的文字，手动复制预约单。');
    }
  }
  return (
    <div className="inquiry">
      <form onSubmit={prepare} hidden={!!draft} noValidate onChange={() => setError('')}>
        <label>
          姓名
          <input
            name="name"
            autoComplete="name"
            maxLength={48}
            required
            placeholder="怎么称呼你？"
          />
        </label>
        <label>
          联系方式
          <input name="contact" maxLength={100} required placeholder="微信号、电话或邮箱" />
        </label>
        <label>
          预约日期
          <input
            type="date"
            name="date"
            required
            onFocus={(e) => (e.currentTarget.min = today())}
          />
        </label>
        <label>
          留言（选填）
          <textarea
            rows={3}
            name="message"
            maxLength={1000}
            placeholder="想拍什么、在哪里拍，或是一个简单的想法…"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <p className="note">生成后请复制给摄影师确认档期。信息仅保留在本页，不会自动发送。</p>
        <button className="inline-link">
          生成预约单 <Arrow />
        </button>
      </form>
      {draft && (
        <div className="draft" role="region" aria-label="待发送的预约单">
          <h2>预约单待发送</h2>
          <p>{draft}</p>
          <div>
            <button className="inline-link" onClick={copy}>
              复制预约单 <Arrow />
            </button>
            <button onClick={() => setDraft('')}>返回修改</button>
          </div>
          <p role="status">{status || '请自行发送给摄影师，档期以双方确认为准。'}</p>
        </div>
      )}
    </div>
  );
}
