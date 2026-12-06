import Image from "next/image";
import brand from "@/config/brand.json";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpLeft,
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  CheckCheck,
  Handshake,
  Images,
  MapPin,
  MessagesSquare,
  NotebookPen,
  Search,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import { WorkshopHero } from "@/components/workshop-hero";
import { CraftCatalogue } from "@/components/craft-catalogue";
import { CraftsmanCard } from "@/components/craftsman-card";
import { cachedLocations, cachedTopRated } from "@/lib/cache";
import { CITIES } from "@/lib/design";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";
export default async function HomePage() {
  await ensureSeeded();
  const [locations, top] = await Promise.all([
    cachedLocations(true),
    cachedTopRated(4),
  ]);
  return (
    <div className="home-canvas">
      <div className="editorial-shell">
        <WorkshopHero
          cities={
            locations.length ? locations.map((l) => l.governorate) : [...CITIES]
          }
        />
        <div className="value-strip" aria-label="مميزات حِرفتي">
          <div>
            <span className="value-icon">
              <BadgeCheck />
            </span>
            <span>
              <strong>حسابات مُراجَعة</strong>
              <small>كل حرفي بيبدأ بمراجعة من فريقنا</small>
            </span>
          </div>
          <div>
            <span className="value-icon">
              <Images />
            </span>
            <span>
              <strong>شوف الشغل بنفسك</strong>
              <small>معرض أعمال وتقييمات من العملاء</small>
            </span>
          </div>
          <div>
            <span className="value-icon">
              <Handshake />
            </span>
            <span>
              <strong>تواصل مباشر</strong>
              <small>اتفق مع الحرفي من غير وسيط</small>
            </span>
          </div>
        </div>
        <CraftCatalogue />
        <section className="request-banner">
          <div className="banner-art" aria-hidden="true">
            <NotebookPen size={35} strokeWidth={1.4} />
          </div>
          <div className="banner-copy">
            <h2>عندك شغلانة ومش عارف تبدأ؟</h2>
            <p>اوصف اللي محتاجه وسيب أصحاب الصنعة يقدّموا لك عروضهم.</p>
          </div>
          <Link className="banner-cta" href="/requests">
            انشر طلب خدمة <ArrowLeft size={16} />
          </Link>
        </section>
        {top.length > 0 && (
          <section className="craft-section">
            <div className="section-top">
              <div>
                <div className="section-kicker">
                  <i />
                  من مجتمعنا
                </div>
                <h2>أصحاب الصنعة</h2>
              </div>
              <Link className="all-crafts" href="/craftsmen">
                الدليل الكامل <ArrowLeft size={16} />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {top.map((c) => (
                <CraftsmanCard key={c.id} craftsman={c} />
              ))}
            </div>
          </section>
        )}
        <section id="how-it-works" className="how-section">
          <div className="section-kicker">
            <i />
            خطوة بخطوة
          </div>
          <h2>من البحث لحد الاتفاق.</h2>
          <div className="how-grid">
            {[
              {
                icon: Search,
                title: "اختار تخصصك",
                text: "حدّد الحرفة والمحافظة عشان تلاقي المناسب لشغلك.",
                href: "/craftsmen",
              },
              {
                icon: SlidersHorizontal,
                title: "قارن براحتك",
                text: "شوف صور الشغل والخدمات والتقييمات قبل ما تقرّر.",
                href: "/compare",
              },
              {
                icon: MessagesSquare,
                title: "تواصل واتفق",
                text: "كلّم الحرفي مباشرة، أو انشر طلب واستقبل عروض أسعار.",
                href: "/requests",
              },
            ].map((s, i) => (
              <Link href={s.href} key={s.title} className="how-step">
                <span className="step-counter">0{i + 1}</span>
                <s.icon size={24} strokeWidth={1.6} />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <ArrowUpLeft size={18} className="step-arrow" />
              </Link>
            ))}
          </div>
        </section>
        <section className="community-band">
          <Image unoptimized
            src={brand.emblem}
            alt="حرفيون موثوقون"
            width="106"
            height="100"
            loading="lazy"
          />
          <div>
            <div className="section-kicker">
              <i />
              اكتشف الحرفيين
            </div>
            <h2>اختار الحرفي الأنسب لشغلك.</h2>
            <p>تصفح ملفات الحرفيين، شوف أعمالهم وتقييماتهم، وتواصل بثقة مع الأقرب إليك.</p>
          </div>
          <Link className="join-button" href="/craftsmen">
            <Search size={17} /> تصفح الحرفيين <ArrowLeft size={16} />
          </Link>
        </section>
        <nav aria-label="أدوات مفيدة" className="tool-links">
          {[
            { href: "/nearby", title: "بالقرب منك", icon: MapPin },
            {
              href: "/estimate",
              title: "حاسبة التكلفة",
              icon: ChartNoAxesCombined,
            },
            { href: "/track", title: "تتبّع طلبك", icon: CheckCheck },
            { href: "/help", title: "مركز المساعدة", icon: BookOpen },
          ].map((x) => (
            <Link href={x.href} key={x.href}>
              <x.icon size={16} />
              {x.title}
              <ArrowUpLeft size={14} />
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
