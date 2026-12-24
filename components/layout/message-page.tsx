/**
 * message-page.tsx: a page that only says something and offers a way on: an error, or an address
 * that doesn't exist.
 */

export function MessagePage({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="shell py-16 lg:py-24">
      <h1 className="display text-[36px] sm:text-[48px]">{title}</h1>
      <p className="mt-4 mb-8 text-[17px] leading-7 text-soft">{text}</p>
      {children}
    </div>
  )
}
