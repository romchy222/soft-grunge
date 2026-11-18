import { Screen } from '../_shop/ui'
import { catalogAvailability, catalogCategories } from '../_shop/catalog-model'
import './catalog.css'

export default function CatalogLoading() {
  return (
    <Screen title="Каталог" className="sg-catalog">
      <div role="status" className="sr-only">
        Загружаем каталог
      </div>
      <div aria-hidden="true" className="sg-catalog-skeleton">
        <div className="sg-pills sg-catalog-pills">
          {catalogAvailability.map(({ value, label }) => (
            <span key={value} className="sg-pill sg-skeleton">
              {label}
            </span>
          ))}
        </div>
        <div className="sg-catalog-categories">
          {catalogCategories.map(({ value, label }) => (
            <div key={value} className="sg-category sg-skeleton">
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="sg-catalog-tools">
          <div className="sg-search sg-skeleton sg-skeleton-search" />
          <div className="sg-catalog-toolbar">
            <div className="sg-skeleton sg-skeleton-filter" />
          </div>
        </div>
        <div className="sg-product-grid">
          {[1, 2, 3, 4, 5, 6].map((index) => (
            <div className="sg-product-card" key={index}>
              <div className="sg-card-photo sg-skeleton sg-skeleton-photo" />
              <div className="sg-product-title sg-skeleton sg-skeleton-name" />
              <div className="sg-catalog-price">
                <div className="sg-skeleton sg-skeleton-price" />
              </div>
              <ul className="sg-catalog-card-sizes">
                {[1, 2, 3, 4].map((size) => (
                  <li className="sg-skeleton" key={size}>
                    &nbsp;
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </Screen>
  )
}
