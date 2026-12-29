const LINKS = [['#input', 'Paste'], ['#review', 'Review'], ['#examples', 'Examples']]

export default function Navbar() {
  return (
    <header className="fixed top-0 z-30 flex w-full items-center justify-between border-b border-line bg-ink/60 px-6 py-4 backdrop-blur-md sm:px-12">
      <a href="#top" className="font-display text-heading font-extrabold">BriefReady</a>
      <nav className="flex gap-4 text-xs sm:gap-8 sm:text-sm">
        {LINKS.map(([href, label]) => (
          <a key={href} href={href} className="hover:text-signal">{label}</a>
        ))}
      </nav>
    </header>
  )
}
