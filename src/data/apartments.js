import { assetUrl } from '../utils/assets.js';

export const APARTMENT_STATUSES = Object.freeze({
  available: { label: 'Bo‘sh', order: 0 },
  reserved: { label: 'Bron', order: 1 },
  sold: { label: 'Sotilgan', order: 2 },
  unavailable: { label: 'Sotuvda emas', order: 3 },
});

export const SALES_MANAGER = Object.freeze({
  name: 'Firuza Risqoliyeva',
  phone: '+998 78 555 50 20',
  phoneHref: '+998785555020',
});

export const featuredApartment = Object.freeze({
  id: 'TS-1A4-16',
  building: 1,
  section: 'A',
  floor: 4,
  number: 16,
  rooms: 1,
  area: 46.6,
  price: 340180000,
  initialPayment: 102070000,
  termMonths: 30,
  monthlyPayment: 7937000,
  status: 'sold',
  plan: assetUrl('/images/apartment-plan.png'),
  isSample: false,
});

const sections = ['A', 'B', 'C'];
const floors = Array.from({ length: 9 }, (_, index) => index + 1);
const statusSequence = ['available', 'available', 'reserved', 'available', 'sold', 'available', 'unavailable', 'available'];
const areaByRooms = { 1: 41.8, 2: 60.6, 3: 82.4 };
const pricePerSquareMeter = 7300000;
const operationsSampleOverrides = {
  'TS-1B3-9': { rooms: 2, area: 64.2, price: 449400000, initialPayment: 134820000, termMonths: 30, monthlyPayment: 10486000, status: 'reserved' },
  'TS-1C8-31': { rooms: 1, area: 43.8, price: 306600000, initialPayment: 91980000, termMonths: 30, monthlyPayment: 7154000, status: 'sold' },
  'TS-1C3-12': { rooms: 3, area: 89.5, price: 715200000, initialPayment: 214560000, termMonths: 30, monthlyPayment: 16688000, status: 'reserved' },
  'TS-1B7-27': { rooms: 2, area: 61.4, price: 417600000, initialPayment: 125280000, termMonths: 24, monthlyPayment: 12180000, status: 'sold' },
  'TS-1A9-33': { rooms: 1, area: 48.2, price: 340200000, initialPayment: 102060000, termMonths: 30, monthlyPayment: 7938000, status: 'available' },
  'TS-1B4-16': { rooms: 4, area: 118.6, price: 948000000, initialPayment: 284400000, termMonths: 24, monthlyPayment: 27650000, status: 'sold' },
};

function createSampleApartment(building, section, sectionIndex, floor, slot) {
  const rooms = ((floor + sectionIndex + slot) % 3) + 1;
  const areaStep = (floor * 3 + sectionIndex * 2 + slot) % 6;
  const area = Number((areaByRooms[rooms] + areaStep * 1.3).toFixed(1));
  const price = Math.round(area * pricePerSquareMeter);
  const initialPayment = Math.round((price * 0.3) / 10000) * 10000;

  return {
    id: `TS-${building}${section}${floor}-${(floor - 1) * 4 + slot + 1}`,
    building,
    section,
    floor,
    number: (floor - 1) * 4 + slot + 1,
    rooms,
    area,
    price,
    initialPayment,
    termMonths: 30,
    monthlyPayment: Math.round((price - initialPayment) / 30 / 1000) * 1000,
    status: statusSequence[(floor * 5 + sectionIndex * 3 + slot * 7) % statusSequence.length],
    plan: assetUrl('/images/apartment-plan.png'),
    isSample: true,
  };
}

const generatedApartments = floors.flatMap((floor) =>
  sections.flatMap((section, sectionIndex) =>
    Array.from({ length: 4 }, (_, slot) => {
      const apartment = createSampleApartment(1, section, sectionIndex, floor, slot);
      if (apartment.id === featuredApartment.id) return featuredApartment;
      const overrides = operationsSampleOverrides[apartment.id];
      return overrides ? { ...apartment, ...overrides } : apartment;
    }),
  ),
);

export const apartments = Object.freeze(generatedApartments);

export default apartments;
