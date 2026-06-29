import { useMemo, useState } from 'react';
import {
  EDUCATION_OFFICES,
  MealInfo,
  SchoolInfo,
  getWeeklyMealInfo,
  searchSchools,
} from './neis';

function formatDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getReadableDate(date: string): string {
  return `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
}

const today = new Date();

function App() {
  const [officeCode, setOfficeCode] = useState('B10');
  const [schoolName, setSchoolName] = useState('');
  const [schoolResults, setSchoolResults] = useState<SchoolInfo[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<SchoolInfo | null>(null);
  const [referenceDate, setReferenceDate] = useState(formatDateInput(today));
  const [meals, setMeals] = useState<MealInfo[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'error' | 'success' | null>(null);
  const [loading, setLoading] = useState(false);

  const selectedOfficeName = useMemo(
    () => EDUCATION_OFFICES.find((office) => office.code === officeCode)?.name ?? '',
    [officeCode],
  );

  const handleSearchSchools = async () => {
    setMessage(null);
    setMessageType(null);
    setSelectedSchool(null);
    setMeals([]);
    if (!schoolName.trim()) {
      setMessage('학교명을 입력한 뒤 검색해주세요.');
      setMessageType('error');
      return;
    }

    setLoading(true);
    try {
      const results = await searchSchools(officeCode, schoolName.trim());
      if (results.length === 0) {
        setMessage('검색 결과가 없습니다. 교육청과 학교명을 확인해주세요.');
        setMessageType('error');
        setSchoolResults([]);
      } else {
        setSchoolResults(results);
        setMessage(`학교 검색 결과 ${results.length}개가 반환되었습니다.`);
        setMessageType('success');
      }
    } catch (error) {
      setSchoolResults([]);
      setMessage(error instanceof Error ? error.message : '학교 검색 중 오류가 발생했습니다.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSchool = (school: SchoolInfo) => {
    setSelectedSchool(school);
    setMeals([]);
    setMessage(`선택된 학교: ${school.name} (${school.code})`);
    setMessageType('success');
  };

  const handleLoadMeals = async () => {
    setMessage(null);
    setMessageType(null);
    setMeals([]);

    if (!selectedSchool) {
      setMessage('학교를 선택한 뒤 급식을 조회해주세요.');
      setMessageType('error');
      return;
    }

    if (!referenceDate) {
      setMessage('기준일을 선택해주세요.');
      setMessageType('error');
      return;
    }

    setLoading(true);
    try {
      const mealItems = await getWeeklyMealInfo(officeCode, selectedSchool.code, referenceDate);
      if (mealItems.length === 0) {
        setMessage('선택한 주의 중식 정보가 없습니다.');
        setMessageType('error');
      } else {
        setMeals(mealItems);
        setMessage('주간 급식 정보를 정상적으로 불러왔습니다.');
        setMessageType('success');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '급식 정보 조회 중 오류가 발생했습니다.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <div className="card">
        <div className="header">
          <h1>NEIS 학교 급식 조회</h1>
          <p>시도교육청을 선택하고 학교를 검색한 뒤, 기준일이 포함된 주의 중식 급식을 확인하세요.</p>
        </div>

        <div className="controls">
          <div className="field">
            <label htmlFor="office">시도교육청</label>
            <select id="office" value={officeCode} onChange={(event) => setOfficeCode(event.target.value)}>
              {EDUCATION_OFFICES.map((office) => (
                <option key={office.code} value={office.code}>
                  {office.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="schoolName">학교명 검색</label>
            <input
              id="schoolName"
              type="text"
              value={schoolName}
              onChange={(event) => setSchoolName(event.target.value)}
              placeholder="오금중학교"
            />
          </div>

          <div className="field">
            <label htmlFor="referenceDate">조회 기준일</label>
            <input
              id="referenceDate"
              type="date"
              value={referenceDate}
              onChange={(event) => setReferenceDate(event.target.value)}
            />
          </div>
        </div>

        <div className="actions">
          <div className="field" style={{ flex: '1 1 180px' }}>
            <button type="button" onClick={handleSearchSchools} disabled={loading}>
              학교 검색
            </button>
          </div>
          <div className="field" style={{ flex: '1 1 180px' }}>
            <button type="button" onClick={handleLoadMeals} disabled={loading}>
              급식 조회
            </button>
          </div>
        </div>

        {message && <div className={`message ${messageType ?? ''}`.trim()}>{message}</div>}

        {schoolResults.length > 0 && (
          <div className="school-list" aria-live="polite">
            {schoolResults.map((school) => (
              <div key={school.code} className="school-item">
                <div>
                  <div className="school-name">{school.name}</div>
                  <div className="school-code">{school.code}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectSchool(school)}
                  className={selectedSchool?.code === school.code ? 'selected' : ''}
                >
                  선택
                </button>
              </div>
            ))}
          </div>
        )}

        {meals.length > 0 && (
          <div className="meal-grid">
            {meals.map((meal) => (
              <div key={meal.date} className="meal-card">
                <h3>{getReadableDate(meal.date)}</h3>
                <p>{meal.menu.split('\n').map((line, index) => (<span key={index}>{line}<br /></span>))}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <footer>
        학급 급식 정보는 NEIS Open API에서 가져오며, 학교 선택 후 급식 조회 버튼을 눌러 확인합니다.
      </footer>
    </div>
  );
}

export default App;
