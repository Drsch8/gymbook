import type { ReactNode } from 'react'

export function JournalHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <header className="journal-page-header"><div><p className="journal-eyebrow">{eyebrow}</p><h1>{title}</h1><p className="journal-page-description">{description}</p></div>{action}</header>
}

export function JournalEmpty({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="journal-empty"><span className="empty-symbol" aria-hidden="true">↗</span><h2>{title}</h2><p>{description}</p>{action}</div>
}
