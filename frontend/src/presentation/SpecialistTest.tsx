import { Button } from "flowbite-react";
import { ArrowRight, UserRoundPlus } from "lucide-react";

export function SpecialistTest({ onStart, requiresAccount }: { onStart: () => void; requiresAccount: boolean }) {
  return <section className="specialist-test scroll-mt-6" aria-labelledby="specialist-test-title">
    <span className="icon-tile lavender"><UserRoundPlus size={30} aria-hidden="true" /></span>
    <div>
      <h2 id="specialist-test-title" className="font-title text-2xl font-bold text-ink md:text-3xl">Encuentra tu especialista ideal</h2>
      <p className="mt-2 text-base text-muted">Responde algunas preguntas y te ayudaremos a encontrar el especialista más adecuado para ti.</p>
    </div>
    <div className="grid gap-2">
      <Button type="button" color="light" className="nav-ghost" aria-describedby={requiresAccount ? "test-account" : undefined} onClick={onStart}>Comenzar test <ArrowRight className="ml-2" size={18} aria-hidden="true" /></Button>
      {requiresAccount && <p id="test-account" className="text-center text-sm text-muted">Necesitas una cuenta para comenzar.</p>}
    </div>
  </section>;
}
