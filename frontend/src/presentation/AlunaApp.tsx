import { watchIdleSession } from "../application/idle-session";
import AccessibilityIcon from "../components/AccessibilityIcon";
import type { Role } from "../domain/models";
import { authService, currentUser, dataService, type EmailChallenge } from "../application/services";
import { apiAsset, HttpError } from "../infrastructure/http";
import { UserPortrait } from "./UserPortrait";
import { useLoad } from "../application/hooks";
import { wallDate } from "../i18n/formats";
import { WorkspaceFallback } from "./Skeletons";
import "./landing.css";
import "./auth-public.css";
import { checkSession, loadWorkspace, preparedPage } from "./workspace-startup";
import { Feedback } from "./ui";
import type { SearchRequest } from "../application/search";
import {
  emitFeedback,
  getFeedbackSource,
} from "../application/feedback";
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useLayoutEffect,
  useSyncExternalStore,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  TextInput,
} from "flowbite-react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bell,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Eye,
  EyeOff,
  FolderOpen,
  Heart,
  CirclePlay,
  HeartHandshake,
  Home,
  Leaf,
  ListChecks,
  LockKeyhole,
  LogIn,
  LogOut,
  Mail,
  Menu,
  MessageCircleHeart,
  Settings,
  ShieldCheck,
  UserRound,
  UserRoundPlus,
  UsersRound,
  X,
} from "lucide-react";

type PublicView = "landing" | "login" | "register" | "recover";
type Dialog = "privacy" | "terms" | null;

import { Navigation, Trail, Back, useExitGuard } from "./navigation";

const LazyRolePage = lazy(loadWorkspace);
const SearchResults = lazy(() => import("./SearchResults").then((module) => ({ default: module.SearchResults })));
const ResetPassword = lazy(() => import("./Profile").then((module) => ({ default: module.ResetPassword })));
const VerificationFlow = lazy(() => import("./VerificationFlow").then((module) => ({ default: module.VerificationFlow })));
const SpecialistTest = lazy(() => import("./SpecialistTest").then((module) => ({ default: module.SpecialistTest })));
function InteractionShell({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<Dialog>(null);

  const handleAction = (event: MouseEvent<HTMLDivElement>) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-policy-dialog]");
    if (button?.dataset.policyDialog === "privacy") setDialog("privacy");
    if (button?.dataset.policyDialog === "terms") setDialog("terms");
  };

  return (
    <div onClick={handleAction}>
      {children}
      <Modal show={dialog !== null} onClose={() => setDialog(null)}
        theme={{ content: { inner: "aluna-policy-modal bg-surface text-ink" } }}>
        <ModalHeader>
          {dialog === "privacy" ? "Aviso de privacidad" : "Términos de uso"}
        </ModalHeader>
        <ModalBody>
            <div className="space-y-3 text-sm leading-6 text-muted">
              <div>
                Aluna protege la información personal y de bienestar. Los datos
                solo se muestran a personas autorizadas según su rol.
              </div>
              <div>
                No compartimos contenido sensible en notificaciones y puedes
                revisar o actualizar tus preferencias desde tu cuenta.
              </div>
              {dialog === "privacy" && (
                <a href="/privacidad" className="font-bold text-primary-deep underline">
                  Leer la política de privacidad completa
                </a>
              )}
              {dialog === "terms" && (
                <div>
                  El contenido de orientación no constituye un diagnóstico. El
                  uso de la plataforma debe respetar la confidencialidad y las
                  normas de convivencia de ALUNA.
                </div>
              )}
            </div>
        </ModalBody>
        <ModalFooter>
          <Button className="btn-primary" onClick={() => setDialog(null)}>
            Entendido
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}

const roleLabels: Record<Role, string> = {
  student: "Usuario",
  professional: "Profesional",
  admin: "Administración",
};

const studentNav = [
  ["Inicio", Home],
  ["Cuestionarios", BookOpen],
  ["Bienestar", Heart],
  ["Mis citas", CalendarDays],
  ["Muro", MessageCircleHeart],
  ["Cuentos", BookOpen],
  ["Recursos", FolderOpen],
] as const;

const studentFooterNav = [
  ["Notificaciones", Bell],
  ["Configuración", Settings],
  ["Ayuda", CircleHelp],
] as const;
const emptyNav = [] as const;

const professionalNav = [
  ["Inicio", Home],
  ["Cuestionarios", BookOpen],
  ["Evaluaciones y seguimiento", BookOpen],
  ["Agenda", CalendarDays],
  ["Consultas y alertas", Bell],
  ["Pacientes", UsersRound],
  ["Atención", HeartHandshake],
  ["Recursos", Leaf],
  ["Cuentos", BookOpen],
  ["Muro", MessageCircleHeart],
  ["Configuración", Settings],
] as const;

const adminNav = [
  ["Inicio", Home],
  ["Gestión de cuestionarios", BookOpen],
  ["Usuarios", UsersRound],
  ["Profesionales", HeartHandshake],
  ["Administradores", ShieldCheck],
  ["Moderación", MessageCircleHeart],
  ["Recursos", FolderOpen],
  ["Cuentos", BookOpen],
  ["Configuración", Settings],
  ["Notificaciones", Bell],
] as const;

const navByRole = {
  student: studentNav,
  professional: professionalNav,
  admin: adminNav,
};

// A navigation hint only. The server remains the sole authority for the session.
function markWorkspace(open: boolean) {
  try {
    if (open) localStorage.setItem("aluna:workspace", "1");
    else localStorage.removeItem("aluna:workspace");
  } catch { /* Storage can be disabled. */ }
  if (!open) {
    try {
      sessionStorage.removeItem("aluna:section");
      sessionStorage.removeItem("aluna:layout");
    } catch { /* Optional navigation history. */ }
  }
}

function allowedSection(role: Role, section: string) {
  return navByRole[role].some(([label]) => label === section)
    || (role === "student" && studentFooterNav.some(([label]) => label === section))
    || section === "Ayuda";
}

function restoredSection(role: Role) {
  try {
    const section = sessionStorage.getItem("aluna:section");
    if (section && allowedSection(role, section)) return section;
  } catch { /* Fall back to the dashboard. */ }
  return "Inicio";
}

// Rendered statically by Astro. No account information or interactive controls.
export function SessionShell({ children }: { children?: ReactNode } = {}) {
  return <div className="app-shell session-shell">
    <aside className="sidebar" aria-hidden="true">
      <Logo />
      <div className="aluna-skeleton-screen mt-7">
        {Array.from({ length: 8 }, (_, index) => <span key={index} className="skeleton-line sk-block medium" />)}
      </div>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="topbar" aria-hidden="true">
        <span className="skeleton-line sk-block sk-tile lg:hidden" />
        <span className="topbar-page w-24"><span className="skeleton-line sk-block" /></span>
        <div className="aluna-search flex-1"><span className="skeleton-line sk-block sk-field" /></div>
        <div className="topbar-tools">
          <span className="skeleton-line sk-block sk-tile" />
          <span className="skeleton-line sk-block sk-tile" />
          <span className="skeleton-line sk-block sk-avatar" />
        </div>
      </header>
      <main className="workspace">
        <div className="mb-4" aria-hidden="true"><span className="skeleton-line sk-block sk-button" /></div>
        {children ?? <div id="session-shape" />}
      </main>
    </div>
  </div>;
}

// Only distinct layouts are needed. Shared pages use the same fallback across roles.
export const previewPages = [...new Set([
  ...studentNav, ...studentFooterNav, ...professionalNav, ...adminNav,
].map(([page]) => page))];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="logo-mark">
        <Leaf size={compact ? 18 : 21} strokeWidth={2.5} />
      </div>
      {!compact && (
        <div className="font-title text-xl font-bold text-ink">aluna</div>
      )}
    </div>
  );
}

function AccessibilityToggle() {
  return (
    <button
      type="button"
      className="aluna-accessibility-toggle"
      data-accessibility-trigger
      aria-label="Accesibilidad"
      aria-haspopup="dialog"
      aria-controls="aluna-accessibility"
      aria-expanded="false"
    >
      <AccessibilityIcon />
    </button>
  );
}

function Title({
  children,
  eyebrow,
  subtitle,
}: {
  children: ReactNode;
  eyebrow?: string;
  subtitle?: string;
}) {
  return (
    <div>
      {eyebrow && (
        <div className="mb-2 text-xs font-bold uppercase tracking-widest text-primary">
          {eyebrow}
        </div>
      )}
      <h2 className="font-title text-2xl font-bold tracking-tight text-ink md:text-3xl">
        {children}
      </h2>
      {subtitle && (
        <div className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          {subtitle}
        </div>
      )}
    </div>
  );
}

function MiniTitle({ children }: { children: ReactNode }) {
  return <h3 className="font-title text-lg font-bold">{children}</h3>;
}
const scrollToSection = (id: string) =>
  document.getElementById(id)?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });

const resourceItems = [
  {
    name: "Manejo de la ansiedad",
    desc: "Ejercicios y estrategias",
  },
  {
    name: "Meditación guiada",
    desc: "Pausa para la calma",
  },
  {
    name: "Higiene del sueño",
    desc: "Ideas para tu descanso",
  },
  {
    name: "Organización del día a día",
    desc: "Organiza tus actividades",
  },
];
const landingLinks = [
  ["Cómo funciona", "como-funciona", ListChecks],
  ["Cómo te acompaña", "acompanamiento", HeartHandshake],
  ["Recursos", "recursos", BookOpen],
  ["Quiénes somos", "quienes-somos", UsersRound],
] as const;

const landingSteps = [
  { title: "Crea tu cuenta", text: "Regístrate y confirma tu correo para acceder a tu espacio de bienestar.", Icon: UserRoundPlus, tone: "lavender" },
  { title: "Empieza por tu bienestar", text: "Responde el cuestionario inicial o registra cómo te sientes. Puedes retomar el cuestionario cuando lo necesites.", Icon: ClipboardList, tone: "pink" },
  { title: "Reserva una cita", text: "Consulta el directorio, conoce a los profesionales y elige un horario entre los que estén publicados.", Icon: CalendarDays, tone: "blue" },
] as const;

const landingValues = [
  { title: "Bienestar para todas las personas", text: "Un espacio para quienes buscan orientación y herramientas para cuidar su bienestar emocional en el día a día.", Icon: UsersRound, tone: "blue" },
  { title: "Privacidad", text: "Al enviar un cuestionario general, tus respuestas quedan disponibles para el equipo profesional autorizado de ALUNA.", Icon: ShieldCheck, tone: "mint" },
  { title: "Accesibilidad", text: "Ajusta el tamaño del texto, el contraste y el idioma desde las opciones de accesibilidad.", Icon: Settings, tone: "lavender" },
] as const;

function LandingCards({ items }: { items: typeof landingSteps | typeof landingValues }) {
  return <div className="landing-card-grid">
    {items.map(({ title, text, Icon, tone }) => <Card key={title} className="soft-card landing-info-card">
      <span className={`icon-tile ${tone}`}><Icon size={23} aria-hidden="true" /></span>
      <MiniTitle>{title}</MiniTitle>
      <p className="text-muted leading-6">{text}</p>
    </Card>)}
  </div>;
}

function Landing({ go, onReturn, onSpecialistTest, onResources, startupNotice }: {
  onResources: () => void;
  go?: (view: PublicView) => void;
  onReturn?: () => void;
  onSpecialistTest?: () => void;
  startupNotice?: ReactNode;
}) {
  const wall = useLoad(() => !onReturn && document.documentElement.hasAttribute("data-aluna-restore")
    ? Promise.resolve([]) : dataService.publicPosts(), [], true);
  const returnButton = useRef<HTMLButtonElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const publicNav = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useEffect(() => {
    if (!onReturn) return;
    if (!window.matchMedia("(min-width: 64rem)").matches && !mobileMenuOpen) {
      setMobileMenuOpen(true);
      return;
    }
    returnButton.current?.focus({ preventScroll: true });
  }, [onReturn, mobileMenuOpen]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMobileMenuOpen(false);
      menuToggle.current?.focus();
    };
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !publicNav.current?.contains(event.target)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsideClick);
    };
  }, [mobileMenuOpen]);
  const closeMobileMenu = () => setMobileMenuOpen(false);
  return (
    <div className="aluna-landing min-h-screen bg-page">
      <div className="public-nav" ref={publicNav}>
        <Logo />
        <AccessibilityToggle />
        <button
          ref={menuToggle}
          type="button"
          className="landing-menu-toggle"
          aria-label={mobileMenuOpen ? "Cerrar menú principal" : "Abrir menú principal"}
          aria-controls="aluna-public-menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
        <div id="aluna-public-menu" className="landing-nav-menu" data-open={mobileMenuOpen}>
          <nav className="landing-nav-links" aria-label="Navegación de la página principal">
            {landingLinks.map(([label, target, Icon]) => (
              <a key={target} href={`#${target}`} onClick={closeMobileMenu}>
                <Icon size={19} aria-hidden="true" />{label}
              </a>
            ))}
          </nav>
          <div className="landing-nav-actions flex min-w-0 flex-wrap items-center justify-end gap-2">
            {onReturn ? (
              <Button
                ref={returnButton}
                size="sm"
                className="btn-primary"
                onClick={() => {
                  closeMobileMenu();
                  onReturn();
                }}
              >
                Volver al módulo
              </Button>
            ) : <>
              <Button
                color="light"
                size="sm"
                className="nav-ghost"
                onClick={() => {
                  closeMobileMenu();
                  go?.("login");
                }}
              >
                <LogIn className="mr-1.5" size={17} aria-hidden="true" /> Iniciar sesión
              </Button>
              <Button
                size="sm"
                color="light"
                className="btn-secondary"
                onClick={() => {
                  closeMobileMenu();
                  go?.("register");
                }}
              >
                Crear mi cuenta
              </Button>
            </>}
          </div>
        </div>
      </div>
      {startupNotice && <div className="landing-startup-notice">{startupNotice}</div>}

      <main aria-label="Página principal de ALUNA" className="mx-auto max-w-7xl px-5 pb-16 pt-4 md:px-8">
        <section className="aluna-intro grid items-center gap-6 rounded-2xl border border-line bg-surface p-6 md:grid-cols-2 md:p-10">
          <div className="min-w-0">
            <span className="intro-label"><Heart size={18} aria-hidden="true" />Bienestar emocional</span>
            <h1 className="font-title text-3xl font-bold leading-tight tracking-tight text-ink md:text-5xl">
              <span className="intro-es" translate="no">Tu bienestar merece un lugar donde puedas <span className="intro-highlight">ser tú.</span></span>
              <span className="intro-localized">Tu bienestar merece un lugar donde puedas ser tú.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted md:text-lg">
              Orientación, sesiones con profesionales y recursos para cuidar tu
              salud emocional en el día a día.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                size="lg"
                className="btn-primary"
                onClick={onReturn ?? (() => go?.("register"))}
              >
                {onReturn ? "Volver al módulo" : "Comenzar ahora"} <ArrowRight className="ml-2" size={18} />
              </Button>
              <Button
                size="lg"
                color="light"
                className="btn-secondary"
                onClick={() => scrollToSection("como-funciona")}
              >
                <CirclePlay className="mr-2" size={19} aria-hidden="true" />Conocer la plataforma
              </Button>
            </div>
          </div>
          <div className="intro-photo">
            <svg width="0" height="0" aria-hidden="true" className="absolute" focusable="false">
              <defs>
                <clipPath id="landing-portrait" clipPathUnits="objectBoundingBox">
                  <path d="M.016 .47 C.045 .21 .18 .018 .38 .038 S.59 .115 .79 .04 C.96 -.02 1 .15 .986 .36 S1 .72 .94 .86 C.86 1.05 .74 .9 .54 .96 S.14 .98 .06 .81 Q-.02 .68 .016 .47Z" />
                </clipPath>
              </defs>
            </svg>
            <img src="/aluna/acompanamiento.webp" alt="" width={1200} height={960} fetchPriority="high" />
          </div>
        </section>

        {onSpecialistTest && <Suspense fallback={null}><SpecialistTest onStart={onSpecialistTest} requiresAccount={!onReturn} /></Suspense>}

        <section id="como-funciona" className="landing-section" tabIndex={-1} aria-labelledby="como-funciona-title">
          <h2 id="como-funciona-title" className="font-title text-2xl font-bold text-ink md:text-3xl">Cómo funciona</h2>
          <p className="mt-2 text-muted">Desde tu primer registro hasta tu primera cita, tú eliges por dónde empezar.</p>
          <LandingCards items={landingSteps} />
        </section>

        <section id="acompanamiento" aria-label="Acompañamiento" className="mt-16 scroll-mt-6 md:mt-24" tabIndex={-1}>
          <div className="text-center">
            <Title eyebrow="Cómo te acompaña Aluna">
              Un espacio para cada momento
            </Title>
          </div>
          <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                title: "Comprende cómo te sientes",
                text: "Registra tu estado de ánimo y descubre patrones con calma, sin juicios.",
                Icon: Heart,
              },
              {
                title: "Habla con profesionales",
                text: "Encuentra acompañamiento y reserva una cita de manera sencilla y privada.",
                Icon: HeartHandshake,
              },
              {
                title: "Encuentra un momento de calma",
                text: "Explora ejercicios, cuentos y recursos creados para tu bienestar cotidiano.",
                Icon: Leaf,
              },
            ].map((item) => (
              <Card key={item.title} className="soft-card">
                <span className="icon-tile lavender"><item.Icon size={22} aria-hidden="true" /></span>
                <MiniTitle>{item.title}</MiniTitle>
                <div className="text-sm leading-6 text-muted">{item.text}</div>
              </Card>
            ))}
          </div>
        </section>

        <section id="recursos" aria-label="Recursos" className="mt-16 scroll-mt-6" tabIndex={-1}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Title subtitle="Explora las categorías de bienestar de ALUNA.">
              Recursos para tu día a día
            </Title>
            <div className="flex flex-wrap items-center gap-2">
            {!onReturn && <span id="resources-login" className="text-sm text-muted">Inicia sesión para acceder a todos los recursos.</span>}
            <Button
              color="light"
              size="sm"
              className="nav-ghost"
              aria-describedby={!onReturn ? "resources-login" : undefined}
              onClick={onResources}
            >
              Ver todos los recursos <ArrowRight size={15} className="ml-1" />
            </Button>
            </div>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {resourceItems.map((item) => (
              <Card key={item.name} className="soft-card">
                <span className="landing-resource-icon"><BookOpen size={21} aria-hidden="true" /></span>
                <div className="font-semibold text-ink">{item.name}</div>
                <div className="text-sm text-muted">{item.desc}</div>
              </Card>
            ))}
          </div>
        </section>

        <section
          id="muro-anonimo"
          className="mt-12 mb-12 scroll-mt-6"
          aria-label="Muro anónimo de ALUNA"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Title
              eyebrow="Comunidad ALUNA"
              subtitle="Lee mensajes aprobados por el equipo de bienestar. No mostramos nombres."
            >
              Muro anónimo
            </Title>
            {!onReturn && <Button
              className="btn-primary shrink-0"
              onClick={() => go?.("register")}
            >
              Escribir en el muro
            </Button>}
          </div>
          <Feedback state={wall} skeleton="publicPosts" />
          {wall.data?.length ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {wall.data.map((post) => (
                <Card key={post.id} className="soft-card min-w-0">
                  <div>
                    <div className="font-semibold text-ink">Participante anónimo</div>
                    <div className="text-sm text-muted">{post.category}</div>
                    <small>{wallDate(post.created_at)}</small>
                  </div>
                  <p translate="no" className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                    {post.body}
                  </p>
                </Card>
              ))}
            </div>
          ) : wall.data && (
            <p className="mt-5 text-sm text-muted">
              Aún no hay mensajes aprobados. Vuelve pronto para leer a la
              comunidad.
            </p>
          )}
        </section>

        <section id="quienes-somos" className="landing-section landing-about" tabIndex={-1} aria-labelledby="quienes-somos-title">
          <div className="landing-about-heading">
            <span className="icon-tile lavender"><Leaf size={23} aria-hidden="true" /></span>
            <div>
              <h2 id="quienes-somos-title" className="font-title text-2xl font-bold text-ink md:text-3xl">Quiénes somos</h2>
              <p className="mt-2 max-w-3xl text-muted">ALUNA es una plataforma integral de salud mental y acompañamiento para todas las personas. Reúne recursos de autocuidado, cuestionarios de bienestar y acceso a citas con profesionales en un mismo lugar.</p>
            </div>
          </div>
          <LandingCards items={landingValues} />
        </section>

      </main>
      <footer className="border-t border-line bg-surface px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col flex-wrap justify-between gap-5 md:flex-row md:items-center">
          <Logo />
          <div className="flex flex-wrap gap-1 text-sm text-muted">
            <Button color="light" size="xs" className="nav-ghost" data-policy-dialog="privacy">
              Privacidad
            </Button>
            <Button color="light" size="xs" className="nav-ghost" data-policy-dialog="terms">
              Términos
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function AuthFrame({
  title,
  text,
  register,
  go,
  children,
}: {
  title: string;
  text?: string;
  register: boolean;
  go: (view: PublicView) => void;
  children: ReactNode;
}) {
  return (
    <main className="auth-page auth-public" data-layout={register ? "registration" : "access"}>
      <div className="auth-shell">
        <div className="auth-visual-panel">
          <div className="auth-visual-toolbar">
            <Logo />
            <Button
              color="light"
              size="sm"
              className="nav-ghost w-fit"
              onClick={() => go("landing")}
            >
              <ArrowLeft size={16} className="mr-2" /> Volver
            </Button>
            <AccessibilityToggle />
          </div>
          <span className="auth-kicker"><Heart size={18} aria-hidden="true" />Bienestar emocional</span>
          <h1 className="mt-8 max-w-sm font-title text-3xl font-bold leading-tight text-ink">
            {title}
          </h1>
          {text && (
            <div className="mt-3 max-w-xs text-sm leading-6 text-muted">
              {text}
            </div>
          )}
          <picture className="auth-portrait">
            <source media="(min-width: 56.25rem)" srcSet="/aluna/acompanamiento.webp" />
            <img src={register ? "/aluna/register.png" : "/aluna/login.png"} alt="" width={1200} height={960} />
          </picture>
        </div>
        <div className="auth-form-panel">
          <Card className="soft-card w-full">{children}</Card>
        </div>
      </div>
    </main>
  );
}

const namePattern = /^\p{L}[\p{L}\p{M}]*(?:[ '’\-]\p{L}[\p{L}\p{M}]*)*$/u;

function Auth({ view, go, enter }: {
  view: Exclude<PublicView, "landing">;
  go: (view: PublicView) => void;
  enter: (role: Role) => void;
}) {
  const [sent, setSent] = useState(false);
  const [challenge, setChallenge] = useState<EmailChallenge | null>(null);
  const [fields, setFields] = useState({
    firstName: "", lastName: "", phone: "", email: "", password: "", confirmPassword: "",
  });
  const [touched, setTouched] = useState<Partial<Record<keyof typeof fields | "accepted", boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [remember, setRemember] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const register = view === "register";
  const login = view === "login";
  useExitGuard(() => register && !challenge && (accepted || Object.values(fields).some(Boolean)));
  const normalizedName = (value: string) => value.trim().normalize("NFC").replace(/\s+/gu, " ");
  const normalizedPhone = fields.phone.replace(/[\s()-]/g, "");
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()) && fields.email.trim().length <= 190;
  const errors = {
    firstName: namePattern.test(normalizedName(fields.firstName)) && normalizedName(fields.firstName).length <= 60 ? "" : "Ingresa tus nombres con letras.",
    lastName: namePattern.test(normalizedName(fields.lastName)) && normalizedName(fields.lastName).length <= 59 ? "" : "Ingresa tus apellidos con letras.",
    email: validEmail ? "" : "Ingresa un correo válido.",
    phone: /^(?:\+51)?9\d{8}$/.test(normalizedPhone) ? "" : "Ingresa un celular de 9 dígitos que empiece por 9.",
    password: fields.password.length >= 8 && fields.password.length <= 128 ? "" : "Usa entre 8 y 128 caracteres.",
    confirmPassword: fields.confirmPassword && fields.password === fields.confirmPassword ? "" : "Las contraseñas deben coincidir.",
    accepted: accepted ? "" : "Acepta los términos y la política de privacidad.",
  };
  type FieldName = keyof typeof fields;
  const showError = (key: keyof typeof errors) => (attempted || touched[key]) && errors[key];
  const handleChange = (key: FieldName, value: string) => {
    setFields(previous => ({ ...previous, [key]: value }));
    setFormError("");
  };
  const input = (key: FieldName) => ({
    id: `auth-${key}`, name: key, required: true,
    "aria-invalid": !!showError(key),
    "aria-describedby": showError(key) ? `auth-${key}-error` : undefined,
    value: fields[key],
    onBlur: () => {
      if (fields[key].length) setTouched(previous => ({ ...previous, [key]: true }));
    },
  });
  const hint = (key: keyof typeof errors) => showError(key) && (
    <p className="auth-field-error" id={`auth-${key}-error`}>{errors[key]}</p>
  );
  const submit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    setFormError("");
    const submitter = event.nativeEvent.submitter;
    const source = submitter instanceof HTMLElement ? submitter : getFeedbackSource();
    const keys: (keyof typeof errors)[] = register ? Object.keys(errors) as (keyof typeof errors)[] :
      login ? ["email", "password"] : ["email"];
    const invalid = keys.find(key => errors[key]);
    if (invalid) {
      document.getElementById(`auth-${invalid}`)?.focus();
      emitFeedback("error", errors[invalid], source);
      return;
    }
    setBusy(true);
    emitFeedback("progress", "Procesando solicitud.", source);
    try {
      if (view === "recover") {
        await authService.recover(fields.email.trim());
        setSent(true);
        emitFeedback("success", "Solicitud de recuperación procesada.", source);
        return;
      }
      const email = fields.email.trim();
      const result = register ? await authService.register({
        ...fields, email, firstName: normalizedName(fields.firstName),
        lastName: normalizedName(fields.lastName), phone: normalizedPhone, accepted,
      }) : await authService.login({ email, password: fields.password, remember });
      if ("pending" in result) {
        setChallenge(result);
        emitFeedback(result.delivered ? "success" : "error",
          result.delivered ? "El código está listo para verificar tu correo." : "El envío del código no está confirmado.", source);
      } else {
        enter(result.role);
        emitFeedback("success", "Inicio de sesión correcto.", source);
      }
    } catch (error) {
      const message = (error as Error).message;
      setFormError(message);
      emitFeedback("error", message, source);
    } finally {
      setBusy(false);
    }
  };

  if (challenge) return (
    <AuthFrame go={go} register={register} title="Confirma tu acceso a Aluna">
      <Suspense fallback={null}><VerificationFlow initial={challenge} done={() => {
        setChallenge(null);
        setFields({ firstName: "", lastName: "", email: "", phone: "", password: "", confirmPassword: "" });
        setTouched({});
        setAttempted(false);
        go("login");
      }} /></Suspense>
    </AuthFrame>
  );

  if (view === "recover" && sent) return (
    <div className="auth-page auth-public auth-completion">
      <Card className="soft-card auth-card text-center">
        <div className="success-ring mx-auto"><Mail size={30} /></div>
        <Title>Revisa tu correo</Title>
        <p className="text-sm leading-6 text-muted">
          Si existe una cuenta activa asociada, recibirás instrucciones para restablecer tu contraseña.
        </p>
        <Button className="btn-primary" onClick={() => go("login")}>Volver al inicio de sesión</Button>
      </Card>
    </div>
  );

  const strength = fields.password.length < 8 ? 0 :
    fields.password.length >= 14 ? 3 : /\d/.test(fields.password) && /[^\p{L}\d]/u.test(fields.password) ? 2 : 1;
  return (
    <AuthFrame go={go} register={register}
      text={register ? "Regístrate y confirma tu correo para acceder a tu espacio de bienestar."
        : login ? "Orientación, sesiones con profesionales y recursos para cuidar tu salud emocional en el día a día." : undefined}
      title={register
      ? "Crea tu cuenta y comienza tu camino de bienestar"
      : login ? "Bienvenido/a de nuevo" : "Recupera tu acceso"}>
      <h2 className="font-title text-xl font-bold text-ink">
        {register ? "Crear mi cuenta" : login ? "Iniciar sesión" : "Recuperar contraseña"}
      </h2>
      <form className="space-y-4" aria-busy={busy} noValidate onSubmit={event => void submit(event)}>
        {register && <div className="auth-field-grid">
          {([["firstName", "Nombres", "given-name"], ["lastName", "Apellidos", "family-name"]] as const).map(([key, label, complete]) =>
            <div key={key}>
              <Field label={label} htmlFor={`auth-${key}`}><TextInput {...input(key)} icon={UserRound} autoComplete={complete}
                onChange={event => handleChange(key, event.target.value)} /></Field>
              {hint(key)}
            </div>
          )}
        </div>}
        <div>
          <Field label="Correo electrónico" htmlFor="auth-email"><TextInput {...input("email")} icon={Mail} type="email" autoComplete="email"
            placeholder="tu@correo.com" onChange={event => handleChange("email", event.target.value)} /></Field>
          {hint("email")}
        </div>
        {register && <div>
          <Field label="Celular de Perú" htmlFor="auth-phone">
            <TextInput {...input("phone")} type="tel" inputMode="tel" autoComplete="tel-national"
              addon="+51" placeholder="987 654 321" onChange={event => handleChange("phone", event.target.value)} />
          </Field>
          {hint("phone")}
        </div>}
        {view !== "recover" && <div>
          <Field label="Contraseña" htmlFor="auth-password">
            <PasswordInput {...input("password")} onChange={value => handleChange("password", value)}
              register={register} placeholder={register ? "Mínimo 8 caracteres" : "Ingresa tu contraseña"} />
          </Field>
          {hint("password")}
          {register && fields.password && <div className="auth-strength">
            <meter min={0} max={3} value={strength} aria-label="Fortaleza de la contraseña" />
            <span>{["Muy corta", "Básica", "Media", "Alta"][strength]}</span>
          </div>}
        </div>}
        {register && <div>
          <Field label="Confirmar contraseña" htmlFor="auth-confirmPassword">
            <PasswordInput {...input("confirmPassword")} register placeholder="Repite tu contraseña"
              onChange={value => handleChange("confirmPassword", value)} />
          </Field>
          {hint("confirmPassword")}
        </div>}
        {login && <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <label className="flex items-center gap-2"><Checkbox checked={remember}
            onChange={event => setRemember(event.target.checked)} /> Recordarme</label>
          <Button type="button" color="light" size="xs" className="nav-ghost" onClick={() => go("recover")}>
            ¿Olvidaste tu contraseña?
          </Button>
        </div>}
        {register && <div>
          <fieldset className="min-w-0 space-y-2 text-sm">
            <legend className="font-bold text-ink">Términos y privacidad</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-primary-deep">
              <button type="button" data-policy-dialog="terms" className="underline">Términos y condiciones</button>
              <button type="button" data-policy-dialog="privacy" className="underline">Política de privacidad</button>
            </div>
            <label className="flex items-center gap-2">
              <Checkbox id="auth-accepted" checked={accepted} required aria-invalid={!!showError("accepted")}
                aria-describedby={showError("accepted") ? "auth-accepted-error" : undefined}
                onChange={event => {
                  setAccepted(event.target.checked);
                  setTouched(previous => ({ ...previous, accepted: true }));
                }} />
              Acepto los términos y la política de privacidad.
            </label>
          </fieldset>
          {hint("accepted")}
        </div>}
        {formError && <Alert color="failure" role="alert">{formError}</Alert>}
        <Feedback state={{ busy }} />
        <Button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Procesando…" : login ? "Iniciar sesión" : register ? "Crear cuenta" : "Enviar instrucciones"}
        </Button>
        <div className="auth-switch text-center text-sm text-muted">
          {login ? "¿Aún no tienes cuenta?" : "¿Ya tienes una cuenta?"}
          <Button type="button" color="light" size="xs" className="ml-1 inline-flex nav-ghost"
            onClick={() => go(login ? "register" : "login")}>
            {login ? "Regístrate" : "Inicia sesión"}
          </Button>
        </div>
      </form>
    </AuthFrame>
  );
}

export function PasswordInput({
  value,
  onChange,
  placeholder,
  register,
  ...inputProps
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  register: boolean;
} & Pick<React.InputHTMLAttributes<HTMLInputElement>, "id" | "name" | "required" | "onBlur" | "aria-invalid" | "aria-describedby">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <TextInput
        {...inputProps}
        icon={LockKeyhole}
        type={visible ? "text" : "password"}
        required
        minLength={register ? 8 : undefined}
        maxLength={128}
        autoComplete={register ? "new-password" : "current-password"}
        placeholder={placeholder}
        sizing="lg"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <Button
        type="button"
        color="light"
        className="password-toggle nav-ghost"
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </Button>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function Workspace({
  role,
  profileVersion,
  logout,
  search,
  onVisitLanding,
  resourcesRequested,
  onResourcesOpened,
  initialQuestionnaireRequest,
}: {
  role: Role;
  profileVersion: number;
  logout: () => void;
  search: ReactNode;
  onVisitLanding: (open: boolean) => void;
  resourcesRequested: boolean;
  onResourcesOpened: () => void;
  initialQuestionnaireRequest: number;
}) {
  // Keep a stable component identity while navigating. A ready module does
  // not need another Suspense pass between the two loading states.
  const [RolePage] = useState(() => preparedPage() ?? LazyRolePage);
  const [trail] = useState(() => new Trail(role === "student" && initialQuestionnaireRequest ? "Cuestionario inicial" : restoredSection(role)));
  const entry = useSyncExternalStore(trail.subscribe, trail.current, trail.current);
  const { page, query } = entry;
  useLayoutEffect(trail.attach, [trail]);
  useLayoutEffect(() => {
    setMobileNav(false);
    setProfileMenu(false);
    onVisitLanding(entry.detail === "landing");
    const input = document.querySelector<HTMLInputElement>("#aluna-search-query");
    if (input) input.value = query;
  }, [entry.group, query]);
  const [mobileNav, setMobileNav] = useState(false);
  const [desktopNav, setDesktopNav] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches);
  const [profileMenu, setProfileMenu] = useState(false);
  const main = useRef<HTMLElement>(null);
  const leavePage = (next: () => void) => {
    setMobileNav(false);
    setProfileMenu(false);
    trail.leave(next);
  };
  useEffect(() => {
    if (!resourcesRequested) return;
    trail.go("Recursos");
    onResourcesOpened();
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [resourcesRequested, onResourcesOpened]);
  useEffect(() => {
    if (role !== "student" || !initialQuestionnaireRequest) return;
    trail.go("Cuestionario inicial");
    requestAnimationFrame(() => {
      main.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }, [role, initialQuestionnaireRequest]);
  const navigation = useRef<HTMLElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const profile = useRef<HTMLDivElement>(null);
  const profileToggle = useRef<HTMLButtonElement>(null);
  const notifications = useLoad(() => dataService.unreadNotifications(), [role, page], true);
  const unread = notifications.data?.count ?? 0;
  const nav = navByRole[role];
  const footerNav = role === "student" ? studentFooterNav : emptyNav;
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const sync = () => {
      setDesktopNav(media.matches);
      if (media.matches) setMobileNav(false);
    };
    media.addEventListener("change", sync);
    const refresh = () => void notifications.reload();
    window.addEventListener("aluna:notifications", refresh);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("aluna:notifications", refresh);
    };
  }, []);
  useEffect(() => {
    if (mobileNav) navigation.current?.querySelector("button")?.focus();
    if (!mobileNav && !profileMenu) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (mobileNav) {
        setMobileNav(false);
        requestAnimationFrame(() => menuToggle.current?.focus());
      }
      if (profileMenu) {
        setProfileMenu(false);
        profileToggle.current?.focus();
      }
    };
    const dismissProfile = (event: PointerEvent) => {
      if (event.target instanceof Node && !profile.current?.contains(event.target)) setProfileMenu(false);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", dismissProfile);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", dismissProfile);
    };
  }, [mobileNav, profileMenu]);
  useEffect(() => {
    const available: string[] = [...nav, ...footerNav].map(([label]) => label);
    const searchContent = (event: Event) => {
      const request = (event as CustomEvent<SearchRequest>).detail;
      if (!request?.query?.trim()) return;
      if (request.section && !available.includes(request.section)) return;
      leavePage(() => {
        trail.go(request.section ?? "Búsqueda", request.query);
        setMobileNav(false);
        setProfileMenu(false);
        main.current?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      });
    };
    window.addEventListener("aluna:search", searchContent);
    return () => window.removeEventListener("aluna:search", searchContent);
  }, [nav, footerNav]);
  const activePage = page === "Cuestionario inicial" || page.startsWith("Cuestionarios:") ? "Cuestionarios" : page === "Cuestionario" || page === "Actividades" ? "Bienestar" : page;
  useEffect(() => {
    // Never persist search terms, questionnaire identifiers or form content.
    if (!allowedSection(role, activePage)) return;
    try {
      sessionStorage.setItem("aluna:section", activePage);
      sessionStorage.setItem("aluna:layout", role === "admin" ? "metrics" : role === "professional" ? "agenda" : "wellbeing");
    } catch { /* Optional. */ }
  }, [role, activePage]);
  const go = (target: string) => leavePage(() => {
    trail.go(target);
    setMobileNav(false);
    setProfileMenu(false);
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
    window.scrollTo(0, 0);
  });
  const renderLink = ([label, Icon]: readonly [string, typeof Home]) => (
    <Button
      key={label}
      color="light"
      className={`side-link ${activePage === label ? "active" : ""}`}
      aria-current={activePage === label ? "page" : undefined}
      onClick={() => go(label)}
    >
      <Icon size={18} />
      <span>{label}</span>
    </Button>
  );
  return (
    <div className="app-shell">
      <aside id="aluna-sidebar" ref={navigation} className={`sidebar ${mobileNav ? "open" : ""}`} inert={!desktopNav && !mobileNav}>
        <div className="flex items-center justify-between">
          <Logo />
          <Button
            color="light"
            size="xs"
            className="lg:hidden"
            aria-label="Cerrar menú"
            onClick={() => {
              setMobileNav(false);
              requestAnimationFrame(() => menuToggle.current?.focus());
            }}
          >
            <X size={18} />
          </Button>
        </div>
        {role !== "student" && (
          <div className="role-chip">{roleLabels[role]}</div>
        )}
        <nav
          className="mt-7 flex-1 space-y-1"
          aria-label="Navegación principal"
        >
          {nav.map(renderLink)}
        </nav>
        <div className="space-y-1 border-t border-line pt-4">
          {footerNav.map(renderLink)}
          <Button color="light" className="side-link" onClick={() => leavePage(logout)}>
            <LogOut size={18} /> Cerrar sesión
          </Button>
        </div>
      </aside>
      {mobileNav && (
        <div className="nav-scrim" onClick={() => {
          setMobileNav(false);
          requestAnimationFrame(() => menuToggle.current?.focus());
        }} />
      )}

      <div className="min-w-0 flex-1" inert={mobileNav && !desktopNav}>
        <header
          className="topbar"
          data-search-sections={JSON.stringify([...nav, ...footerNav].map(([label]) => label))}
        >
          <Button
            ref={menuToggle}
            color="light"
            className="lg:hidden"
            aria-label="Abrir menú"
            aria-expanded={mobileNav}
            aria-controls="aluna-sidebar"
            onClick={() => setMobileNav(true)}
          >
            <Menu size={20} />
          </Button>
          <span className="topbar-page">{activePage}</span>
          {search}
          <div className="topbar-tools">
              <AccessibilityToggle />
            <Button
              color="light"
              className="icon-button nav-ghost relative"
              aria-label="Abrir notificaciones"
              aria-busy={notifications.loading}
              aria-describedby={unread > 0 ? "aluna-unread-count" : undefined}
              onClick={() => go(role === "professional" ? "Consultas y alertas" : "Notificaciones")}
            >
              <Bell size={19} aria-hidden="true" />
              {unread > 0 && <span className="notification-count" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}
            </Button>
            {unread > 0 && <span className="sr-only" id="aluna-unread-count">{unread} <span>Sin leer</span></span>}
            <div className="relative" ref={profile}>
              <Button
                ref={profileToggle}
                color="light"
                className="profile-pill nav-ghost"
                aria-label="Mi perfil"
                aria-controls="aluna-profile-menu"
                aria-expanded={profileMenu}
                onClick={() => setProfileMenu((current) => !current)}
              >
                <UserPortrait className="avatar" initials={(currentUser?.name || "U").charAt(0)}
                  src={currentUser?.hasPhoto ? apiAsset(`/auth/account/photo?v=${profileVersion}`) : undefined} />
                <span translate="no" className="hidden text-sm font-bold text-ink sm:block">
                  {currentUser?.name}
                </span>
                <ChevronDown size={15} className="text-muted" />
              </Button>
              {profileMenu && (
                <Card id="aluna-profile-menu" className="soft-card profile-menu">
                  {
                    <>
                      <Button
                        color="light"
                        size="sm"
                        className="side-link"
                        onClick={() => go("Configuración")}
                      >
                        <UserRound size={16} /> Mi perfil
                      </Button>
                      <Button
                        color="light"
                        size="sm"
                        className="side-link"
                        onClick={() => go("Ayuda")}
                      >
                        <CircleHelp size={16} /> Ayuda y soporte
                      </Button>
                    </>
                  }
                  <Button
                    color="light"
                    size="sm"
                    className="side-link"
                    onClick={() => leavePage(logout)}
                  >
                    <LogOut size={16} /> Cerrar sesión
                  </Button>
                </Card>
              )}
            </div>
          </div>
        </header>
        <main className="workspace" aria-label={activePage} ref={main} tabIndex={-1}>
          <Button type="button" color="light" size="sm" className="btn-secondary mb-4 w-fit" onClick={() => leavePage(() => trail.field("landing", true, true))}>
            <Home size={17} className="mr-2" aria-hidden="true" /> Página principal
          </Button>
          {notifications.error && <Feedback state={notifications} context="Notificaciones" />}
          <Navigation.Provider value={trail}>
          {!entry.detail && ["Búsqueda", "Notificaciones", "Consultas y alertas", "Configuración", "Ayuda"].includes(page) && <Back />}
          {page === "Búsqueda" ? (
            <Suspense fallback={<WorkspaceFallback page={page} role={role} />}><SearchResults key={entry.group} query={query} /></Suspense>
          ) : (
            <Suspense fallback={<WorkspaceFallback page={page} role={role} />}>
              <RolePage key={entry.group} role={role} page={page} navigate={go} />
            </Suspense>
          )}
          </Navigation.Provider>
        </main>
      </div>
    </div>
  );
}

const sessionSignal = "aluna:session-change";
let sessionChannel: BroadcastChannel | undefined;
function notifySessionChange() {
  if (sessionChannel) sessionChannel.postMessage("changed");
  else {
    try { localStorage.setItem(sessionSignal, String(Date.now())); } catch { /* Storage disabled. */ }
  }
}

export default function App({ children }: { children?: ReactNode }) {
  const [generation, restart] = useState(0);
  useEffect(() => {
    // Never trust identity information from another tab. Remount and consult /auth/me.
    const revalidate = () => {
      authService.clearSession();
      try {
        sessionStorage.removeItem("aluna:section");
        sessionStorage.removeItem("aluna:layout");
      } catch { /* Optional navigation history. */ }
      document.documentElement.setAttribute("data-aluna-restore", "");
      restart(value => value + 1);
    };
    const storage = (event: StorageEvent) => {
      if (event.key === sessionSignal) revalidate();
    };
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) revalidate();
    };
    try {
      sessionChannel = new BroadcastChannel(sessionSignal);
      sessionChannel.onmessage = revalidate;
    } catch { /* Use storage events instead. */ }
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", restored);
    return () => {
      sessionChannel?.close();
      sessionChannel = undefined;
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", restored);
    };
  }, []);
  return <SessionApp key={generation} switching={generation > 0}>{children}</SessionApp>;
}

function SessionApp({ children, switching }: { children?: ReactNode; switching: boolean }) {
  const [publicView, setPublicView] = useState<PublicView>("landing");
  const [visitor] = useState(() => new Trail("landing"));
  // undefined = checking, null = anonymous, Role = verified by the API.
  const [role, setRole] = useState<Role | null | undefined>(undefined);
  const sessionResolved = useRef(false);
  const [restoring, setRestoring] = useState(switching);
  const [resourcesRequested, requestResources] = useState(false);
  const [visitingLanding, setVisitingLanding] = useState(false);
  const [initialQuestionnaireRequest, requestInitialQuestionnaire] = useState(0);
  const [reset, setReset] = useState<string | null>(null);
  const [activation, setActivation] = useState<string | null>(null);
  const [profileVersion, refreshProfile] = useState(0);
  const [sessionError, setSessionError] = useState("");
  const [startupError, setStartupError] = useState("");
  const [startupRetryable, setStartupRetryable] = useState(false);
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const publicNavigation = !role && !reset && !activation;
  useLayoutEffect(() => {
    if (!publicNavigation) return;
    visitor.reset(publicView);
    const detach = visitor.attach();
    const unsubscribe = visitor.subscribe(() => {
      const next = visitor.current().page as PublicView;
      if (next === "landing") {
        requestInitialQuestionnaire(0);
        requestResources(false);
      }
      setPublicView(next);
    });
    return () => { unsubscribe(); detach(); };
  }, [publicNavigation, visitor]);
  useEffect(() => {
    let active = true;
    const expected = document.documentElement.hasAttribute("data-aluna-restore");
    setRestoring(expected);
    setStartupError("");
    setStartupRetryable(false);
    const url = new URL(window.location.href);
    setReset(url.searchParams.get("reset"));
    const fragment = new URLSearchParams(url.hash.slice(1));
    const invitation = fragment.get("activate");
    if (invitation) {
      setActivation(invitation);
      fragment.delete("activate");
      url.hash = fragment.toString();
      window.history.replaceState({}, "", url);
    }
    checkSession()
      .then((u) => {
        if (!active || sessionResolved.current) return;
        sessionResolved.current = true;
        markWorkspace(true);
        setRole(u.role);
      })
      .catch((error: unknown) => {
        if (!active || sessionResolved.current) return;
        if (error instanceof HttpError && error.status === 401) {
          sessionResolved.current = true;
          markWorkspace(false);
          setRole(null);
          if (expected) visitor.go("login");
          return;
        }
        setStartupError((error as Error).message);
        setStartupRetryable(error instanceof HttpError ? error.retryable : true);
      });
    const expired = () => {
      sessionResolved.current = true;
      if (currentUser) notifySessionChange();
      authService.clearSession();
      markWorkspace(false);
      setRole(null);
      setVisitingLanding(false);
      requestInitialQuestionnaire(0);
      setPublicView("login");
    };
    const updated = () => refreshProfile((n) => n + 1);
    window.addEventListener("aluna:unauthorized", expired);
    window.addEventListener("aluna:profile", updated);
    return () => {
      active = false;
      window.removeEventListener("aluna:unauthorized", expired);
      window.removeEventListener("aluna:profile", updated);
    };
  }, [sessionAttempt]);
  useEffect(() => {
    if (role !== undefined) document.documentElement.removeAttribute("data-aluna-restore");
  }, [role]);
  useEffect(() => {
    if (!role || !currentUser) return;
    return watchIdleSession(
      currentUser.sessionId ?? currentUser.id,
      currentUser.idleSeconds ?? 1200,
      authService.activity,
      () => window.dispatchEvent(new Event("aluna:unauthorized")),
    );
  }, [role]);
  const retrySession = () => {
    setSessionAttempt((attempt) => attempt + 1);
  };
  const screen = useMemo(() => {
    if (role)
      return (
        <div hidden={visitingLanding}>
        <Workspace
          role={role}
          profileVersion={profileVersion}
          search={children}
          initialQuestionnaireRequest={initialQuestionnaireRequest}
          resourcesRequested={resourcesRequested}
          onResourcesOpened={() => requestResources(false)}
          onVisitLanding={setVisitingLanding}
          logout={() => {
            void authService
              .logout()
              .then(() => {
                notifySessionChange();
                markWorkspace(false);
                setRole(null);
                setVisitingLanding(false);
                requestInitialQuestionnaire(0);
                setPublicView("landing");
              })
              .catch((e) => setSessionError(e.message));
          }}
        />
        </div>
      );
    if (publicView === "landing") return <Landing
      go={visitor.go}
      onResources={() => {
        requestInitialQuestionnaire(0);
        requestResources(true);
        visitor.go("login");
        window.scrollTo(0, 0);
      }}
      startupNotice={startupError
        ? <Feedback state={{ error: startupError, retryable: startupRetryable, reload: retrySession }} />
        : undefined}
      onSpecialistTest={() => {
        requestInitialQuestionnaire((request) => request + 1);
        visitor.go("login");
        window.scrollTo(0, 0);
      }}
    />;
    return <Navigation.Provider value={visitor}><Auth key={publicView} view={publicView} go={(view) => visitor.leave(() => visitor.go(view))} enter={(authenticatedRole) => {
      sessionResolved.current = true;
      markWorkspace(true);
      setStartupError("");
      setRole(authenticatedRole);
      notifySessionChange();
    }} /></Navigation.Provider>;
  }, [publicView, role, profileVersion, children, visitingLanding, initialQuestionnaireRequest, resourcesRequested, startupError, startupRetryable, retrySession]);

  if (reset)
    return (
      <InteractionShell>
        {startupError && <Feedback state={{ error: startupError, retryable: startupRetryable, reload: retrySession }} />}
        <Suspense fallback={null}><ResetPassword
          token={reset}
          done={() => {
            window.history.replaceState({}, "", window.location.pathname);
            setReset(null);
            setPublicView("login");
          }}
        /></Suspense>
      </InteractionShell>
    );
  if (activation) return (
    <InteractionShell>
      {startupError && <Feedback state={{ error: startupError, retryable: startupRetryable, reload: retrySession }} />}
      <AuthFrame go={() => { setActivation(null); setPublicView("login"); }}
        register title="Activa tu cuenta">
        <Suspense fallback={null}><VerificationFlow invitation={activation} done={() => {
          setActivation(null);
          setPublicView("login");
        }} /></Suspense>
      </AuthFrame>
    </InteractionShell>
  );
  if (role)
    return (
      <InteractionShell>
        {startupError && <Feedback state={{ error: startupError, retryable: startupRetryable, reload: retrySession }} />}
        {sessionError && <p role="alert">{sessionError}</p>}
        {screen}
        {visitingLanding && <Landing onResources={() => {
          requestInitialQuestionnaire(0);
          requestResources(true);
          setVisitingLanding(false);
        }} onSpecialistTest={role === "student" ? () => {
          requestInitialQuestionnaire((request) => request + 1);
          setVisitingLanding(false);
        } : undefined} onReturn={() => history.back()} />}
      </InteractionShell>
    );

  return (
    <InteractionShell>
      {role === undefined && publicView === "landing" && (
        <div className="session-preview">
          {switching && !startupError && <SessionShell><WorkspaceFallback page="Inicio" role="student" /></SessionShell>}
          {startupError && <main className="mx-auto max-w-6xl p-6">
            <Feedback state={{ error: startupError, reload: retrySession }} />
          </main>}
        </div>
      )}
      {!(role === undefined && restoring && publicView === "landing") && <div className="session-public">
        {startupError && publicView !== "landing" && <Feedback state={{ error: startupError, retryable: startupRetryable, reload: retrySession }} />}
        {screen}
      </div>}
    </InteractionShell>
  );
}
