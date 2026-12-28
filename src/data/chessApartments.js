import { featuredApartment } from './apartments';
import { assetUrl } from '../utils/assets';

export const AR_APARTMENT_COUNTS = Object.freeze({ 1: 27, 2: 32, 3: 27, 4: 35 });
export const BR_VISUAL_SAMPLE_COUNTS = Object.freeze({ 5: 30, 6: 35 });
export const COMMERCIAL_UNIT_COUNT = 13;
export const CHESS_FLOORS = Object.freeze([5, 4, 3, 2, 1]);
export const CHESS_SECTIONS = Object.freeze(['A1', 'A2', 'A3', 'A4']);

export const CHESS_BLOCKS = Object.freeze(Array.from({ length: 6 }, (_, index) => {
  const id = String(index + 1);
  const isAr = index < 4;
  return Object.freeze({
    id,
    label: `${id}-blok`,
    source: isAr ? 'AR' : 'BR',
    apartmentCount: isAr ? AR_APARTMENT_COUNTS[id] : BR_VISUAL_SAMPLE_COUNTS[id],
    isVisualSample: !isAr,
  });
}));

const units = (status, ...numbers) => numbers.map((number) => ({ number, status }));

const REFERENCE_LAYOUT = {
  A1: {
    5: units('sold', 22, 23, 24, 25, 26, 27),
    4: [...units('available', 16), ...units('sold', 17, 18), ...units('available', 19, 20, 21)],
    3: [...units('available', 10, 11, 12, 13), ...units('sold', 14), ...units('available', 15)],
    2: [...units('available', 4), ...units('sold', 5, 6), ...units('available', 7), ...units('sold', 8), ...units('available', 9)],
    1: [...units('available', 1, 2, 'd1', 'd2'), ...units('sold', 'd3'), ...units('available', 'd4'), ...units('sold', 3)],
  },
  A2: {
    5: [...units('sold', 53, 54), ...units('available', 55), ...units('sold', 56, 57), ...units('available', 58, 59)],
    4: [...units('sold', 46, 47, 48, 49, 50), ...units('available', 51, 52)],
    3: [...units('sold', 39), ...units('available', 40, 41), ...units('sold', 42, 43, 44), ...units('available', 45)],
    2: [...units('available', 32), ...units('sold', 33), ...units('available', 34, 35), ...units('sold', 36), ...units('available', 37, 38)],
    1: units('available', 28, 29, 'd5', 'd6', 'd7', 'd8', 'd9', 30, 31),
  },
  A3: {
    5: [...units('available', 81, 82), ...units('sold', 83, 84), ...units('available', 85, 86)],
    4: [...units('available', 75, 76), ...units('sold', 77, 78), ...units('available', 79, 80)],
    3: [...units('available', 69, 70, 71), ...units('reserved', 72), ...units('sold', 73), ...units('available', 74)],
    2: [...units('available', 63, 64, 65), ...units('sold', 66), ...units('available', 67, 68)],
    1: units('available', 60, 'd10', 'd11', 'd12', 'd13', 61, 62),
  },
  A4: {
    5: units('available', 115, 116, 117, 118, 119, 120, 121),
    4: [...units('available', 108, 109, 110, 111, 112), ...units('sold', 113), ...units('available', 114)],
    3: units('available', 101, 102, 103, 104, 105, 106, 107),
    2: units('available', 94, 95, 96, 97, 98, 99, 100),
    1: units('available', 87, 88, 89, 90, 91, 92, 93),
  },
};

export const CHESS_ENTRANCES = Object.freeze(CHESS_SECTIONS.map((section, index) => Object.freeze({
  id: section,
  blockId: String(index + 1),
  label: `podyezd 1 (${section})`,
  slotCount: Math.max(...CHESS_FLOORS.map((floor) => REFERENCE_LAYOUT[section][floor].length)),
})));

const AREA_BY_ROOMS = Object.freeze({ 1: 41.8, 2: 60.6, 3: 82.4 });
const PRICE_PER_SQUARE_METER = 7300000;

function createApartment(blockId, section, floor, number, status) {
  const isCommercial = typeof number === 'string';
  const idSection = section.replace(/\d/g, '');
  const id = `TS-${blockId}${idSection}${floor}-${String(number).toUpperCase()}`;
  const plan = id === featuredApartment.id
    ? featuredApartment.plan
    : assetUrl(`/drawings/block-${blockId}-typical.png`);

  if (id === featuredApartment.id) {
    return Object.freeze({
      ...featuredApartment,
      section,
      floor,
      number,
      status,
      source: 'AR',
      isVisualSample: false,
      kind: 'residential',
    });
  }

  if (isCommercial) {
    return Object.freeze({
      id,
      building: Number(blockId),
      blockId,
      section,
      floor,
      number,
      rooms: null,
      area: null,
      price: null,
      status,
      plan,
      isSample: true,
      source: 'AR',
      isVisualSample: false,
      kind: 'commercial',
    });
  }

  const rooms = ((Number(blockId) + floor + number) % 3) + 1;
  const areaStep = (Number(blockId) * 2 + floor * 3 + number) % 6;
  const area = Number((AREA_BY_ROOMS[rooms] + areaStep * 1.3).toFixed(1));
  const price = Math.round(area * PRICE_PER_SQUARE_METER / 100000) * 100000;

  return Object.freeze({
    id,
    building: Number(blockId),
    blockId,
    section,
    floor,
    number,
    rooms,
    area,
    price,
    status,
    plan,
    isSample: true,
    source: 'AR',
    isVisualSample: false,
    kind: 'residential',
  });
}

const generatedApartments = CHESS_ENTRANCES.flatMap((entrance) => (
  CHESS_FLOORS.flatMap((floor) => (
    REFERENCE_LAYOUT[entrance.id][floor].map(({ number, status }) => (
      createApartment(entrance.blockId, entrance.id, floor, number, status)
    ))
  ))
));

export const chessApartments = Object.freeze(generatedApartments);

export default chessApartments;
