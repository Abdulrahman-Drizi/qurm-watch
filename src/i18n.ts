import { Language, NavTab, Role } from './types';

export const TRANSLATIONS: Record<
  Language,
  {
    brand: string;
    tagline: string;
    hackathonBadge: string;
    nav: Record<NavTab, string>;
    roles: Record<Role, string>;
    trySampleCase: string;
    demoMode: string;
    liveMode: string;
    reportCta: string;
    alMirfa: string;
    more: string;
    less: string;
  }
> = {
  en: {
    brand: 'Qurm Watch',
    tagline: 'Detect. Protect. Verify.',
    hackathonBadge: 'Al Mirfa Lagoon · Al Dhafra',
    nav: {
      overview: 'Live cases',
      map: 'Map',
      report: 'Report',
      operations: 'Cleanups',
      simulation: 'Simulation', evidence: 'Evidence',
      insights: 'Insights',
    },
    roles: {
      visitor: 'Visitor',
      caretaker: 'Caretaker',
      crew: 'Cleanup Crew',
      authority: 'Authority',
    },
    trySampleCase: 'Try a Sample Case',
    demoMode: 'Manual review',
    liveMode: 'Live Vision AI',
    reportCta: 'Report Debris',
    alMirfa: 'Al Mirfa Mangrove Reserve, Al Dhafra',
    more: 'More',
    less: 'Less',
  },
  ar: {
    brand: 'مراقب القرم',
    tagline: 'رصد. حماية. تحقق.',
    hackathonBadge: 'بحيرة المرفأ · الظفرة',
    nav: {
      overview: 'نظرة عامة',
      map: 'الخريطة الحية',
      report: 'الإبلاغ عن تلوث',
      operations: 'عمليات التنظيف',
      simulation: 'Simulation', evidence: 'Evidence',
      insights: 'المؤشرات البيئية',
    },
    roles: {
      visitor: 'زائر',
      caretaker: 'مشرف بيئي',
      crew: 'فريق التنظيف',
      authority: 'جهة بيئية',
    },
    trySampleCase: 'تجربة حالة نموذجية',
    demoMode: 'وضع الذكاء التجريبي',
    liveMode: 'ذكاء اصطناعي مباشر',
    reportCta: 'إبلاغ عن مخلفات',
    alMirfa: 'محمية قرم المرفأ، الظفرة',
    more: 'المزيد',
    less: 'أقل',
  },
};
