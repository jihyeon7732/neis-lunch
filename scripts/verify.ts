import { getWeeklyMealInfo, searchSchools } from '../src/neis';

async function run() {
  const schoolResults = await searchSchools('B10', '오금중학교');
  const found = schoolResults.some((school) => school.code === '7130197' && school.name === '오금중학교');
  console.log('searchSchools(B10, 오금중학교) contains 7130197:', found);
  if (!found) {
    console.error('학교 검색 검증 실패: B10 + 오금중학교에 7130197이 포함되지 않습니다.');
    process.exit(1);
  }

  const today = new Date();
  const dateInput = today.toISOString().slice(0, 10);
  const meals = await getWeeklyMealInfo('B10', '7130197', dateInput);
  console.log('getWeeklyMealInfo returned item count:', meals.length);
  if (!Array.isArray(meals)) {
    console.error('급식 조회 검증 실패: 배열이 아닙니다.');
    process.exit(1);
  }
  if (meals.length === 0) {
    console.warn('급식 조회 경고: 현재 주에 급식 정보가 없습니다.');
  }
  console.log('verify complete');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
