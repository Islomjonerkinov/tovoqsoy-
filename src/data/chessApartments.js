import { featuredApartment } from './apartments';
import { assetUrl } from '../utils/assets';

export const AR_APARTMENT_COUNTS = Object.freeze({ 1: 27, 2: 32, 3: 27, 4: 35 });
export const BR_VISUAL_SAMPLE_COUNTS = Object.freeze({ 5: 30, 6: 35 });
export const CHESS_FLOORS = Object.freeze([5, 4, 3, 2, 1]);
export const CHESS_SECTIONS = Object.freeze(['A', 'B', 'C']);
export const CHESS_GROUPS = Object.freeze([
  Object.freeze({
    id: '1-3',
    label: '1-guruh',
    range: '1–3',
    layout: 'parallel qator',
    blockIds: Object.freeze(['1', '2', '3']),
    oppositeGroupId: '4-6',
  }),
  Object.freeze({
    id: '4-6',
    label: '2-guruh',
    range: '4–6',
    layout: 'qarshi parallel qator',
    blockIds: Object.freeze(['4', '5', '6']),
    oppositeGroupId: '1-3',
  }),
]);

const FLOOR_COUNTS = Object.freeze({
  1: Object.freeze([3, 6, 6, 6, 6]),
  2: Object.freeze([4, 7, 7, 7, 7]),
  3: Object.freeze([3, 6, 6, 6, 6]),
  4: Object.freeze([7, 7, 7, 7, 7]),
  5: Object.freeze([6, 6, 6, 6, 6]),
  6: Object.freeze([7, 7, 7, 7, 7]),
});

const STATUS_SEQUENCE = Object.freeze([
  'available',
  'available',
  'reserved',
  'available',
  'sold',
  'available',
  'unavailable',
  'available',
]);
const AREA_BY_ROOMS = Object.freeze({ 1: 41.8, 2: 60.6, 3: 82.4 });
const PRICE_PER_SQUARE_METER = 7300000;

export const CHESS_BLOCKS = Object.freeze(Array.from({ length: 6 }, (_, index) => {
  const id = String(index + 1);
  const isAr = index < 4;
  const group = CHESS_GROUPS.find((item) => item.blockIds.includes(id));
  return Object.freeze({
    id,
    label: `${id}-blok`,
    source: isAr ? 'AR' : 'BR',
    apartmentCount: isAr ? AR_APARTMENT_COUNTS[id] : BR_VISUAL_SAMPLE_COUNTS[id],
    isVisualSample: !isAr,
    floorCounts: FLOOR_COUNTS[id],
    groupId: group.id,
    groupLabel: group.label,
    groupRange: group.range,
    groupLayout: group.layout,
    oppositeBlockId: String(((index + 3) % 6) + 1),
  });
}));

function getSectionUnitCount(blockId, floor, sectionIndex) {
  const floorCount = FLOOR_COUNTS[blockId][floor - 1];
  return Math.floor(floorCount / CHESS_SECTIONS.length)
    + (sectionIndex < floorCount % CHESS_SECTIONS.length ? 1 : 0);
}

function createApartment(blockId, floor, sectionIndex, slot, number) {
  const numericBlockId = Number(blockId);
  const section = CHESS_SECTIONS[sectionIndex];
  const id = `TS-${blockId}${section}${floor}-${number}`;
  if (id === featuredApartment.id) return featuredApartment;

  const rooms = ((numericBlockId + floor + sectionIndex + slot) % 3) + 1;
  const areaStep = (numericBlockId * 2 + floor * 3 + sectionIndex + slot) % 6;
  const area = Number((AREA_BY_ROOMS[rooms] + areaStep * 1.3).toFixed(1));
  const price = Math.round(area * PRICE_PER_SQUARE_METER / 100000) * 100000;
  const isAr = numericBlockId <= 4;

  return Object.freeze({
    id,
    building: numericBlockId,
    blockId,
    section,
    floor,
    number,
    rooms,
    area,
    price,
    status: STATUS_SEQUENCE[(numericBlockId * 5 + floor * 3 + sectionIndex * 7 + slot * 11) % STATUS_SEQUENCE.length],
    plan: isAr ? assetUrl(`/drawings/block-${blockId}-typical.png`) : assetUrl('/drawings/masterplan.png'),
    isSample: true,
    source: isAr ? 'AR' : 'BR',
    isVisualSample: !isAr,
  });
}

const generatedApartments = CHESS_BLOCKS.flatMap((block) => {
  let number = 0;
  return [...CHESS_FLOORS].reverse().flatMap((floor) => (
    CHESS_SECTIONS.flatMap((section, sectionIndex) => (
      Array.from({ length: getSectionUnitCount(block.id, floor, sectionIndex) }, (_, slot) => {
        number += 1;
        return createApartment(block.id, floor, sectionIndex, slot, number);
      })
    ))
  ));
});

export const chessApartments = Object.freeze(generatedApartments);

export default chessApartments;
