/**
 * Utilitaire de Deep Linking et Partage WhatsApp (Canal n°1 en RDC & Afrique)
 * Conçu pour un partage bienveillant sans données sensibles, avec ouverture directe de l'applet.
 */

export function getAppBaseUrl(): string {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.trim().replace(/\/+$/, '')
      : undefined;
  if (configured) {
    return configured;
  }
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return 'https://aehs-edtech.ai.studio';
}

export function shareCourseProgressOnWhatsApp(params: {
  learnerName: string;
  courseName: string;
  stageTitle: string;
  stageOrder: number;
}) {
  const url = getAppBaseUrl();
  const text = `🎓 *Académie d’Excellence & Hautes Sciences (AEHS)*\n\nJe progresse actuellement sur le cours : *${params.courseName}* (${params.stageTitle}, Palier ${params.stageOrder}/16).\n\nRejoins-moi pour t'entraîner sur des cas pratiques SYSCOHADA, sciences et entrepreneuriat :\n👉 ${url}`;
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
}

export function shareStreakOnWhatsApp(params: {
  learnerName: string;
  streakDays: number;
  stageTitle: string;
}) {
  const url = getAppBaseUrl();
  const text = `🔥 *Série d'Étude AEHS*\n\nJe maintiens une série d'apprentissage de *${params.streakDays} jours consécutifs* sur l'Académie d’Excellence & Hautes Sciences (AEHS) (${params.stageTitle}) !\n\nPrêt à relever le défi quotidien avec moi ?\n👉 ${url}`;
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
}

export function shareDiplomaOnWhatsApp(params: {
  learnerName: string;
  diplomaTitle: string;
  verifyCode?: string;
}) {
  const url = getAppBaseUrl();
  const verifyText = params.verifyCode ? `\nIdentifiant de vérification : ${params.verifyCode}` : '';
  const text = `🏆 *Certification Dirigeant AEHS*\n\nFier d'avoir validé : *${params.diplomaTitle}* sur l'Académie d’Excellence & Hautes Sciences (AEHS) !${verifyText}\n\nDécouvrez le passeport de compétences :\n👉 ${url}`;
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
}

export function shareReferralOnWhatsApp(params: {
  referralCode: string;
  learnerName?: string;
}) {
  const url = `${getAppBaseUrl()}/?ref=${encodeURIComponent(params.referralCode)}`;
  const text = `🎓 *Invitation Académie d’Excellence & Hautes Sciences (AEHS)*\n\nRejoins-moi pour progresser sur les 16 paliers (de la Maternelle à la Maîtrise SYSCOHADA & Sciences) !\n\nCode de parrainage : *${params.referralCode}*\n👉 ${url}\n\n_(Récompenses en AEHS Coins gelées à 0 AC jusqu'au lancement officiel.)_`;
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
}

