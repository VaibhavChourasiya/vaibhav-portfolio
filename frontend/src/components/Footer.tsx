interface FooterProps {
  onNavigateAdmin: () => void;
}

export function Footer({ onNavigateAdmin }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-800/80 py-8 bg-[#0B0F19]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <p className="tabular-nums">
          © {year} Vaibhav Chourasiya · Full-Stack Web Developer &amp; IT/MIS Specialist
        </p>

        <div className="flex items-center gap-6">
          <a href="#work" className="hover:text-white transition-colors">
            Work
          </a>
          <a href="#skills" className="hover:text-white transition-colors">
            Skills
          </a>
          <a href="#experience" className="hover:text-white transition-colors">
            Experience
          </a>
          <a href="#contact" className="hover:text-white transition-colors">
            Contact
          </a>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="text-slate-500 hover:text-cyan-400 transition-colors cursor-pointer"
          >
            Admin
          </button>
        </div>
      </div>
    </footer>
  );
}
