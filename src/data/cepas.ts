/** Las flores de los frascos: lo que dice la ficha y los colores con que se dibujan. */
export interface Cepa { nombre: string; tipo: string; nota: string; calices: string[]; hojita: string; pistilo: string; gordo: number; papel: string; tinta: string; tapa: "metal" | "corcho" }
export const CEPAS: Record<string, Cepa> = {
  limon: { nombre: "Lemon Haze", tipo: "sativa", nota: "Cáscara de limón y pasto recién cortado. Para tocar hasta tarde.", calices: ["#86ab38", "#9cc04a", "#719a32", "#b4cc5e"], hojita: "#56802c", pistilo: "#e0812a", gordo: 1, papel: "#ecdcae", tinta: "#2f3a0c", tapa: "metal" },
  violeta: { nombre: "Purple Kush", tipo: "índica", nota: "Uva, tierra mojada y sillón. Sobre todo, sillón.", calices: ["#7048c4", "#8560dc", "#5c3ba6", "#7f9450", "#9a78ea"], hojita: "#4c5a34", pistilo: "#f0a24a", gordo: 1.15, papel: "#e2cfa6", tinta: "#36134a", tapa: "corcho" },
};
