import { prisma } from "../config/db";
import { Request, Response } from "express";

export const getStats = async (_req: Request, res: Response) => {
    try {
        const now = new Date();

        // Calculate the start date of the previous quarter
        const currentMonth = now.getMonth(); // 0-based
        const quarterStartMonth = currentMonth - (currentMonth % 3);
        const quarterStart = new Date(now.getFullYear(), quarterStartMonth, 1);

        // Las fechas de los turnos se guardan como texto "YYYY-MM-DD": se
        // comparan contra el mismo formato. Antes se comparaban contra un ISO
        // con hora, y los turnos de hoy no contaban como futuros.
        const ymd = (d: Date) =>
            `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const today = ymd(now);
        const quarterStartYmd = ymd(quarterStart);

        const [
            totalPatients,
            totalProviders,
            totalAppointments,
            completedAppointments,
            pendingAppointments,
            upcomingAppointments,
            newPatientsLastQuarter,
            completedAppointmentsLastQuarter
        ] = await Promise.all([
            prisma.patient.count(),
            prisma.provider.count(),
            prisma.appointment.count(),
            prisma.appointment.count({ where: { status: 'terminado' } }),
            prisma.appointment.count({ where: { status: 'espera' } }),
            prisma.appointment.count({
                where: { date: { gte: today }, status: { in: ['espera', 'en_progreso'] } }
            }),
            prisma.patient.count({
                where: {
                    created_at: { gte: quarterStart }
                }
            }),
            prisma.appointment.count({
                where: {
                    status: 'terminado',
                    date: { gte: quarterStartYmd }
                }
            })
        ]);
        res.json({
            msg: "Estadisticas obtenidas exitosamente", data: {
                totalPatients,
                totalProviders,
                totalAppointments,
                completedAppointments,
                pendingAppointments,
                upcomingAppointments,
                newPatientsLastQuarter,
                completedAppointmentsLastQuarter,
            }
        })
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: "Error al obtener STATS" });
    }
};
