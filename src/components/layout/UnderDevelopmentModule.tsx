"use client";

import AppShell from "@/components/layout/AppShell";

export default function UnderDevelopmentModule({ name }: { name: string }) {
  return <AppShell title={name} hideHeader>
    <section className="under-development-module" aria-labelledby="development-title">
      <div className="under-development-icon" aria-hidden="true">
        <svg viewBox="0 0 48 48"><path d="M9 16h30v14H9zM13 12v8m22-8v8M14 16l8 8m0-8 8 8m0-8 8 8M16 30v8m16-8v8"/></svg>
      </div>
      <h1 id="development-title">{name}</h1>
      <p>This module is under development.</p>
      <span><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M10 6v4l3 2"/></svg>Coming soon</span>
    </section>
  </AppShell>;
}
