export default function ProductLoading() {
  return (
    <section className="sg-shell sg-screen">
      <div role="status" className="sr-only">
        Загружаем товар
      </div>
      <div className="sg-skeleton sg-skeleton-back" aria-hidden="true" />
      <div className="sg-detail" aria-hidden="true">
        <div className="sg-gallery">
          <div className="sg-main-photo sg-skeleton sg-skeleton-photo" />
        </div>
        <div className="sg-detail-copy">
          <div className="sg-skeleton sg-skeleton-heading" />
          <div className="sg-skeleton sg-skeleton-price" />
          <div className="sg-sizes">
            {[1, 2, 3, 4, 5].map((value) => (
              <div key={value} className="sg-skeleton sg-skeleton-size" />
            ))}
          </div>
          <div className="sg-skeleton sg-skeleton-action" />
          <div className="sg-skeleton sg-skeleton-action" />
        </div>
      </div>
    </section>
  )
}
