import type { Food, MacroGoal, MealCategory } from '../../types';
import type { T } from '../../i18n/I18nContext';

export interface BaseRecipeSpec {
  id: string;
  name: string;
  ingredients: { foodId: string; qty: number }[]; // referencia directa por ID
}

// ─── Base de datos de alimentos ───────────────────────────────────────────────
// IDs estables (no generados) para que las recetas los referencien directamente.
// unit: 'mililitros' → 'ml' para que displayQty lo muestre bien.

export const SEED_FOODS: Food[] = [
  // ── Proteínas ─────────────────────────────────────────────────────────────
  { id: 'huevo_entero_m',      name: 'Huevo entero',                          unit: 'unidad',  gramsPerUnit: 55,  kcalPer100g: 140, proteinPer100g: 11.8, carbsPer100g: 1.1, fatPer100g: 9.6  },
  { id: 'clara_huevo',         name: 'Clara de huevo',                        unit: 'unidad',  gramsPerUnit: 33,  kcalPer100g: 52,  proteinPer100g: 10.9, carbsPer100g: 0.7, fatPer100g: 0.2  },
  { id: 'huevo_frito',         name: 'Huevo frito',                           unit: 'unidad',  gramsPerUnit: 55,  kcalPer100g: 196, proteinPer100g: 13.6, carbsPer100g: 0.4, fatPer100g: 15.4 },
  { id: 'huevo_revuelto',      name: 'Huevo revuelto',                        unit: 'unidad',  gramsPerUnit: 55,  kcalPer100g: 170, proteinPer100g: 11.8, carbsPer100g: 1.5, fatPer100g: 12.5 },
  { id: 'pechuga_pollo_cocida',name: 'Pechuga de pollo cocida',               unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 165, proteinPer100g: 31,   carbsPer100g: 0,   fatPer100g: 3.6  },
  { id: 'muslo_pollo_cocido',  name: 'Muslo de pollo s/piel cocido',          unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 177, proteinPer100g: 24,   carbsPer100g: 0,   fatPer100g: 8.2  },
  { id: 'pollo_brasa_pechuga', name: 'Pollo a la brasa (pechuga)',            unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 190, proteinPer100g: 28,   carbsPer100g: 2,   fatPer100g: 7    },
  { id: 'pollo_brasa_pierna',  name: 'Pollo a la brasa (pierna)',             unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 210, proteinPer100g: 23,   carbsPer100g: 2,   fatPer100g: 12   },
  { id: 'pato_cocido',         name: 'Pato cocido s/piel',                    unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 200, proteinPer100g: 27,   carbsPer100g: 0,   fatPer100g: 9.5  },
  { id: 'cabrito_cocido',      name: 'Cabrito cocido',                        unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 162, proteinPer100g: 27,   carbsPer100g: 0,   fatPer100g: 5.5  },
  { id: 'carne_res_magra',     name: 'Carne de res magra cocida',             unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 215, proteinPer100g: 30,   carbsPer100g: 0,   fatPer100g: 10   },
  { id: 'chuleta_cerdo',       name: 'Chuleta de cerdo cocida',               unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 231, proteinPer100g: 25,   carbsPer100g: 0,   fatPer100g: 14   },
  { id: 'cerdo_magro',         name: 'Cerdo magro cocido',                    unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 190, proteinPer100g: 27,   carbsPer100g: 0,   fatPer100g: 8.5  },
  { id: 'chicharron_cerdo',    name: 'Chicharrón de cerdo',                   unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 544, proteinPer100g: 31,   carbsPer100g: 0,   fatPer100g: 47   },
  { id: 'pescado_blanco',      name: 'Pescado blanco cocido',                 unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 105, proteinPer100g: 22,   carbsPer100g: 0,   fatPer100g: 1.5  },
  { id: 'pescado_frito',       name: 'Pescado frito',                         unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 200, proteinPer100g: 20,   carbsPer100g: 4,   fatPer100g: 11   },
  { id: 'atun_fresco',         name: 'Atún fresco cocido',                    unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 144, proteinPer100g: 30,   carbsPer100g: 0,   fatPer100g: 2.5  },
  { id: 'atun_lata_agua',      name: 'Atún en lata al agua',                  unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 94,  proteinPer100g: 22,   carbsPer100g: 0,   fatPer100g: 0.6  },
  { id: 'atun_lata_aceite',    name: 'Atún en lata al aceite',                unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 198, proteinPer100g: 25,   carbsPer100g: 0,   fatPer100g: 11   },

  // ── Carbohidratos ─────────────────────────────────────────────────────────
  { id: 'arroz_blanco_cocido', name: 'Arroz blanco cocido',                   unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 130, proteinPer100g: 2.7,  carbsPer100g: 28,  fatPer100g: 0.3  },
  { id: 'arroz_integral_cocido',name:'Arroz integral cocido',                 unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 123, proteinPer100g: 2.6,  carbsPer100g: 26,  fatPer100g: 0.9  },
  { id: 'fideos_cocidos',      name: 'Fideos / spaghetti cocidos',            unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 158, proteinPer100g: 5.8,  carbsPer100g: 31,  fatPer100g: 0.9  },
  { id: 'avena_cruda',         name: 'Avena cruda',                           unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 389, proteinPer100g: 17,   carbsPer100g: 66,  fatPer100g: 7    },
  { id: 'quinoa_cocida',       name: 'Quinoa cocida',                         unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 120, proteinPer100g: 4.4,  carbsPer100g: 21,  fatPer100g: 1.9  },
  { id: 'papa_cocida',         name: 'Papa blanca cocida',                    unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 86,  proteinPer100g: 1.9,  carbsPer100g: 20,  fatPer100g: 0.1  },
  { id: 'camote_cocido',       name: 'Camote / batata cocido',                unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 90,  proteinPer100g: 2,    carbsPer100g: 21,  fatPer100g: 0.1  },
  { id: 'choclo_cocido',       name: 'Choclo desgranado cocido',              unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 108, proteinPer100g: 3.4,  carbsPer100g: 24,  fatPer100g: 1.4  },
  { id: 'olluco_cocido',       name: 'Olluco cocido',                         unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 57,  proteinPer100g: 1.1,  carbsPer100g: 13,  fatPer100g: 0.1  },
  { id: 'pan_integral',        name: 'Pan integral',                          unit: 'rebanada',gramsPerUnit: 30,  kcalPer100g: 265, proteinPer100g: 11.6, carbsPer100g: 43,  fatPer100g: 3.7  },
  { id: 'pan_frances',         name: 'Pan francés',                           unit: 'unidad',  gramsPerUnit: 50,  kcalPer100g: 268, proteinPer100g: 8,    carbsPer100g: 52,  fatPer100g: 2.5  },

  // ── Verduras ──────────────────────────────────────────────────────────────
  { id: 'lechuga',             name: 'Lechuga',                               unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 15,  proteinPer100g: 1.4,  carbsPer100g: 2.2, fatPer100g: 0.2  },
  { id: 'tomate',              name: 'Tomate',                                unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 18,  proteinPer100g: 0.9,  carbsPer100g: 3.9, fatPer100g: 0.2  },
  { id: 'pepino',              name: 'Pepino',                                unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 16,  proteinPer100g: 0.7,  carbsPer100g: 3.6, fatPer100g: 0.1  },
  { id: 'zanahoria',           name: 'Zanahoria',                             unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 35,  proteinPer100g: 0.8,  carbsPer100g: 8.2, fatPer100g: 0.2  },
  { id: 'betarraga',           name: 'Betarraga / remolacha cocida',          unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 44,  proteinPer100g: 1.7,  carbsPer100g: 10,  fatPer100g: 0.2  },
  { id: 'arvejas_cocidas',     name: 'Arvejas cocidas',                       unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 84,  proteinPer100g: 5.4,  carbsPer100g: 15,  fatPer100g: 0.4  },
  { id: 'cebolla',             name: 'Cebolla',                               unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 40,  proteinPer100g: 1.1,  carbsPer100g: 9.3, fatPer100g: 0.1  },
  { id: 'ajo',                 name: 'Ajo',                                   unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 149, proteinPer100g: 6.4,  carbsPer100g: 33,  fatPer100g: 0.5  },
  { id: 'salsa_tomate_casera', name: 'Salsa de tomate casera',                unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 45,  proteinPer100g: 1.5,  carbsPer100g: 7,   fatPer100g: 1.5  },

  // ── Frutas ────────────────────────────────────────────────────────────────
  { id: 'platano',             name: 'Plátano mediano',                       unit: 'unidad',  gramsPerUnit: 120, kcalPer100g: 89,  proteinPer100g: 1.1,  carbsPer100g: 23,  fatPer100g: 0.3  },
  { id: 'mandarina',           name: 'Mandarina mediana',                     unit: 'unidad',  gramsPerUnit: 80,  kcalPer100g: 53,  proteinPer100g: 0.8,  carbsPer100g: 13,  fatPer100g: 0.3  },
  { id: 'naranja',             name: 'Naranja mediana',                       unit: 'unidad',  gramsPerUnit: 130, kcalPer100g: 47,  proteinPer100g: 0.9,  carbsPer100g: 12,  fatPer100g: 0.1  },
  { id: 'manzana',             name: 'Manzana mediana',                       unit: 'unidad',  gramsPerUnit: 180, kcalPer100g: 52,  proteinPer100g: 0.3,  carbsPer100g: 14,  fatPer100g: 0.2  },
  { id: 'pera',                name: 'Pera mediana',                          unit: 'unidad',  gramsPerUnit: 170, kcalPer100g: 57,  proteinPer100g: 0.4,  carbsPer100g: 15,  fatPer100g: 0.1  },
  { id: 'sandia',              name: 'Sandía',                                unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 30,  proteinPer100g: 0.6,  carbsPer100g: 7.6, fatPer100g: 0.2  },
  { id: 'uvas',                name: 'Uvas',                                  unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 69,  proteinPer100g: 0.7,  carbsPer100g: 18,  fatPer100g: 0.2  },
  { id: 'fresa',               name: 'Fresa',                                 unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 33,  proteinPer100g: 0.7,  carbsPer100g: 7.7, fatPer100g: 0.3  },
  { id: 'pina',                name: 'Piña',                                  unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 50,  proteinPer100g: 0.5,  carbsPer100g: 13,  fatPer100g: 0.1  },
  { id: 'papaya',              name: 'Papaya',                                unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 43,  proteinPer100g: 0.5,  carbsPer100g: 11,  fatPer100g: 0.3  },

  // ── Lácteos ───────────────────────────────────────────────────────────────
  { id: 'leche_entera',        name: 'Leche entera',                          unit: 'ml',      gramsPerUnit: 1,   kcalPer100g: 61,  proteinPer100g: 3.2,  carbsPer100g: 4.8, fatPer100g: 3.3  },
  { id: 'leche_descremada',    name: 'Leche descremada',                      unit: 'ml',      gramsPerUnit: 1,   kcalPer100g: 35,  proteinPer100g: 3.4,  carbsPer100g: 5,   fatPer100g: 0.1  },
  { id: 'yogur_griego',        name: 'Yogur griego natural',                  unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 97,  proteinPer100g: 9,    carbsPer100g: 3.6, fatPer100g: 5    },
  { id: 'queso_fresco',        name: 'Queso fresco',                          unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 98,  proteinPer100g: 11,   carbsPer100g: 2,   fatPer100g: 5.5  },
  { id: 'queso_amarillo',      name: 'Queso amarillo / andino',               unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 350, proteinPer100g: 23,   carbsPer100g: 1.7, fatPer100g: 28   },
  { id: 'cafe_negro',          name: 'Café negro sin azúcar',                 unit: 'ml',      gramsPerUnit: 1,   kcalPer100g: 2,   proteinPer100g: 0.3,  carbsPer100g: 0,   fatPer100g: 0    },

  // ── Legumbres ─────────────────────────────────────────────────────────────
  { id: 'frejoles_cocidos',    name: 'Frejoles cocidos',                      unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 127, proteinPer100g: 8.7,  carbsPer100g: 23,  fatPer100g: 0.5  },
  { id: 'lentejas_cocidas',    name: 'Lentejas cocidas',                      unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 116, proteinPer100g: 9,    carbsPer100g: 20,  fatPer100g: 0.4  },
  { id: 'menestras_cocidas',   name: 'Menestras cocidas',                     unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 120, proteinPer100g: 8,    carbsPer100g: 22,  fatPer100g: 0.5  },

  // ── Grasas ────────────────────────────────────────────────────────────────
  { id: 'aceite_vegetal',      name: 'Aceite vegetal',                        unit: 'ml',      gramsPerUnit: 1,   kcalPer100g: 884, proteinPer100g: 0,    carbsPer100g: 0,   fatPer100g: 100  },
  { id: 'almendras',           name: 'Almendras',                             unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 579, proteinPer100g: 21,   carbsPer100g: 22,  fatPer100g: 50   },

  // ── Suplementos / semillas ────────────────────────────────────────────────
  { id: 'maca_polvo',          name: 'Maca en polvo',                         unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 325, proteinPer100g: 14,   carbsPer100g: 65,  fatPer100g: 2.2  },
  { id: 'siete_semillas',      name: 'Mezcla siete semillas',                 unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 520, proteinPer100g: 18,   carbsPer100g: 25,  fatPer100g: 40   },

  // ── Platillos y preparaciones ─────────────────────────────────────────────
  { id: 'papa_huancaina',      name: 'Papa a la huancaína',                   unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 175, proteinPer100g: 4.5,  carbsPer100g: 15,  fatPer100g: 11   },
  { id: 'ceviche_pescado',     name: 'Ceviche de pescado',                    unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 80,  proteinPer100g: 11,   carbsPer100g: 5,   fatPer100g: 1.6  },
  { id: 'tortitas_choclo',     name: 'Tortita de choclo',                     unit: 'unidad',  gramsPerUnit: 60,  kcalPer100g: 217, proteinPer100g: 5,    carbsPer100g: 33,  fatPer100g: 8.3  },
  { id: 'papas_rellenas',      name: 'Papas rellenas',                        unit: 'unidad',  gramsPerUnit: 150, kcalPer100g: 187, proteinPer100g: 7.3,  carbsPer100g: 23,  fatPer100g: 7.3  },
  { id: 'espesado_chiclayano', name: 'Espesado chiclayano',                   unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 95,  proteinPer100g: 7,    carbsPer100g: 10,  fatPer100g: 3    },

  // ── Comida trampa ─────────────────────────────────────────────────────────
  { id: 'arroz_chaufa',        name: 'Arroz chaufa',                          unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 173, proteinPer100g: 6,    carbsPer100g: 22,  fatPer100g: 7.3  },
  { id: 'hamburguesa_simple',  name: 'Hamburguesa simple',                    unit: 'unidad',  gramsPerUnit: 200, kcalPer100g: 245, proteinPer100g: 12.5, carbsPer100g: 21,  fatPer100g: 11.5 },
  { id: 'pizza_margherita',    name: 'Pizza margherita (rebanada)',            unit: 'unidad',  gramsPerUnit: 100, kcalPer100g: 266, proteinPer100g: 11,   carbsPer100g: 33,  fatPer100g: 10   },
  { id: 'papas_fritas',        name: 'Papas fritas',                          unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 320, proteinPer100g: 3.7,  carbsPer100g: 40,  fatPer100g: 16.7 },
  { id: 'helado_crema',        name: 'Helado de crema',                       unit: 'gramos',  gramsPerUnit: 1,   kcalPer100g: 200, proteinPer100g: 3.3,  carbsPer100g: 24,  fatPer100g: 10   },
];

// ─── Recetas base ─────────────────────────────────────────────────────────────
export const BASE_RECIPE_SPECS: BaseRecipeSpec[] = [
  {
    id: 'desayuno_huevos_avena',
    name: 'Desayuno: Huevos + avena',
    ingredients: [
      { foodId: 'huevo_revuelto',  qty: 3   },
      { foodId: 'avena_cruda',     qty: 60  },
      { foodId: 'leche_entera',    qty: 150 },
      { foodId: 'platano',         qty: 1   },
    ],
  },
  {
    id: 'desayuno_pan_huevo',
    name: 'Desayuno: Pan integral + huevo + café',
    ingredients: [
      { foodId: 'pan_integral',    qty: 2   },
      { foodId: 'huevo_revuelto',  qty: 2   },
      { foodId: 'queso_fresco',    qty: 30  },
      { foodId: 'cafe_negro',      qty: 200 },
    ],
  },
  {
    id: 'desayuno_avena_quinoa',
    name: 'Desayuno: Avena + quinoa + leche',
    ingredients: [
      { foodId: 'avena_cruda',     qty: 50  },
      { foodId: 'quinoa_cocida',   qty: 80  },
      { foodId: 'leche_entera',    qty: 200 },
      { foodId: 'maca_polvo',      qty: 5   },
      { foodId: 'siete_semillas',  qty: 15  },
    ],
  },
  {
    id: 'desayuno_simple_cafe',
    name: 'Desayuno ligero: Pan + café',
    ingredients: [
      { foodId: 'pan_frances',     qty: 2   },
      { foodId: 'huevo_revuelto',  qty: 2   },
      { foodId: 'cafe_negro',      qty: 200 },
    ],
  },
  {
    id: 'almuerzo_estofado_pollo',
    name: 'Almuerzo: Estofado de pollo',
    ingredients: [
      { foodId: 'pechuga_pollo_cocida', qty: 150 },
      { foodId: 'arroz_blanco_cocido',  qty: 200 },
      { foodId: 'papa_cocida',          qty: 100 },
      { foodId: 'arvejas_cocidas',      qty: 60  },
      { foodId: 'zanahoria',            qty: 50  },
      { foodId: 'salsa_tomate_casera',  qty: 80  },
      { foodId: 'aceite_vegetal',       qty: 10  },
    ],
  },
  {
    id: 'almuerzo_tallarin_rojo',
    name: 'Almuerzo: Tallarines rojos con pollo',
    ingredients: [
      { foodId: 'fideos_cocidos',        qty: 200 },
      { foodId: 'pechuga_pollo_cocida',  qty: 120 },
      { foodId: 'salsa_tomate_casera',   qty: 100 },
      { foodId: 'queso_fresco',          qty: 20  },
      { foodId: 'aceite_vegetal',        qty: 10  },
    ],
  },
  {
    id: 'almuerzo_arroz_pollo',
    name: 'Almuerzo: Arroz con pollo',
    ingredients: [
      { foodId: 'arroz_blanco_cocido',  qty: 220 },
      { foodId: 'pechuga_pollo_cocida', qty: 150 },
      { foodId: 'arvejas_cocidas',      qty: 50  },
      { foodId: 'zanahoria',            qty: 40  },
      { foodId: 'aceite_vegetal',       qty: 10  },
    ],
  },
  {
    id: 'almuerzo_pollo_olla_arroz',
    name: 'Almuerzo: Pollo a la olla con arroz',
    ingredients: [
      { foodId: 'pechuga_pollo_cocida', qty: 150 },
      { foodId: 'arroz_blanco_cocido',  qty: 200 },
      { foodId: 'papa_cocida',          qty: 100 },
      { foodId: 'zanahoria',            qty: 50  },
      { foodId: 'betarraga',            qty: 80  },
    ],
  },
  {
    id: 'almuerzo_pollo_olla_lentejas',
    name: 'Almuerzo: Pollo a la olla con lentejas',
    ingredients: [
      { foodId: 'pechuga_pollo_cocida', qty: 130 },
      { foodId: 'arroz_blanco_cocido',  qty: 150 },
      { foodId: 'lentejas_cocidas',     qty: 100 },
      { foodId: 'zanahoria',            qty: 50  },
      { foodId: 'aceite_vegetal',       qty: 5   },
    ],
  },
  {
    id: 'almuerzo_olluco_chancho',
    name: 'Almuerzo: Ollucos con chancho y arroz',
    ingredients: [
      { foodId: 'olluco_cocido',        qty: 150 },
      { foodId: 'cerdo_magro',          qty: 100 },
      { foodId: 'arroz_blanco_cocido',  qty: 180 },
      { foodId: 'aceite_vegetal',       qty: 10  },
    ],
  },
  {
    id: 'almuerzo_pescado_frijoles',
    name: 'Almuerzo: Pescado frito con frijoles',
    ingredients: [
      { foodId: 'pescado_frito',        qty: 180 },
      { foodId: 'frejoles_cocidos',     qty: 150 },
      { foodId: 'arroz_blanco_cocido',  qty: 150 },
      { foodId: 'lechuga',              qty: 50  },
      { foodId: 'tomate',               qty: 60  },
    ],
  },
  {
    id: 'almuerzo_arroz_huevo',
    name: 'Almuerzo: Arroz con huevo frito',
    ingredients: [
      { foodId: 'arroz_blanco_cocido',  qty: 250 },
      { foodId: 'huevo_frito',          qty: 2   },
      { foodId: 'aceite_vegetal',       qty: 10  },
      { foodId: 'lechuga',              qty: 60  },
      { foodId: 'tomate',               qty: 80  },
    ],
  },
  {
    id: 'almuerzo_ceviche',
    name: 'Almuerzo: Ceviche de pescado',
    ingredients: [
      { foodId: 'ceviche_pescado',      qty: 250 },
      { foodId: 'choclo_cocido',        qty: 80  },
      { foodId: 'camote_cocido',        qty: 80  },
      { foodId: 'lechuga',              qty: 40  },
    ],
  },
  {
    id: 'almuerzo_papa_huancaina',
    name: 'Almuerzo: Papa a la huancaína',
    ingredients: [
      { foodId: 'papa_huancaina',       qty: 200 },
      { foodId: 'pechuga_pollo_cocida', qty: 120 },
      { foodId: 'arroz_blanco_cocido',  qty: 150 },
    ],
  },
  {
    id: 'almuerzo_espesado',
    name: 'Almuerzo: Espesado chiclayano',
    ingredients: [
      { foodId: 'espesado_chiclayano',  qty: 350 },
      { foodId: 'arroz_blanco_cocido',  qty: 150 },
    ],
  },
  {
    id: 'ensalada_simple',
    name: 'Ensalada simple (guarnición)',
    ingredients: [
      { foodId: 'lechuga',              qty: 80  },
      { foodId: 'tomate',               qty: 100 },
      { foodId: 'pepino',               qty: 80  },
      { foodId: 'aceite_vegetal',       qty: 5   },
    ],
  },
  {
    id: 'ensalada_betarraga_zanahoria',
    name: 'Ensalada: Betarraga + zanahoria',
    ingredients: [
      { foodId: 'betarraga',            qty: 100 },
      { foodId: 'zanahoria',            qty: 80  },
      { foodId: 'lechuga',              qty: 50  },
    ],
  },
  {
    id: 'cena_recalentado_pollo_arroz',
    name: 'Cena: Recalentado pollo + arroz',
    ingredients: [
      { foodId: 'pechuga_pollo_cocida', qty: 120 },
      { foodId: 'arroz_blanco_cocido',  qty: 150 },
      { foodId: 'lechuga',              qty: 60  },
      { foodId: 'tomate',               qty: 60  },
    ],
  },
  {
    id: 'cena_atun_arroz',
    name: 'Cena: Atún + arroz + ensalada',
    ingredients: [
      { foodId: 'atun_lata_agua',       qty: 140 },
      { foodId: 'arroz_blanco_cocido',  qty: 120 },
      { foodId: 'lechuga',              qty: 80  },
      { foodId: 'tomate',               qty: 80  },
      { foodId: 'aceite_vegetal',       qty: 5   },
    ],
  },
  {
    id: 'cena_huevo_pan',
    name: 'Cena ligera: Huevo + pan integral',
    ingredients: [
      { foodId: 'huevo_revuelto',       qty: 2   },
      { foodId: 'pan_integral',         qty: 2   },
      { foodId: 'queso_fresco',         qty: 30  },
      { foodId: 'lechuga',              qty: 50  },
      { foodId: 'tomate',               qty: 60  },
    ],
  },
  {
    id: 'pre_entreno_platano_cafe',
    name: 'Pre-entreno: Plátano + café',
    ingredients: [
      { foodId: 'platano',              qty: 1   },
      { foodId: 'cafe_negro',           qty: 200 },
    ],
  },
  {
    id: 'trampa_pollo_brasa',
    name: 'Trampa: Pollo a la brasa (1/4)',
    ingredients: [
      { foodId: 'pollo_brasa_pechuga',  qty: 150 },
      { foodId: 'papas_fritas',         qty: 150 },
      { foodId: 'lechuga',              qty: 40  },
      { foodId: 'tomate',               qty: 40  },
    ],
  },
  {
    id: 'trampa_chaufa',
    name: 'Trampa: Arroz chaufa',
    ingredients: [
      { foodId: 'arroz_chaufa',         qty: 300 },
    ],
  },
  {
    id: 'trampa_chicharron',
    name: 'Trampa: Chicharrón con pan',
    ingredients: [
      { foodId: 'chicharron_cerdo',     qty: 100 },
      { foodId: 'pan_frances',          qty: 1   },
      { foodId: 'camote_cocido',        qty: 80  },
    ],
  },
];

// ─── Objetivos por defecto ────────────────────────────────────────────────────
export const DEFAULT_GOALS: { trainingDay: MacroGoal; restDay: MacroGoal } = {
  trainingDay: { kcal: 2350, protein: 150, carbs: 265, fat: 65 },
  restDay:     { kcal: 2050, protein: 150, carbs: 185, fat: 65 },
};

export const MEAL_CATEGORIES: MealCategory[] = [
  'desayuno', 'almuerzo', 'merienda', 'preentreno', 'cena',
];

// MEAL_LABEL es copy de UI → se resuelve vía i18n. Los componentes construyen
// el Record con buildMealLabel(t) en vez de importar un objeto estático.
export function buildMealLabel(t: T): Record<MealCategory, string> {
  return {
    desayuno:   t('nutrition.mealLabels.desayuno'),
    almuerzo:   t('nutrition.mealLabels.almuerzo'),
    merienda:   t('nutrition.mealLabels.merienda'),
    preentreno: t('nutrition.mealLabels.preentreno'),
    cena:       t('nutrition.mealLabels.cena'),
  };
}

export const MEAL_ICON: Record<MealCategory, string> = {
  desayuno:   'Sunrise',
  almuerzo:   'UtensilsCrossed',
  merienda:   'Apple',
  preentreno: 'Zap',
  cena:       'Moon',
};

export const MACRO_COLOR = {
  kcal:    'bg-orange-500',
  protein: 'bg-blue-400',
  carbs:   'bg-yellow-400',
  fat:     'bg-pink-400',
} as const;

// UNIT_SUGGESTIONS es copy de UI → se lee directo del diccionario activo.
export function getUnitSuggestions(t: T): string[] {
  return t('nutrition.unitSuggestions') as unknown as string[];
}
