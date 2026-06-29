const fetch = globalThis.fetch;
const dates = ['20240603','20240604','20240605','20240606','20240607','20240610','20240611','20240612','20240613','20240614'];
(async () => {
  for (const d of dates) {
    const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?KEY=3aeace82f952472ab2151a44cf0e736b&Type=json&ATPT_OFCDC_SC_CODE=B10&SD_SCHUL_CODE=7130197&MLSV_YMD=${d}&MMEAL_SC_CODE=2`;
    const res = await fetch(url);
    const json = await res.json();
    const found = json?.mealServiceDietInfo?.[1]?.row;
    console.log(d, res.status, found ? JSON.stringify(found) : JSON.stringify(json.RESULT));
  }
})();
