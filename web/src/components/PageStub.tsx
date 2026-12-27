import { usePageTitle } from '../lib/usePageTitle.ts';

export function PageStub({ title }: { title: string }) {
  usePageTitle(title);
  return (
    <section className="sec">
      <div className="wrap">
        <h1 className="h2">{title}</h1>
        <p className="lead">Esta sección está en construcción.</p>
      </div>
    </section>
  );
}
