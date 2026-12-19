import { getUserLoyalty } from "@/entities/loyalty";
import { requireUser } from "@/shared/lib/auth/session.service";
import { getMasterRatings } from "@/entities/review";
import { listMastersWithServices, listServices } from "@/entities/service";
import { BookingForm } from "@/features/book-appointment";

// interface
type BookPageProps = { serviceId?: string; date?: string };

// page
export async function BookPage({ serviceId, date }: BookPageProps = {}) {
  const user = await requireUser();
  const [services, links, ratings, loyalty] = await Promise.all([
    listServices(),
    listMastersWithServices(),
    getMasterRatings(),
    getUserLoyalty(user.id),
  ]);
  const masters: Record<string, { id: string; name: string; specialty: string; rating?: string }[]> = {};
  for (const { serviceId, master } of links) {
    const rating = ratings.get(master.id);
    if (master.active) {
      (masters[serviceId] ??= []).push({ ...master, rating: rating?.average.toFixed(1) });
    }
  }
  const initialService = services.some((s) => s.id === serviceId) ? serviceId : undefined;
  const today = new Date().toISOString().slice(0, 10);
  const initialDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today ? date : undefined;
  // return
  return (
    <div className="space-y-6">
      <h1 className="page-title">Запис на масаж</h1>
      <BookingForm
        services={services}
        masters={masters}
        discountPercent={loyalty.discountPercent}
        initialServiceId={initialService}
        initialDate={initialDate}
      />
    </div>
  );
}
