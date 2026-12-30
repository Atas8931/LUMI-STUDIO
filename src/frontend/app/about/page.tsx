import Link from 'next/link';
import { Arrow } from '../../components/Marks';
export const metadata = { title: '关于我' };

export default function About() {
  return (
    <section className="split about">
      <img
        src="/photos/camera.webp"
        alt="在窗边举起相机的摄影师，黑白示意照"
        width="1024"
        height="1536"
      />
      <div>
        <p className="eyebrow">关于我</p>
        <h1>
          About <em>me</em>
        </h1>
        <div className="bio">
          <p>你好，我是 Lumi Studio 的独立摄影师。</p>
          <p>我从旅行开始拍照。后来翻看底片，最舍不得删掉的，常常是风景里转过身来的人。</p>
          <p>
            拍人像和情侣写真时，我喜欢先一起散一段步。你可以看海、聊天，或是低头整理被风吹乱的头发。等到你忘了镜头，我就按下快门。
          </p>
        </div>
        <Link href="/contact/" className="inline-link">
          联系预约 <Arrow direction="diagonal" />
        </Link>
      </div>
    </section>
  );
}
