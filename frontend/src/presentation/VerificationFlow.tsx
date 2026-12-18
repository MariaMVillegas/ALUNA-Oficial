import { SkeletonScreen } from "./Skeletons";
import { useEffect, useRef, useState, type SubmitEvent as ReactSubmitEvent } from "react";
import { Mail } from "lucide-react";
import { Alert, Button, TextInput } from "flowbite-react";
import { authService, type EmailChallenge } from "../application/services";
import { emitFeedback, getFeedbackSource } from "../application/feedback";
import { Field } from "./ui";

const emptyCode = () => Array<string>(6).fill("");
const secondsLeft = (date: number, now: number) => Math.max(0, Math.ceil((date - now) / 1000));

export function VerificationFlow({ initial, invitation, done }: {
  initial?: EmailChallenge;
  invitation?: string;
  done: () => void;
}) {
  const [challenge, setChallenge] = useState(initial);
  const [digits, setDigits] = useState(emptyCode);
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!invitation) return;
    let current = true;
    void authService.invitation(invitation).then(value => {
      if (current) setChallenge(value);
    }).catch(error => { if (current) setMessage(error.message); });
    return () => { current = false; };
  }, [invitation]);

  function fill(text: string, index: number) {
    const numbers = text.replace(/\D/g, "").slice(0, 6);
    const start = numbers.length === 6 ? 0 : index;
    setDigits(previous => previous.map((digit, position) => {
      if (!numbers && index === position) return "";
      return numbers[position - start] ?? digit;
    }));
    if (numbers) boxes.current[Math.min(start + numbers.length, 5)]?.focus();
  }

  const verificationToken = challenge?.verificationToken;
  const requiresPassword = challenge?.requiresPassword;
  const remaining = secondsLeft(challenge?.expiresAt ?? 0, now);
  const wait = secondsLeft(challenge?.resendAt ?? 0, now);

  async function run(source: HTMLElement | undefined, action: () => Promise<string>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    emitFeedback("progress", "Procesando solicitud.", source);
    try {
      emitFeedback("success", await action(), source);
    } catch (error) {
      const detail = (error as Error).message;
      setMessage(detail);
      emitFeedback("error", detail, source);
    } finally { setBusy(false); }
  }

  function submit(event: ReactSubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!verificationToken) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const source = (event.nativeEvent as SubmitEvent).submitter;
    void run(source instanceof HTMLElement ? source : getFeedbackSource(), async () => {
      if (correcting) {
        const result = await authService.correct({ ...fields, verificationToken });
        setChallenge(result);
        setDigits(emptyCode());
        setCorrecting(false);
        if (!result.delivered) throw Error("El correo se actualizó. No pudimos enviar el código. Puedes reenviarlo.");
        return "Correo actualizado. Revisa tu bandeja.";
      }
      if (requiresPassword && fields.password !== fields.confirmPassword) throw Error("Las contraseñas no coinciden.");
      const code = digits.join("");
      if (code.length !== 6) throw Error("Ingresa los seis dígitos del código.");
      await authService.verify({ ...fields, verificationToken, code }, !!requiresPassword);
      setVerified(true);
      return "Correo verificado.";
    });
  }

  return <section className="space-y-4" aria-busy={busy || (!challenge && !message)}>
    <div className="success-ring" aria-hidden="true"><Mail size={27} /></div>
    <h2 ref={title} tabIndex={-1} className="font-title text-xl font-bold">
      {verified ? "Correo verificado" : "Verifica tu correo electrónico"}
    </h2>
    {verified ? (
      <p role="status">{requiresPassword
        ? "Guardamos tu contraseña. Administración debe aprobar tus credenciales antes de habilitar tu acceso."
        : "Ya puedes iniciar sesión con tu cuenta."}</p>
    ) : challenge ? <p className="text-sm text-muted">
      {challenge.delivered ? "Enviamos un código a " : "El envío del código no está confirmado para "}
      <strong className="break-all">{challenge.email}</strong>.
    </p> : !message && invitation && <>
      <p role="status" className="sr-only">Consultando la invitación…</p>
      <SkeletonScreen variant="invitation" />
    </>}
    {!verified && challenge && <form className="space-y-4" onSubmit={submit}>
      {correcting ? <>
        <Field label="Nuevo correo"><TextInput name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Contraseña actual"><TextInput name="password" type="password" minLength={8}
          maxLength={128} autoComplete="current-password" required /></Field>
      </> : <>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Código de seis dígitos</legend>
          <div className="otp-inputs">
            {digits.map((digit, index) => <input key={index} ref={element => { boxes.current[index] = element; }}
              type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"}
              aria-label={`Dígito ${index + 1} de 6`} value={digit} disabled={busy}
              onFocus={event => event.currentTarget.select()}
              onChange={event => fill(event.target.value, index)}
              onPaste={event => { event.preventDefault(); fill(event.clipboardData.getData("text"), index); }}
              onKeyDown={event => {
                if (event.key === "ArrowLeft" || (event.key === "Backspace" && !digit))
                  boxes.current[index - 1]?.focus();
                if (event.key === "ArrowRight") boxes.current[index + 1]?.focus();
              }}
            />)}
          </div>
        </fieldset>
        <p className="text-sm text-muted">
          {remaining > 0 ? `Vence en ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`
            : "El código venció. Pulsa Reenviar código para recibir otro."}
        </p>
        {requiresPassword && <>
          <Field label="Nueva contraseña"><TextInput name="password" type={showPassword ? "text" : "password"}
            minLength={8} maxLength={128} autoComplete="new-password" required /></Field>
          <Field label="Confirmar contraseña"><TextInput name="confirmPassword" type={showPassword ? "text" : "password"}
            minLength={8} maxLength={128} autoComplete="new-password" required /></Field>
          <button type="button" className="nav-ghost" onClick={() => setShowPassword(value => !value)}>
            {showPassword ? "Ocultar contraseñas" : "Mostrar contraseñas"}
          </button>
        </>}
      </>}
      {message && <Alert color="failure" role="alert">{message}</Alert>}
      <Button type="submit" className="btn-primary w-full" disabled={busy || (!correcting && !remaining)}>
        {busy ? "Procesando…" : correcting ? "Actualizar correo" : requiresPassword ? "Verificar y guardar contraseña" : "Verificar correo"}
      </Button>
      <div className="flex flex-wrap gap-2">
        {!correcting && <Button type="button" color="light" disabled={busy || wait > 0} onClick={event => {
          const source = event.currentTarget;
          void run(source, async () => {
            const result = await authService.resend(challenge.verificationToken);
            setChallenge(result);
            setDigits(emptyCode());
            if (!result.delivered) throw Error("No pudimos enviar el código. Espera antes de intentarlo nuevamente.");
            return "Enviamos un nuevo código.";
          });
        }}>{wait > 0 ? `Reenviar en ${wait} s` : "Reenviar código"}</Button>}
        {!invitation && <Button type="button" color="light" disabled={busy} onClick={event => {
          if (correcting) emitFeedback("cancel", "Cambio de correo cancelado.", event.currentTarget);
          setCorrecting(value => !value);
          setMessage("");
        }}>{correcting ? "Cancelar cambio" : "Corregir correo"}</Button>}
      </div>
    </form>}
    {!challenge && message && <Alert color="failure" role="alert">{message}</Alert>}
    <Button type="button" color="light" disabled={busy} onClick={done}>Volver al inicio de sesión</Button>
  </section>;
}
