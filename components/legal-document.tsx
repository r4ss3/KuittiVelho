export function LegalDocument({
  eyebrow,
  title,
  updated,
  intro,
  sections,
}: {
  eyebrow: string
  title: string
  updated: string
  intro: string
  sections: { id?: string; title: string; paragraphs: string[] }[]
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-14 sm:py-16">
      <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">{eyebrow}</p>
      <h1 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 text-sm text-muted">Päivitetty {updated}</p>
      <p className="mt-6 text-base leading-8">{intro}</p>
      <div className="mt-10 grid gap-9">
        {sections.map((section, index) => (
          <section key={section.title} id={section.id}>
            <h2 className="font-serif text-2xl tracking-tight">
              {index + 1}. {section.title}
            </h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-base leading-8 text-ink/90">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
    </main>
  )
}
