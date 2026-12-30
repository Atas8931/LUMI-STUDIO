import { Inquiry } from './Inquiry';
export const metadata = { title: '联系预约' };

export default function Contact() {
  return (
    <section className="split contact">
      <div>
        <p className="eyebrow">联系预约</p>
        <h1>
          Get in <em>touch</em>
        </h1>
        <img src="/photos/boat.webp" width="1024" height="1536" alt="海面上的光和一艘小木船" />
      </div>
      <Inquiry />
    </section>
  );
}
