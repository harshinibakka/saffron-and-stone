import { Copy, Mail, MapPin, Phone } from 'lucide-react';
import type { NavSection, PageRoute } from './Header';

interface FooterProps {
  onNavigate: (page: PageRoute, sectionId?: NavSection) => void;
  onShowToast: (message: string) => void;
}

export function Footer({ onNavigate, onShowToast }: FooterProps) {
  const currentYear = new Date().getFullYear();

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      onShowToast(`${label} copied: ${value}`);
    } catch {
      onShowToast(`${label}: ${value}`);
    }
  };

  return (
    <footer
      id="find-us"
      className="bg-[#263d32] px-5 pt-11 pb-6 text-[#e9eee8] sm:px-[5.5vw] md:px-8"
    >
      <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-9 sm:grid-cols-2 md:grid-cols-[2fr_1.2fr_1.2fr]">
        <div>
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home', 'home');
            }}
            className="inline-flex items-center gap-2.5"
          >
            <span className="flex h-[40px] w-[40px] shrink-0 flex-col items-center justify-center rounded-full border-[1.25px] border-[#b6c4b8] font-serif text-[11px] leading-[0.82] font-semibold text-[#e9eee8]">
              <span>S</span>
              <span className="text-[8px] text-[#e59a5a]">&amp;</span>
              <span>S</span>
            </span>
            <span className="font-sans text-[12px] leading-[1.15] font-bold tracking-[0.11em] text-[#e9eee8] uppercase">
              Saffron <span className="text-[#e59a5a]">&amp;</span> Stone
              <small className="mt-1 block text-[7px] font-medium tracking-[0.23em] text-[#bdc9bf]">
                Good food, good mood
              </small>
            </span>
          </a>
          <p className="mt-4 font-serif text-[15px] leading-[1.6] text-[#bdc9bf]">
            Good food brings us together.
            <br />
            We just bring it to your door.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 text-[11px] text-[#bdc9bf]">
          <strong className="mb-0.5 text-[12px] font-semibold text-white">Find us</strong>
          <button
            type="button"
            onClick={() => handleCopy('Address', '12 Garden Lane, Portland')}
            className="inline-flex items-center gap-2 text-left transition-colors hover:text-white"
            aria-label="Copy address 12 Garden Lane, Portland"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#e6a46a]" aria-hidden="true" />
            <span>12 Garden Lane, Portland</span>
          </button>

          <div className="flex items-center gap-2">
            <a
              href="mailto:hello@saffronandstone.co"
              onClick={() => handleCopy('Email', 'hello@saffronandstone.co')}
              className="inline-flex items-center gap-2 underline decoration-[#496052] underline-offset-4 transition-colors hover:text-white hover:decoration-[#e6a46a]"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 text-[#e6a46a]" aria-hidden="true" />
              <span>hello@saffronandstone.co</span>
            </a>
            <button
              type="button"
              onClick={() => handleCopy('Email', 'hello@saffronandstone.co')}
              aria-label="Copy email address"
              className="rounded p-1 text-[#9faf9f] transition-colors hover:text-white"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="tel:+15035550184"
              onClick={() => handleCopy('Phone', '(503) 555-0184')}
              className="inline-flex items-center gap-2 underline decoration-[#496052] underline-offset-4 transition-colors hover:text-white hover:decoration-[#e6a46a]"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 text-[#e6a46a]" aria-hidden="true" />
              <span>(503) 555-0184</span>
            </a>
            <button
              type="button"
              onClick={() => handleCopy('Phone', '(503) 555-0184')}
              aria-label="Copy phone number"
              className="rounded p-1 text-[#9faf9f] transition-colors hover:text-white"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 text-[11px] text-[#bdc9bf]">
          <strong className="mb-0.5 text-[12px] font-semibold text-white">Come hungry</strong>
          <span>Mon – Fri &nbsp; 11am – 9pm</span>
          <span>Sat – Sun &nbsp; 10am – 10pm</span>
          <span className="mt-1.5 font-serif text-[14px] italic text-[#e6a46a]">
            Made with love, always.
          </span>
        </div>
      </div>

      <div className="mx-auto mt-9 flex max-w-[1120px] flex-wrap items-center justify-between gap-3 border-t border-[#496052] pt-4 text-[10px] text-[#9faf9f]">
        <span>© {currentYear} Saffron &amp; Stone</span>
        <div className="flex flex-wrap items-center gap-4">
          <span>Fresh ingredients. Good intentions.</span>
          <a
            href="#admin"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('admin');
            }}
            className="underline decoration-[#496052] underline-offset-4 transition-colors hover:text-white hover:decoration-[#e6a46a]"
          >
            Admin portal
          </a>
        </div>
      </div>
    </footer>
  );
}
