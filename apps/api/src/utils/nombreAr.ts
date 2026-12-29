/** Nombre + nom en arabe : « حكم واحد », « حكمان », « 3 أحكام », « 11 حكماً ». */
export const nbAr = (n: number, un: string, deux: string, pl: string, acc: string) => (n === 0 ? `لا ${un}` : n === 1 ? `${un} واحد` : n === 2 ? deux : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? pl : acc}`)
