const NEIS_KEY = '3aeace82f952472ab2151a44cf0e736b';
const NEIS_BASE_URL = 'https://open.neis.go.kr/hub';

export type EducationOffice = {
  code: string;
  name: string;
};

export type SchoolInfo = {
  code: string;
  name: string;
  address?: string;
};

export type MealInfo = {
  date: string;
  menu: string;
};

export const EDUCATION_OFFICES: EducationOffice[] = [
  { code: 'B10', name: '서울특별시교육청' },
  { code: 'B15', name: '부산광역시교육청' },
  { code: 'B20', name: '대구광역시교육청' },
  { code: 'B30', name: '인천광역시교육청' },
  { code: 'B40', name: '광주광역시교육청' },
  { code: 'B50', name: '대전광역시교육청' },
  { code: 'B60', name: '울산광역시교육청' },
  { code: 'C10', name: '세종특별자치시교육청' },
  { code: 'D10', name: '경기도교육청' },
  { code: 'E10', name: '강원도교육청' },
  { code: 'F10', name: '충청북도교육청' },
  { code: 'G10', name: '충청남도교육청' },
  { code: 'H10', name: '전라북도교육청' },
  { code: 'I10', name: '전라남도교육청' },
  { code: 'J10', name: '경상북도교육청' },
  { code: 'K10', name: '경상남도교육청' },
  { code: 'M10', name: '제주특별자치도교육청' },
];

function buildUrl(path: string, params: Record<string, string>): string {
  const search = new URLSearchParams(params);
  return `${NEIS_BASE_URL}/${path}?${search.toString()}`;
}

function parseNeisResponse<T = unknown>(json: unknown, dataKey: string): T {
  if (!json || typeof json !== 'object') {
    throw new Error('잘못된 API 응답입니다.');
  }

  const root = json as Record<string, unknown>;
  const responseObject = root[dataKey];

  if (!responseObject || typeof responseObject !== 'object') {
    const result = root['RESULT'];
    if (result && typeof result === 'object' && (result as Record<string, unknown>)['CODE'] === 'INFO-200') {
      return [] as unknown as T;
    }
    throw new Error('응답 데이터가 없습니다.');
  }

  const body = (responseObject as Record<string, unknown>)['1'];
  if (!body || typeof body !== 'object') {
    return [] as unknown as T;
  }

  const row = (body as Record<string, unknown>)['row'];
  if (!row) {
    return [] as unknown as T;
  }

  return row as T;
}

export async function searchSchools(atptOfcdcScCode: string, schoolName: string): Promise<SchoolInfo[]> {
  const url = buildUrl('schoolInfo', {
    KEY: NEIS_KEY,
    Type: 'json',
    ATPT_OFCDC_SC_CODE: atptOfcdcScCode,
    SCHUL_NM: schoolName,
  });

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`학교 검색 실패: ${response.statusText}`);
  }

  const parsed = await response.json();
  const rows = parseNeisResponse<unknown[]>(parsed, 'schoolInfo');
  if (!Array.isArray(rows)) {
    throw new Error('학교 검색 결과 포맷이 올바르지 않습니다.');
  }

  return rows.map((item) => ({
    code: String((item as Record<string, unknown>)['SD_SCHUL_CODE'] ?? ''),
    name: String((item as Record<string, unknown>)['SCHUL_NM'] ?? ''),
    address: String((item as Record<string, unknown>)['ORG_RDNMA'] ?? ''),
  })).filter((school) => school.code && school.name);
}

export async function getWeeklyMealInfo(
  atptOfcdcScCode: string,
  sdSchulCode: string,
  referenceDate: string,
): Promise<MealInfo[]> {
  const date = new Date(referenceDate);
  if (Number.isNaN(date.getTime())) {
    throw new Error('유효한 기준일을 선택해주세요.');
  }

  const monday = new Date(date);
  const day = monday.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  monday.setDate(monday.getDate() + offset);

  const mealPromises = Array.from({ length: 5 }, (_, index) => {
    const current = new Date(monday);
    current.setDate(monday.getDate() + index);
    const ymd = current.toISOString().slice(0, 10).replaceAll('-', '');
    const url = buildUrl('mealServiceDietInfo', {
      KEY: NEIS_KEY,
      Type: 'json',
      ATPT_OFCDC_SC_CODE: atptOfcdcScCode,
      SD_SCHUL_CODE: sdSchulCode,
      MLSV_YMD: ymd,
      MMEAL_SC_CODE: '2',
    });

    return fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`급식 조회 실패: ${response.statusText}`);
        }
        return response.json();
      })
      .then((json) => {
        const rows = parseNeisResponse<unknown[]>(json, 'mealServiceDietInfo');
        if (!Array.isArray(rows) || rows.length === 0) {
          return null;
        }
        const first = rows[0] as Record<string, unknown>;
        return {
          date: String(first['MLSV_YMD'] ?? ymd),
          menu: String(first['DDISH_NM'] ?? '').replace(/\d+\./g, '').replace(/<br\/?\s*>/gi, '\n').trim(),
        } as MealInfo;
      });
  });

  const allMeals = await Promise.all(mealPromises);
  return allMeals.filter((item): item is MealInfo => item !== null);
}
