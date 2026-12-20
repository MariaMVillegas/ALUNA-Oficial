import { useViewState, Back } from "./navigation";
import { SkeletonRows, SkeletonScreen } from "./Skeletons";
import { useEffect, useState } from "react";
import { accountService } from "../application/services";
import { useAction, useLoad } from "../application/hooks";
import type { Role, User } from "../domain/models";
import { Panel, Field, Feedback, Empty, Confirm, Pagination, StatusBadge, useEditorGuard } from "./ui";
import {
  CheckCircle2,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserRound,
  UserRoundPlus,
  UsersRound,
  UserX,
  X,
} from "lucide-react";
export function Accounts({ role }: { role: Role }) {
  const professional = role === "professional";
  const guard = useEditorGuard();
  const cancel = () => guard.leave(() => setEditor(null));
  const [page, setPage] = useViewState("Accounts.page", 1);
  const [query, setQuery] = useViewState("Accounts.query", "");
  const [search, setSearch] = useViewState("Accounts.search", "");
  const [filter, setFilter] = useViewState("Accounts.filter", "all");
  const list = useLoad(
    () => accountService.list(role, { page, pageSize: 25, q: search, status: filter }),
    [role, page, search, filter],
  );
  const action = useAction();
  const [editor, setEditor] = useViewState<User | "new" | null>("accounts.editor", null, "inline");
  const editing = editor === "new" ? null : editor;
  const show = !!editor;
  const [confirm, setConfirm] = useState<{ user: User; remove: boolean } | null>(
      null,
    );
  useEffect(() => {
    if (query === search) return;
    const timeout = window.setTimeout(() => {
      setPage(1);
      setSearch(query);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [query]);
  useEffect(() => {
    if (list.data && page > list.data.pages) setPage(list.data.page);
  }, [list.data, page]);
  async function save(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const sendsActivation = !editing && (professional || role === "admin");
    if (
      await action.run(async () => {
        if (professional) {
          if (editing) {
            await accountService.update(editing.id, d);
          } else {
            const result = await accountService.create({ ...d, role });
            setEditor(null);
            await list.reload();
            if (!result.delivered)
              throw Error("La cuenta fue creada. El envío falló. Usa Reenviar invitación para reintentar.");
            return;
          }
          await list.reload();
          return;
        }
        if (!editing && d.password !== d.confirm)
          throw Error("Las contraseñas no coinciden.");
        if (editing)
          await accountService.update(editing.id, {
            name: d.name,
            email: d.email,
          });
        else {
          const result = await accountService.create({
            name: d.name,
            email: d.email,
            password: d.password,
            role,
          });
          setEditor(null);
          await list.reload();
          if (role === "admin" && !result.delivered)
            throw Error("La cuenta fue creada. El envío falló. Usa Reenviar activación para reintentar.");
          return;
        }
        await list.reload();
      }, sendsActivation ? "Cuenta creada. El servidor de correo aceptó el mensaje de activación." : undefined)
    ) {
      if (editing) setEditor(null);
    }
  }
  const rows = list.data?.items ?? [];
  const activeCount = rows.filter((user) => user.accessEnabled).length;
  const pendingCount = rows.filter((user) =>
    user.invitationPending || (!user.emailVerified && !user.demo),
  ).length;
  const copy = professional
    ? {
        title: "Gestión de profesionales",
        description: "Administra el equipo de atención, sus credenciales y permisos de acceso.",
        create: "Invitar profesional",
        Icon: UserCheck,
      }
    : role === "admin"
      ? {
          title: "Gestión de administradores",
          description: "Controla las cuentas con acceso a la administración de Aluna.",
          create: "Crear administrador",
          Icon: ShieldCheck,
        }
      : {
          title: "Gestión de usuarios",
          description: "Consulta y administra las cuentas de usuarios de la plataforma.",
          create: "Crear usuario",
          Icon: UsersRound,
        };
  return (
    <Panel title={copy.title} heading="h1" className={`account-manager account-manager-${role}`}>
      <div className="account-manager-intro">
        <span className="account-manager-heading-icon" aria-hidden="true"><copy.Icon size={24} /></span>
        <p>{copy.description}</p>
      </div>
      <Feedback state={action} />
      {list.loading && !list.data && <SkeletonScreen variant="accountStats" />}
      {list.data && <div className="account-stats" role="group" aria-label="Resumen de cuentas">
        <div className="account-stat account-stat-total">
          <span aria-hidden="true"><UsersRound size={20} /></span>
          <div><strong>{list.data?.total ?? 0}</strong><small>Total</small></div>
        </div>
        <div className="account-stat account-stat-active">
          <span aria-hidden="true"><CheckCircle2 size={20} /></span>
          <div><strong>{activeCount}</strong><small>Activas visibles</small></div>
        </div>
        <div className="account-stat account-stat-inactive">
          <span aria-hidden="true"><UserX size={20} /></span>
          <div><strong>{Math.max(0, rows.length - activeCount)}</strong><small>Inactivas visibles</small></div>
        </div>
        <div className="account-stat account-stat-pending">
          <span aria-hidden="true"><Mail size={20} /></span>
          <div><strong>{pendingCount}</strong><small>Pendientes visibles</small></div>
        </div>
      </div>}
      <div className="account-toolbar">
        <button className="aluna-button-primary"
          onClick={() => {
            if (show) return cancel();
            setEditor("new");
          }}
          aria-expanded={show && !editing}
        >
          {professional ? <UserRoundPlus size={19} aria-hidden="true" /> : <Plus size={19} aria-hidden="true" />}
          {copy.create}
        </button>
        <div className="account-search">
          <Search size={18} aria-hidden="true" />
          <input
            className="live-input"
            placeholder={professional ? "Nombre, correo o credencial" : "Nombre o correo"}
            aria-label={professional ? "Buscar por nombre, correo o credencial" : "Buscar por nombre o correo"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <label className="account-filter">
          <span className="sr-only">Filtrar por estado</span>
          <select
            aria-label="Filtrar estado"
            value={filter}
            onChange={(e) => {
              setPage(1);
              setFilter(e.target.value);
            }}
          >
            <option value="all">Todos los estados</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
            <option value="emailPending">Correo pendiente</option>
          </select>
        </label>
      </div>
      {show && (
        <form ref={guard.ref} className="account-form scroll-mt-24" key={editing?.id || "new"} onSubmit={save}>
          <Back label="Volver al listado" onClick={cancel} disabled={action.busy} />
          <div className="account-form-heading">
            <span aria-hidden="true">{editing ? <Pencil size={20} /> : <UserRoundPlus size={20} />}</span>
            <div>
              <h3>{editing ? `Editar a ${editing.name}` : copy.create}</h3>
              <p>{editing ? "Actualiza la información básica de esta cuenta." : "Completa los datos para registrar la nueva cuenta."}</p>
            </div>
          </div>
          {professional ? <div className="auth-field-grid">
            <Field label="Nombres">
              <input name="firstName" autoComplete="given-name" maxLength={60} required defaultValue={editing?.firstName} />
            </Field>
            <Field label="Apellidos">
              <input name="lastName" autoComplete="family-name" maxLength={59} required defaultValue={editing?.lastName} />
            </Field>
            <Field label="Celular de Perú (+51)">
              <input name="phone" type="tel" autoComplete="tel" required defaultValue={editing?.phone} />
            </Field>
            <Field label="Especialidad">
              <input name="specialty" minLength={2} maxLength={120} required defaultValue={editing?.specialty} />
            </Field>
            <Field label="Colegiatura">
              <input name="license" minLength={2} maxLength={60} required defaultValue={editing?.license} />
            </Field>
          </div> : <Field label="Nombre completo">
            <input name="name" required defaultValue={editing?.name} />
          </Field>}
          <Field label="Correo">
            <input
              name="email"
              type="email"
              required
              defaultValue={editing?.email}
            />
          </Field>
          {!editing && !professional && (
            <>
              <Field label="Contraseña permanente">
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                />
              </Field>
              <Field label="Confirmar contraseña">
                <input
                  name="confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                />
              </Field>
            </>
          )}
          <div className="live-actions">
            <button className="aluna-button-primary" disabled={action.busy}><CheckCircle2 size={18} aria-hidden="true" />{action.busy ? "Procesando…" : professional && !editing ? "Crear y enviar invitación" : "Guardar cambios"}</button>
            <button type="button" className="account-button-neutral" onClick={cancel}>
              <X size={18} aria-hidden="true" />
              Cancelar
            </button>
          </div>
        </form>
      )}
      <Feedback state={list} embedded context={copy.title} />
      <div className="live-scroll" role="region" aria-label={copy.title} tabIndex={0}>
        <table aria-label={copy.title}>
          <thead>
            <tr>
              <th scope="col">Nombre</th>
              <th scope="col">Correo</th>
              {professional && <th scope="col">Credenciales</th>}
              <th scope="col">Estado</th>
              <th scope="col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {list.loading && !list.data && <SkeletonRows columns={professional ? 5 : 4} />}
            {rows.map((u) => (
              <tr key={u.id}>
                <td><div className="account-person"><span className="account-avatar" aria-hidden="true">{u.name.trim().charAt(0).toUpperCase() || <UserRound size={18} />}</span><strong>{u.name}</strong></div></td>
                <td><a className="account-email" href={`mailto:${u.email}`}><Mail size={16} aria-hidden="true" />{u.email}</a></td>
                {professional && <td>{[u.specialty, u.license].filter(Boolean).join(" · ") || "Pendientes"}</td>}
                <td>
                  <StatusBadge status={u.accessEnabled ? "active" : "inactive"} label={
                    u.demo ? (u.active ? "Demo local activo" : "Demo local inactivo") :
                    !u.emailVerified ? "Correo pendiente" :
                      professional && !u.approved ? "Pendiente de aprobación" :
                        u.accessEnabled ? "Activo" : "Inactivo"} />
                </td>
                <td>
                  <div className="live-actions">
                    {(!professional || u.accessEnabled || u.emailVerified || u.demo) &&
                      <button className={u.accessEnabled ? "account-button-warning" : "account-button-success"} onClick={() => setConfirm({ user: u, remove: false })}>
                        {u.accessEnabled ? <UserX size={17} aria-hidden="true" /> : <UserCheck size={17} aria-hidden="true" />}
                        {u.accessEnabled ? "Desactivar" : professional && !u.approved && !u.demo ? "Aprobar y activar" : u.active && !professional ? "Desactivar" : "Activar"}
                      </button>}
                    {((professional && u.invitationPending) ||
                      (role === "admin" && u.active && !u.emailVerified && !u.demo)) &&
                      <button className="account-button-invite" disabled={action.busy} onClick={() => void action.run(async () => {
                        const result = await accountService.resendInvite(u.id);
                        if (!result.delivered) throw Error("No pudimos enviar el correo de activación. Inténtalo más tarde.");
                      }, "Correo de activación aceptado por el servidor de correo.")}>
                        <Mail size={17} aria-hidden="true" />
                        {professional ? "Reenviar invitación" : "Reenviar activación"}
                      </button>}
                    <button
                      className="account-button-edit"
                      onClick={() => {
                        if (show && editing?.id === u.id) return guard.focus();
                        guard.leave(() => { setEditor(u); });
                      }}
                    >
                      <Pencil size={17} aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      className="account-button-delete"
                      onClick={() => setConfirm({ user: u, remove: true })}
                    >
                      <Trash2 size={17} aria-hidden="true" />
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Empty items={list.data ? rows : null} message={professional ? "Todavía no hay profesionales registrados." : role === "admin" ? "Todavía no hay administradores registrados." : "Todavía no hay usuarios registrados."}
        filteredMessage="No hay cuentas que coincidan con esta búsqueda y filtro."
        reset={search || filter !== "all" ? () => { setQuery(""); setSearch(""); setFilter("all"); setPage(1); } : undefined} />
      {list.data && <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
      <button className="account-refresh" onClick={() => list.reload({ feedback: true })}><RefreshCw size={17} aria-hidden="true" />Actualizar lista</button>
      {guard.dialog}
      {confirm && (
        <Confirm
          busy={action.busy}
          error={action.error}
          message={confirm.remove
            ? `¿Eliminar definitivamente la cuenta de ${confirm.user.name}? Esta acción es irreversible. Si hay registros que deban conservarse, la eliminación se bloqueará.`
            : professional && !confirm.user.approved && !confirm.user.demo
              ? `Confirma que comprobaste la especialidad y colegiatura de ${confirm.user.name} antes de habilitar el acceso clínico.`
              : `¿Deseas ${(professional ? confirm.user.accessEnabled : confirm.user.active) ? "desactivar" : "activar"} la cuenta de ${confirm.user.name}?`}
          onCancel={() => setConfirm(null)}
          onConfirm={() =>
            void action.run(async () => {
              if (confirm.remove) await accountService.remove(confirm.user.id);
              else
                await accountService.update(confirm.user.id, {
                  active: professional ? !confirm.user.accessEnabled : !confirm.user.active,
                  ...(professional && !confirm.user.accessEnabled ? { approveProfessional: true } : {}),
                });
              setConfirm(null);
              await list.reload();
            })
          }
        />
      )}
    </Panel>
  );
}
