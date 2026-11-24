import { ArrowUpRight, Instagram, Music2, Send, type LucideIcon } from 'lucide-react'
import { socialLinks } from '../_shop/data'

export function StoreContacts() {
  const links = socialLinks()
  const entries: [string, string | undefined, LucideIcon][] = [
    ['Instagram', links.instagram, Instagram],
    ['Telegram', links.telegram, Send],
    ['TikTok', links.tiktok, Music2],
  ]

  return (
    <section
      id="contacts"
      className="sg-info-contacts"
      aria-labelledby="sg-contacts-heading"
      tabIndex={-1}
    >
      <h2 id="sg-contacts-heading">Контакты и соцсети</h2>
      <div className="sg-socials">
        {entries.map(([label, href, Icon]) => {
          const body = (
            <>
              <Icon size={32} />
              <strong>{label}</strong>
              {href ? (
                <ArrowUpRight className="sg-social-arrow" size={19} />
              ) : (
                <small>Ссылка пока недоступна</small>
              )}
            </>
          )
          return href ? (
            <a
              className="sg-panel sg-social"
              href={href}
              key={label}
              target="_blank"
              rel="noreferrer"
            >
              {body}
            </a>
          ) : (
            <div className="sg-panel sg-social sg-social-inactive" key={label}>
              {body}
            </div>
          )
        })}
      </div>
    </section>
  )
}
