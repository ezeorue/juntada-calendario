import { Logo } from './Logo'

export function SplashScreen({ message = 'Entrando a tu juntada…' }) {
  return (
    <div className="relative z-10 grid min-h-[100dvh] place-items-center px-6">
      <div className="animate-fade text-center">
        <div className="mx-auto w-fit animate-float">
          <Logo showWordmark={false} markClassName="size-14 rounded-[18px]" />
        </div>
        <p className="mt-4 text-2xl font-extrabold tracking-[-0.04em]">
          juntada<span className="text-grape">.</span>
        </p>
        <p className="mt-2 text-xs font-medium text-ink-soft">{message}</p>
        <div className="mt-5 flex items-center justify-center gap-1.5">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className="size-1.5 animate-pulse-soft rounded-full bg-grape"
              style={{ animationDelay: `${index * 160}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
