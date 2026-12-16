interface SiteLogoProps {
  className?: string;
}

// Two images: the `dark` class on <html> (set by ThemeProvider, also for the
// "system" theme) decides which one is visible.
export function SiteLogo({ className = 'w-[200px]' }: SiteLogoProps) {
  return (
    <>
      <img src="/logo-light.webp" alt="logo" className={`${className} dark:hidden`} />
      <img src="/logo-dark.webp" alt="logo" aria-hidden="true" className={`${className} hidden dark:block`} />
    </>
  );
}
