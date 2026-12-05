import Link from 'next/link';
export function PublicHeader(){
 return <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5">
  <Link href="/about" className="text-lg font-semibold tracking-[.16em]">AYATI</Link>
  <nav aria-label="Public navigation" className="flex flex-wrap items-center gap-4 text-sm">
   <Link href="/pricing" className="underline-offset-4 hover:underline">Membership</Link>
   <Link href="/quran" className="underline-offset-4 hover:underline">Quran</Link>
   <Link href="/" className="rounded-xl bg-[#102C26] px-4 py-3 font-semibold text-[#F7F4EB]">Open reader</Link>
  </nav>
 </header>;
}
