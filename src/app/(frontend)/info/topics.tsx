'use client'

import { ArrowRight } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

type Topic = { id: string; title: string; content: ReactNode }

export function InfoTopics({ items }: { items: Topic[] }) {
  const [selected, setSelected] = useState(items[0]?.id)
  const answer = useRef<HTMLDivElement>(null)
  const topic = items.find(({ id }) => id === selected)

  return (
    <section className="sg-info-topics" aria-label="Информация для покупателей">
      <div className="sg-info-options">
        {items.map(({ id, title }) => (
          <button
            key={id}
            type="button"
            className="sg-panel sg-info-option"
            aria-pressed={id === selected}
            aria-controls="sg-info-topic"
            onClick={() => {
              if (id === selected) return
              answer.current?.scrollTo(0, 0)
              setSelected(id)
            }}
          >
            {title} <ArrowRight size={16} aria-hidden />
          </button>
        ))}
      </div>
      {topic && (
        <div
          ref={answer}
          id="sg-info-topic"
          className="sg-panel sg-info-topic"
          role="region"
          aria-label={topic.title}
          tabIndex={0}
        >
          <div key={topic.id} className="sg-info-answer">
            <h2>{topic.title}</h2>
            {topic.content}
          </div>
        </div>
      )}
    </section>
  )
}
