@tailwind base;
@tailwind components;
@tailwind utilities;

html {
  scroll-behavior: smooth;
}

body {
  @apply bg-abyss text-chalk font-body antialiased;
  background-image:
    radial-gradient(ellipse 80% 50% at 50% -10%, rgba(62, 217, 196, 0.14), transparent),
    radial-gradient(ellipse 60% 40% at 90% 10%, rgba(245, 177, 68, 0.06), transparent);
}

::selection {
  background: rgba(62, 217, 196, 0.35);
  color: #eaeef7;
}

/* keyboard focus visibility, kept subtle but clearly present */
:focus-visible {
  outline: 2px solid #3ed9c4;
  outline-offset: 2px;
  border-radius: 4px;
}

.scanline-bg {
  background-image: linear-gradient(rgba(62, 217, 196, 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(62, 217, 196, 0.06) 1px, transparent 1px);
  background-size: 36px 36px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
