import type { Role } from "../domain/models";
import { Dashboard } from "./Dashboard";
import { InitialQuestionnaire, StudentQuestionnaires } from "./Questionnaires";
import { AdminEvaluations, ProfessionalEvaluations } from "./EvaluationManagement";
import { ProfessionalForms } from "./ProfessionalForms";
import { Accounts } from "./Accounts";
import { Wellbeing } from "./Wellbeing";
import { Appointments, Patients } from "./Appointments";
import { Wall, Content, Moderation } from "./Community";
import { Profile, Notifications, Audit } from "./Profile";
import { Panel } from "./ui";
export function RolePage({
  role,
  page,
  navigate,
}: {
  role: Role;
  page: string;
  navigate: (p: string) => void;
}) {
  if (page === "Inicio") return <Dashboard role={role} navigate={navigate} />;
  if (page === "Configuración" || page === "Mi perfil")
    return (
      <>
        <Profile />
        {role === "admin" && <Audit />}
      </>
    );
  if (page === "Muro") return <Wall />;
  if (page === "Recursos" || page === "Cuentos")
    return (
      <Content
        role={role}
        kind={page === "Cuentos" ? "story" : "resource"}
        key={page}
      />
    );
  if (page === "Notificaciones" || page === "Consultas y alertas")
    return <Notifications />;
  if (role === "student") {
    if (page === "Cuestionario inicial") return <InitialQuestionnaire navigate={navigate} />;
    if (page === "Cuestionarios" || page.startsWith("Cuestionarios:")) {
      return <StudentQuestionnaires key={page} initialId={page.split(":")[1]} navigate={navigate} />;
    }
    if (page === "Bienestar" || page === "Cuestionario" || page === "Actividades") {
      return <Wellbeing key={page} initialTab={page === "Bienestar" ? "Ánimo" : page} navigate={navigate} />;
    }
    if (page === "Mis citas") return <Appointments role={role} />;
    if (page === "Muro") return <Wall />;
  }
  if (role === "professional") {
    if (page === "Cuestionarios") return <ProfessionalForms />;
    if (page === "Evaluaciones y seguimiento") return <ProfessionalEvaluations />;
    if (page === "Agenda" || page === "Atención")
      return <Appointments role={role} care={page === "Atención"} key={page} />;
    if (page === "Pacientes") return <Patients />;
  }
  if (role === "admin") {
    if (page === "Gestión de cuestionarios") return <AdminEvaluations />;
    if (page === "Moderación") return <Moderation />;
    const map: Record<string, Role> = {
      Usuarios: "student",
      Profesionales: "professional",
      Administradores: "admin",
    };
    if (map[page]) return <Accounts role={map[page]} key={page} />;
  }
  return (
    <Panel title="Ayuda" heading="h1">
      <h2 className="font-title font-bold">¿Por dónde empezar?</h2>
      {role === "student" ? <>
        <p>Registra cómo te sientes en Bienestar. En Mis citas puedes consultar horarios y reservar una cita.</p>
        <div className="live-actions">
          <button onClick={() => navigate("Bienestar")}>Bienestar</button>
          <button onClick={() => navigate("Mis citas")}>Mis citas</button>
        </div>
      </> : role === "professional" ? <>
        <p>Consulta tus citas en Agenda. En Evaluaciones y seguimiento puedes revisar los envíos autorizados.</p>
        <div className="live-actions">
          <button onClick={() => navigate("Agenda")}>Agenda</button>
          <button onClick={() => navigate("Evaluaciones y seguimiento")}>Evaluaciones y seguimiento</button>
        </div>
      </> : <>
        <p>Revisa el estado de las cuentas en Usuarios y Profesionales. En Moderación puedes revisar publicaciones y reportes.</p>
        <div className="live-actions">
          <button onClick={() => navigate("Usuarios")}>Usuarios</button>
          <button onClick={() => navigate("Profesionales")}>Profesionales</button>
          <button onClick={() => navigate("Moderación")}>Moderación</button>
        </div>
      </>}
      <h2 className="font-title font-bold">Mi cuenta</h2>
      <p>Abre Mi perfil desde el menú de tu cuenta para revisar tus datos y preferencias.</p>
      <p>
        ALUNA no sustituye la atención profesional ni ofrece monitoreo de
        emergencias. Si necesitas ayuda inmediata, acude a un servicio de
        emergencia de tu localidad o a una persona de confianza.
      </p>
    </Panel>
  );
}
