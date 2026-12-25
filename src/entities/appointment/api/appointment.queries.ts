import { and, desc, eq, gte, lt, ne } from "drizzle-orm";
import { appointments, db, masters, services, type DbExecutor } from "@/shared/models";
import type { IAppointmentView } from "@/entities/appointment/model/appointment.types";

const SELECTION = {
  id: appointments.id,
  clientId: appointments.userId,
  serviceId: appointments.serviceId,
  masterId: appointments.masterId,
  clientName: appointments.clientName,
  clientEmail: appointments.clientEmail,
  serviceName: services.name,
  masterName: masters.name,
  startsAt: appointments.startsAt,
  endsAt: appointments.endsAt,
  status: appointments.status,
  price: appointments.price,
  paymentStatus: appointments.paymentStatus,
  paymentMethod: appointments.paymentMethod,
  arrivedLate: appointments.arrivedLate,
  lateCancel: appointments.lateCancel,
};

// interface
export interface IAppointmentFilter { userId?: string; masterId?: string }

export async function listAppointments(filter: IAppointmentFilter = {}, executor: DbExecutor = db): Promise<IAppointmentView[]> {
  return executor
    .select(SELECTION)
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .innerJoin(masters, eq(appointments.masterId, masters.id))
    .where(
      and(
        filter.userId ? eq(appointments.userId, filter.userId) : undefined,
        filter.masterId ? eq(appointments.masterId, filter.masterId) : undefined,
      ),
    )
    .orderBy(desc(appointments.startsAt));
}

export async function getAppointmentView(id: string): Promise<IAppointmentView | null> {
  const [row] = await db
    .select(SELECTION)
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .innerJoin(masters, eq(appointments.masterId, masters.id))
    .where(eq(appointments.id, id));

  return row ?? null;
}

export async function listBusyIntervals(
  masterId: string,
  dayStart: Date,
  dayEnd: Date,
  excludeId?: string,
  executor: DbExecutor = db,
) {
  const rows = await executor
    .select({ start: appointments.startsAt, end: appointments.endsAt })
    .from(appointments)
    .where(
      and(
        eq(appointments.masterId, masterId),
        ne(appointments.status, "cancelled"),
        gte(appointments.startsAt, dayStart),
        lt(appointments.startsAt, dayEnd),
        excludeId ? ne(appointments.id, excludeId) : undefined,
      ),
    );

  return rows;
}

export async function getAppointmentWithAccess(id: string) {
  const [row] = await db
    .select({ ...SELECTION, ownerId: appointments.userId, masterUserId: masters.userId })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .innerJoin(masters, eq(appointments.masterId, masters.id))
    .where(eq(appointments.id, id));

  return row ?? null;
}
