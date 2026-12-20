import { useViewState, useExitGuard, useFormChanges } from "./navigation";
import { useState, type ReactNode } from "react";
import { BriefcaseBusiness, Camera, Eye, LockKeyhole, Settings, ShieldCheck, UserRound } from "lucide-react";
import { authService, dataService } from "../application/services";
import { useAction, useLoad } from "../application/hooks";
import type { MyAccount } from "../domain/models";
import { Feedback, Field, Panel } from "./ui";
import { ProfessionalProfile } from "./ProfessionalDirectory";
import "./my-account.css";

async function preparePhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
    throw Error("Elige una foto JPG, PNG o WebP de hasta 2 MB.");
  }
  const bitmap = await createImageBitmap(file).catch(() => { throw Error("No pudimos abrir esta imagen."); });
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    if (side < 128) throw Error("La foto debe medir al menos 128 × 128 px.");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(side, 512);
    const context = canvas.getContext("2d");
    if (!context) throw Error("Este navegador no pudo preparar la foto.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", .88).slice("data:image/jpeg;base64,".length);
  } finally {
    bitmap.close();
  }
}

function Security({ profile, update }: { profile: MyAccount; update: (value: MyAccount) => void }) {
  const securityChanges = useFormChanges();
  const passwordAction = useAction();
  const emailAction = useAction();
  const [challenge, setChallenge] = useState<{ email: string; token: string } | null>(null);
  return <>
    <Panel title="Contraseña">
      <p className="text-muted">Al cambiarla, volverás a iniciar sesión.</p>
      <Feedback state={passwordAction} />
      <form onChange={securityChanges.onChange} onSubmit={(event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        void passwordAction.run(async () => {
          if (data.password !== data.confirm) throw Error("Las contraseñas no coinciden.");
          await authService.password({ currentPassword: data.currentPassword, password: data.password });
          window.dispatchEvent(new Event("aluna:unauthorized"));
        });
      }}>
        <Field label="Contraseña actual"><input name="currentPassword" type="password" maxLength={128} required autoComplete="current-password" /></Field>
        <div className="account-fields">
          <Field label="Nueva contraseña"><input name="password" type="password" minLength={8} maxLength={128} required autoComplete="new-password" /></Field>
          <Field label="Repite la nueva contraseña"><input name="confirm" type="password" minLength={8} maxLength={128} required autoComplete="new-password" /></Field>
        </div>
        <button className="aluna-button-primary" disabled={passwordAction.busy}>Cambiar y volver a iniciar sesión</button>
      </form>
    </Panel>
    <Panel title="Correo de acceso">
      <p className="text-muted">Tu correo actual es <strong translate="no">{profile.email}</strong>. El cambio se aplica al confirmar el código enviado al nuevo correo.</p>
      <Feedback state={emailAction} />
      {challenge ? <form key="confirm-email" onChange={securityChanges.onChange} onSubmit={(event) => {
        event.preventDefault();
        const code = new FormData(event.currentTarget).get("code");
        void emailAction.run(async () => {
          update(await authService.confirmAccountEmail({ token: challenge.token, code }));
          securityChanges.saved();
          setChallenge(null);
        }, "Correo de acceso actualizado.");
      }}>
        <p>Enviamos un código a <strong translate="no">{challenge.email}</strong>. Vence en 10 minutos.</p>
        <Field label="Código de seis dígitos"><input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required /></Field>
        <div className="live-actions">
          <button className="aluna-button-primary" disabled={emailAction.busy}>Confirmar correo</button>
          <button type="button" disabled={emailAction.busy} onClick={() => setChallenge(null)}>Solicitar otro código</button>
        </div>
      </form> : <form key="request-email" onChange={securityChanges.onChange} onSubmit={(event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        void emailAction.run(async () => {
          setChallenge(await authService.requestAccountEmail(data));
          securityChanges.saved();
        }, "Código de confirmación enviado.");
      }}>
        <div className="account-fields">
          <Field label="Correo nuevo"><input name="email" type="email" autoComplete="email" required maxLength={190} /></Field>
          <Field label="Tu contraseña actual"><input name="currentPassword" type="password" required maxLength={128} autoComplete="current-password" /></Field>
        </div>
        <button className="aluna-button-primary" disabled={emailAction.busy}>Enviar confirmación</button>
      </form>}
    </Panel>
  </>;
}

const tabs = [["data", "Mis datos", UserRound], ["security", "Seguridad", LockKeyhole], ["preferences", "Preferencias", Settings]] as const;
type AccountTab = typeof tabs[number][0] | "professional";

const profileFields = [
  { key: "professionalDescription", label: "Presentación profesional", limit: 500 },
  { key: "professionalEducation", label: "Formación académica", limit: 1200 },
  { key: "professionalExperience", label: "Experiencia profesional", limit: 1200 },
  { key: "professionalCareAreas", label: "Áreas de atención", limit: 1000 },
  { key: "professionalHeadline", label: "Frase destacada", limit: 120 },
] as const;
type ProfileDraft = Partial<Record<typeof profileFields[number]["key"], string>>;

function ProfilePreview({ profile, photo, back }: { profile: MyAccount; photo?: string | null; back: () => void }) {
  const slots = useLoad(() => dataService.list("slots"));
  return <div className="my-account">
    <header className="aluna-page-intro"><h1>Vista previa de mi perfil</h1></header>
    <ProfessionalProfile person={profile} slots={slots} back={back}
      photoSrc={photo ? `data:image/jpeg;base64,${photo}` : undefined} />
  </div>;
}

export function MyAccountPage({ preferences }: { preferences: ReactNode }) {
  const data = useLoad(authService.account);
  const action = useAction();
  const [saved, setSaved] = useState<MyAccount | null>(null);
  const [tab, setTab] = useViewState<AccountTab>("MyAccount.tab", "data");
  const [draft, setDraft] = useState<ProfileDraft>({});
  const [preview, setPreview] = useViewState("MyAccount.preview", false, true);
  const [photo, setPhoto] = useState<string | null>();
  const [photoError, setPhotoError] = useState("");
  const [readingPhoto, setReadingPhoto] = useState(false);
  const profile = saved ?? data.data;
  const changes = useFormChanges();
  useExitGuard((target) => !(preview && target?.page === "Configuración") && (photo !== undefined || Object.keys(draft).some(k =>
    draft[k as keyof ProfileDraft] !== (profile?.[k as keyof ProfileDraft] ?? ""))));
  const visiblePhoto = photo === undefined ? profile?.photo : photo;
  const professional = profile?.role === "professional";
  const initials = profile?.name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join("");
  const accountTabs = professional ? [...tabs, ["professional", "Perfil profesional", BriefcaseBusiness] as const] : tabs;

  return <>
    {preview && profile && professional && <ProfilePreview profile={{ ...profile, ...draft }} photo={visiblePhoto} back={() => setPreview(false)} />}
    <div hidden={preview && !!profile && professional}><div className="my-account">
    <header className="aluna-page-intro">
      <h1>Mi cuenta</h1>
      <p>Administra tus datos personales, tu acceso y tus preferencias.</p>
    </header>
    <Feedback state={data} skeleton="account" />
    {profile && <div className="account-layout">
      <aside className="account-summary" aria-label="Resumen del perfil">
        {visiblePhoto ? <img className="account-photo" src={`data:image/jpeg;base64,${visiblePhoto}`} alt="Foto de perfil" /> : <span className="account-photo" aria-hidden="true">{initials}</span>}
        {(tab === "data" || tab === "professional") && <div className="account-photo-controls">
          <label className="account-photo-picker">
            <Camera size={18} aria-hidden="true" /> {readingPhoto ? "Preparando foto…" : "Subir foto"}
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={readingPhoto || action.busy} aria-describedby="account-photo-requirements" onChange={async (event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (!file) return;
              setPhotoError("");
              setReadingPhoto(true);
              try { setPhoto(await preparePhoto(file)); }
              catch (error) { setPhotoError((error as Error).message); }
              finally { setReadingPhoto(false); }
            }} />
          </label>
          <p id="account-photo-requirements">JPG, PNG o WebP. Máx. 2 MB y mínimo 128 × 128 px.</p>
          {visiblePhoto && <button type="button" className="account-remove-photo" disabled={readingPhoto || action.busy} onClick={() => { setPhoto(null); setPhotoError(""); }}>Quitar foto</button>}
          {photo !== undefined && <p>Guarda los cambios para actualizar tu foto.</p>}
          <Feedback state={{ error: photoError }} />
        </div>}
        <strong translate="no">{profile.name}</strong>
        <p translate="no">{profile.email}</p>
      </aside>
      <div className="account-content">
        <div className="underline-tabs account-tabs" role="group" aria-label="Secciones de Mi cuenta">
          {accountTabs.map(([key, label, Icon]) => <button key={key} type="button" className={`utab ${tab === key ? "utab-active" : ""}`} aria-pressed={tab === key} onClick={() => setTab(key)}><Icon size={16} aria-hidden="true" />{label}</button>)}
        </div>
        <div hidden={tab !== "data"}>
          <Panel title="Mis datos" className="account-data">
            {profile.emailVerified && <span className="account-verified"><ShieldCheck size={17} aria-hidden="true" /> Correo verificado</span>}
            <Feedback state={action} />
            <form onChange={changes.onChange} onSubmit={(event) => {
              event.preventDefault();
              if (readingPhoto) return;
              const fields = Object.fromEntries(new FormData(event.currentTarget));
              void action.run(async () => {
                setSaved(await authService.saveAccount({ ...fields, ...(photo === undefined ? {} : { photo }) }));
                changes.saved();
                setPhoto(undefined);
                setPhotoError("");
              }, "Guardamos tus cambios.");
            }}>
              <Field label="Nombre"><input name={professional ? undefined : "name"} minLength={2} maxLength={120} required readOnly={professional} defaultValue={profile.name} autoComplete="name" /></Field>
              <div>
                <Field label="Correo"><input type="email" value={profile.email} readOnly aria-describedby="account-email-help" /></Field>
                <p id="account-email-help" className="account-help">Puedes cambiar tu correo desde Seguridad.</p>
              </div>
              <div className="account-fields">
                <Field label="Teléfono"><input type="tel" name="phone" maxLength={30} autoComplete="tel" defaultValue={profile.phone || ""} /></Field>
                <Field label="Ocupación"><input name="career" maxLength={120} defaultValue={profile.career || ""} /></Field>
              </div>
              <button className="aluna-button-primary" disabled={action.busy || readingPhoto}>Guardar cambios</button>
            </form>
          </Panel>
        </div>
        <div hidden={tab !== "security"}><Security profile={profile} update={setSaved} /></div>
        <div hidden={tab !== "preferences"}>{preferences}</div>
        {professional && <div hidden={tab !== "professional"}>
          <Panel title="Perfil profesional" className="account-data">
            <Feedback state={action} />
            <form onSubmit={(event) => {
              event.preventDefault();
              if (readingPhoto) return;
              void action.run(async () => {
                setSaved(await authService.saveAccount({ ...draft, ...(photo === undefined ? {} : { photo }) }));
                setDraft({});
                setPhoto(undefined);
                setPhotoError("");
              }, "Guardamos tus cambios.");
            }}>
              <div className="account-fields">
                <Field label="Especialidad"><input value={profile.specialty || ""} readOnly /></Field>
                <Field label="Colegiatura"><input value={profile.license || ""} readOnly /></Field>
              </div>
              {profileFields.map(({ key, label, limit }) => {
                const value = draft[key] ?? profile[key] ?? "";
                const change = (next: string) => setDraft((previous) => ({ ...previous, [key]: next }));
                return <Field key={key} label={label}>{key === "professionalHeadline"
                  ? <input name={key} value={value} maxLength={limit} onChange={(event) => change(event.target.value)} />
                  : <textarea name={key} rows={4} value={value} maxLength={limit} onChange={(event) => change(event.target.value)} />}</Field>;
              })}
              <div className="live-actions">
                <button type="button" disabled={action.busy || readingPhoto} onClick={() => setPreview(true)}>
                  <Eye size={17} aria-hidden="true" /> Vista previa de mi perfil
                </button>
                <button className="aluna-button-primary" disabled={action.busy || readingPhoto}>Guardar cambios</button>
              </div>
            </form>
          </Panel>
        </div>}
      </div>
    </div>}
  </div></div></>;
}
