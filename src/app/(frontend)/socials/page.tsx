import { ArrowUpRight, Instagram, Music2, Send, type LucideIcon } from 'lucide-react'
import { socialLinks } from '../_shop/data'
import { Screen } from '../_shop/ui'

export const metadata = { title: 'Соцсети' }

export default function SocialsPage() {
  const links = socialLinks()
  const entries: [string, string | undefined, LucideIcon][] = [
    ['Instagram', links.instagram, Instagram],
    ['Telegram', links.telegram, Send],
    ['TikTok', links.tiktok, Music2],
  ]

  return (
    <Screen title="Соцсети" className="sg-social-screen">
      <div className="sg-social-intro sg-panel">
        <p>Подпишитесь на наши соцсети</p>
        <span>Новинки, поступления, обзоры и акции Soft Grunge.</span>
      </div>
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
    </Screen>
  )
}
