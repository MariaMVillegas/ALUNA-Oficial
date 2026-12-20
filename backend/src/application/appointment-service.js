import { hasSchedules, reconcile } from "./schedule-service.js";
import { scheduleRepo } from "../infrastructure/schedule-repository.js";
import { absent, limaDay } from "../domain/schedule.js";
import { repo } from "../infrastructure/repository.js";
import { transaction } from "../infrastructure/database.js";
import { sqlDate } from "../infrastructure/security.js";
import { ensure } from "../domain/errors.js";
import * as s from "../domain/schemas.js";
import { z } from "zod";
import { demoProfessionalsEnabled } from "../domain/onboarding.js";
const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(120).default(""),
  status: z.enum(["", "confirmed", "cancelled", "completed"]).default(""),
});
const patientQuery = listQuery.omit({ status: true });
const searchPattern = (q) => q ? `%${q.replace(/[!%_]/g, "!$&")}%` : "";
const pageResult = (items, page, pageSize, total) => ({
  items, page, pageSize, total, pages: Math.max(1, Math.ceil(total / pageSize)),
});
export const appointments = {
  professionals: () => repo.execute("appointment_1", [demoProfessionalsEnabled()]),
  async professionalPhoto(id) {
    const [profile] = await repo.execute("appointment_professional_photo", [id, demoProfessionalsEnabled()]);
    return profile?.photo;
  },
  slots(user, professionalId) {
    const selected = professionalId === undefined ? null : s.uuid.parse(professionalId);
    const professional = user.role === "professional" ? user.id : selected;
    return repo.execute(hasSchedules() ? "schedule_slots" : "appointment_2", [
      demoProfessionalsEnabled(), professional, professional, user.role === "student" ? user.id : null,
    ]);
  },
  async addSlot(u, input) {
    const d = s.slot.parse(input);
    return transaction(async (db) => {
      await repo.execute("appointment_3", [u.id], db);
      const overlaps = await repo.execute(
        hasSchedules() ? "schedule_manual" : "appointment_4",
        [u.id, sqlDate(d.ends_at), sqlDate(d.starts_at)],
        db,
      );
      ensure(!overlaps.length, 409, "El horario se superpone con otro.");
      if (hasSchedules()) {
        const saved = await scheduleRepo.read(u.id, db);
        if (saved) ensure(!absent(saved.settings, limaDay(Date.parse(d.starts_at))), 409, "La fecha coincide con una ausencia.");
      }
      return repo.create(
        "slots",
        {
          ...d,
          professional_id: u.id,
          starts_at: sqlDate(d.starts_at),
          ends_at: sqlDate(d.ends_at),
        },
        db,
      );
    });
  },
  async list(u, input = {}) {
    const { page: requestedPage, pageSize, q, status } = listQuery.parse(input);
    const pattern = searchPattern(q);
    const params = [u.id, u.id, status, status, pattern, pattern, pattern, pattern];
    const [count] = await repo.execute("appointment_5_count", params);
    const total = Number(count.total);
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedPage, pages);
    const items = await repo.execute("appointment_5_page", [
      ...params, pageSize, (page - 1) * pageSize,
    ]);
    return pageResult(items, page, pageSize, total);
  },
  async patients(u, input = {}) {
    const { page: requestedPage, pageSize, q } = patientQuery.parse(input);
    const pattern = searchPattern(q);
    const params = [u.id, pattern, pattern, pattern];
    const [count] = await repo.execute("appointment_patients_count", params);
    const total = Number(count.total);
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedPage, pages);
    const items = await repo.execute("appointment_patients_page", [
      ...params, pageSize, (page - 1) * pageSize,
    ]);
    return pageResult(items, page, pageSize, total);
  },
  async book(u, input) {
    const d = z
      .object({ slot_id: s.uuid, motive: z.string().trim().min(1).max(500) })
      .parse(input);
    // Lookup outside the transaction so that the first snapshot follows both locks.
    const [owner] = await repo.execute("slot_owner", [d.slot_id]);
    ensure(owner, 404, "Horario no disponible.");
    return transaction(async (db) => {
      await repo.execute("appointment_6", [u.id], db);
      await repo.execute("appointment_3", [owner.professional_id], db);
      const [slot] = await repo.execute(hasSchedules() ? "schedule_book" : "appointment_7", [d.slot_id, demoProfessionalsEnabled()], db);
      ensure(slot && slot.professional_id === owner.professional_id, 404, "Horario no disponible.");
      const occupied = await repo.execute("appointment_8", [slot.professional_id, slot.ends_at, slot.starts_at], db);
      ensure(!occupied.length, 409, "Este horario ya fue reservado.");
      const overlap = await repo.execute(
        "appointment_9",
        [u.id, slot.ends_at, slot.starts_at],
        db,
      );
      ensure(!overlap.length, 409, "Ya tienes una cita en ese horario.");
      const a = await repo.create(
        "appointments",
        { ...d, student_id: u.id },
        db,
      );
      await repo.notify(u.id, "Tu cita fue confirmada.", db);
      await repo.notify(
        slot.professional_id,
        "Tienes una nueva cita reservada.",
        db,
      );
      await repo.audit(u.id, "appointment.book", a.id, db);
      return a;
    });
  },
  async change(u, id, input) {
    s.uuid.parse(id);
    const status = z.enum(["cancelled", "completed"]).parse(input.status);
    const [owner] = await repo.execute("booking_owner", [id]);
    ensure(owner, 404, "Cita no encontrada.");
    return transaction(async (db) => {
      await repo.execute("appointment_3", [owner.professional_id], db);
      const [a] = await repo.execute("appointment_10", [id], db);
      ensure(
        a && (a.student_id === u.id || a.professional_id === u.id),
        404,
        "Cita no encontrada.",
      );
      ensure(a.status === "confirmed", 409, "La cita ya está cerrada.");
      if (status === "completed") {
        ensure(
          a.professional_id === u.id,
          403,
          "Solo el profesional puede completar la cita.",
        );
        ensure(
          new Date(a.starts_at + "Z") <= new Date(),
          409,
          "La cita todavía no ha comenzado.",
        );
      }
      await repo.update("appointments", id, { status }, db);
      if (status === "cancelled" && hasSchedules()) await reconcile(a.professional_id, db);
      await repo.notify(
        a.student_id,
        status === "cancelled"
          ? "Tu cita fue cancelada."
          : "Tu cita fue completada.",
        db,
      );
      await repo.notify(
        a.professional_id,
        "Se actualizó el estado de una cita.",
        db,
      );
      await repo.audit(u.id, "appointment." + status, id, db);
    });
  },
  async notes(u, id, input) {
    s.uuid.parse(id);
    const [a] = await repo.execute("appointment_12", [id, u.id]);
    ensure(a, 404, "Cita no encontrada.");
    if (input) {
      ensure(
        a.status !== "cancelled",
        409,
        "No se puede editar una cita cancelada.",
      );
      const d = z
        .object({
          notes: z.string().max(20000),
          next_steps: z.string().max(10000),
        })
        .parse(input);
      await repo.execute("appointment_13", [id, d.notes, d.next_steps]);
      await repo.audit(u.id, "notes.save", id);
    }
    return (
      (await repo.execute("appointment_14", [id]))[0] || {
        notes: "",
        next_steps: "",
      }
    );
  },
};
