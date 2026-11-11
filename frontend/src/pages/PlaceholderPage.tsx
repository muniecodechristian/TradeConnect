type PlaceholderPageProps = {
  title: string;
};

export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <main className="global-placeholder-page">
      <h2>{title}</h2>
    </main>
  );
}
