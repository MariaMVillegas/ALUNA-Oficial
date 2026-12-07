import { Button } from "flowbite-react";

export function SpecialistTest({ onStart }: { onStart: () => void }) {
  return <section className="specialist-test scroll-mt-6" aria-labelledby="specialist-test-title">
    <div>
      <h2 id="specialist-test-title" className="font-title text-2xl font-bold text-ink md:text-3xl">Encuentra tu especialista ideal</h2>
      <p className="mt-2 text-base text-muted">Responde algunas preguntas y te ayudaremos a encontrar el especialista más adecuado para ti.</p>
    </div>
    <Button type="button" className="btn-primary" onClick={onStart}>Comenzar test</Button>
  </section>;
}
