import { Quote } from 'lucide-react';

const testimonials = [
  {
    name: 'Christian Munie',
    detail: 'Citation d’exemple · Journal',
    quote: 'Un bon résultat sur un trade ne remplace jamais une gestion du risque cohérente.',
    image: '/testimonials/220453.jpg',
  },
  {
    name: 'Lesdy Ntima',
    detail: 'Citation d’exemple · Discipline',
    quote: 'Accepter une perte prévue fait partie du plan ; déplacer son stop par émotion, non.',
    image: '/testimonials/2381069.jpg',
  },
  {
    name: 'Espoir Babulanga',
    detail: 'Citation d’exemple · Analyse',
    quote: 'Un journal aide à repérer les habitudes, mais les résultats passés ne prédisent pas les suivants.',
    image: '/testimonials/1239291.jpg',
  },
  {
    name: 'Dieuvic Munie',
    detail: 'Citation d’exemple · Patience',
    quote: 'Ne pas entrer sur un marché est aussi une décision quand le setup ne correspond pas au plan.',
    image: '/testimonials/2379004.jpg',
  },
  {
    name: 'Gladis Nkebe',
    detail: 'Citation d’exemple · Émotions',
    quote: 'Après une perte, prendre du recul peut éviter qu’une réaction impulsive ne devienne une série.',
    image: '/testimonials/774909.jpg',
  },
  {
    name: 'Stachys Makengo',
    detail: 'Citation d’exemple · Risque',
    quote: 'La taille d’une position se décide selon le risque accepté, pas selon le gain espéré.',
    image: '/testimonials/1681010.jpg',
  },
  {
    name: 'Exauce Ngolo',
    detail: 'Citation d’exemple · Méthode',
    quote: 'Une stratégie se juge sur un échantillon de trades et des règles constantes, pas sur un coup isolé.',
    image: '/testimonials/834863.jpg',
  },
  {
    name: 'Church Kenene',
    detail: 'Citation d’exemple · Régularité',
    quote: 'L’envie de récupérer vite une perte peut pousser à surtrader ; une pause protège le plan.',
    image: '/testimonials/614810.jpg',
  },
  {
    name: 'Abondance Fagni',
    detail: 'Citation d’exemple · Journal',
    quote: 'Noter le contexte, le setup et son état d’esprit rend la revue d’un trade plus utile.',
    image: '/testimonials/1181686.jpg',
  },
];

const testimonialColumns = [
  [testimonials[0], testimonials[3], testimonials[6]],
  [testimonials[1], testimonials[4], testimonials[7]],
  [testimonials[2], testimonials[5], testimonials[8]],
  [testimonials[0], testimonials[4], testimonials[8]],
];

function TestimonialCard({ name, detail, quote, image }: (typeof testimonials)[number]) {
  return (
    <figure className="testimonial-card">
      <figcaption className="testimonial-card-person">
        <span aria-hidden="true" className="testimonial-avatar">
          <img alt="" loading="lazy" src={image} />
        </span>
        <span>
          <strong>{name}</strong>
          <small>{detail}</small>
        </span>
      </figcaption>
      <blockquote>{quote}</blockquote>
    </figure>
  );
}

export function TestimonialsSection() {
  return (
    <section aria-labelledby="testimonials-title" className="landing-testimonials">
      <div className="landing-section-heading" data-scroll-reveal>
        <div className="landing-pill"><Quote size={12} /> TÉMOIGNAGES · EXEMPLES À VALIDER</div>
        <h2 id="testimonials-title">Un journal pensé pour le quotidien des traders.</h2>
        <p>Des réflexions sur la gestion du risque, la discipline et les réalités du trading.</p>
        <p className="testimonial-disclaimer">
          Les noms ont été fournis pour cette maquette. Les citations sont des exemples rédigés par TradeConnect,
          pas des propos authentiques ou approuvés par ces personnes. Les portraits Pexels sont des illustrations
          libres de droits et ne représentent pas les personnes nommées. <a href="https://www.pexels.com/license/" rel="noreferrer" target="_blank">Licence Pexels</a>.
        </p>
      </div>

      <div
        aria-label="Exemples de témoignages défilants"
        className="testimonial-stage"
        role="region"
        tabIndex={0}
      >
        <div className="testimonial-columns">
          {testimonialColumns.map((column, columnIndex) => (
            <div className={`testimonial-lane testimonial-lane-${columnIndex + 1}`} key={columnIndex}>
              <div className="testimonial-lane-track">
                {[0, 1].map((copy) => (
                  <div
                    aria-hidden={copy === 1}
                    className="testimonial-lane-group"
                    key={copy}
                  >
                    {column.map((testimonial, index) => (
                      <TestimonialCard
                        key={`${copy}-${testimonial.name}-${index}`}
                        {...testimonial}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="testimonial-fade testimonial-fade-top" />
        <div aria-hidden="true" className="testimonial-fade testimonial-fade-bottom" />
        <div aria-hidden="true" className="testimonial-fade testimonial-fade-left" />
        <div aria-hidden="true" className="testimonial-fade testimonial-fade-right" />
      </div>
    </section>
  );
}
