import type { Locale } from '@werunners/core';

/** Share-card copy (spec fase 2 §3). Numbers come from `cardNumbers()`; this file only holds words. */
const DICT = {
  es: {
    titleBefore: 'Mis estadísticas del ',
    titleAfter: ' corriendo',
    heroLabel: 'RUNNING · 2026',
    activities: (one: boolean) => (one ? 'actividad' : 'actividades'),
    bibUnit: { km: 'KILÓMETROS', mi: 'MILLAS' },
    monthsLabel: { km: 'KILÓMETROS POR MES', mi: 'MILLAS POR MES' },
    bestMonth: (month: string) => `${month}, tu mejor mes`,
    longestLabel: 'CARRERA MÁS LARGA',
    longestTitle: 'Carrera más larga',
    daysLabel: 'DÍAS EN MOVIMIENTO',
    daysTitle: 'Días en movimiento',
    daysSub: (n: number) => `de ${n} días del año`,
    daysSubShort: (n: number) => `de ${n}`,
    activitiesLabel: 'ACTIVIDADES',
    activitiesSub: 'todas de running',
    hoursLabel: 'HORAS',
    hoursSub: 'corriendo en el año',
    hoursWord: (one: boolean) => (one ? 'hora' : 'horas'),
    footer1: 'Todas tus estadísticas de running en',
    months: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
    monthsLong: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  },
  en: {
    titleBefore: 'My ',
    titleAfter: ' running stats',
    heroLabel: 'RUNNING · 2026',
    activities: (one: boolean) => (one ? 'activity' : 'activities'),
    bibUnit: { km: 'KILOMETERS', mi: 'MILES' },
    monthsLabel: { km: 'KILOMETERS PER MONTH', mi: 'MILES PER MONTH' },
    bestMonth: (month: string) => `${month}, your best month`,
    longestLabel: 'LONGEST RUN',
    longestTitle: 'Longest run',
    daysLabel: 'DAYS ON THE MOVE',
    daysTitle: 'Days on the move',
    daysSub: (n: number) => `of ${n} days this year`,
    daysSubShort: (n: number) => `of ${n}`,
    activitiesLabel: 'ACTIVITIES',
    activitiesSub: 'all running',
    hoursLabel: 'HOURS',
    hoursSub: 'running this year',
    hoursWord: (one: boolean) => (one ? 'hour' : 'hours'),
    footer1: 'All your running stats at',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    monthsLong: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  },
} as const;

export type CardText = (typeof DICT)[Locale];
export const cardText = (locale: Locale): CardText => DICT[locale];
