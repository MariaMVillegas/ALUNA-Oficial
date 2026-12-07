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
    <Panel title="Ayuda">
      <p>
        Registra tu estado de ánimo en Bienestar, consulta los horarios en Mis
        citas y encuentra material en Recursos. Para problemas con tu cuenta,
        contacta al administrador de tu institución.
      </p>
      <p>
        ALUNA no sustituye la atención profesional ni ofrece monitoreo de
        emergencias. Si necesitas ayuda inmediata, acude a un servicio de
        emergencia de tu localidad o a una persona de confianza.
      </p>
    </Panel>
  );
}
