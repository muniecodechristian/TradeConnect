type WorkspacePageShellProps = {
  pageId: string;
  title: string;
  description: string;
};

export function WorkspacePageShell({ pageId, title, description }: WorkspacePageShellProps) {
  return (
    <section aria-labelledby={`${pageId}-title`} className="workspace-page-scaffold" data-page={pageId}>
      <header className="workspace-page-scaffold__heading">
        <p>TRADE CONNECT · ESPACE DE TRAVAIL</p>
        <h1 id={`${pageId}-title`}>{title}</h1>
        <span>{description}</span>
      </header>
      <div aria-label={`Contenu de la page ${title}`} className="workspace-page-scaffold__content" data-page-content={pageId}>
        <strong>Point de départ</strong>
        <p>Cette page est prête. Tu peux commencer à construire son interface ici.</p>
      </div>
    </section>
  );
}
