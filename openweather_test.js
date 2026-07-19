const https = require('https');
const key = '1e73f980b756c4b64c97706596f1b19f';
const city = 'Warszawa';
const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${key}`;
const oneUrl = `https://api.openweathermap.org/data/2.5/onecall?lat=52.2297&lon=21.0122&units=metric&lang=pl&exclude=minutely,alerts&appid=${key}`;
function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    }).on('error', reject);
  });
}
(async () => {
  try {
    const g = await fetchUrl(geoUrl);
    console.log('GEO', g.status);
    console.log(g.body);
    const o = await fetchUrl(oneUrl);
    console.log('ONE', o.status);
    console.log(o.body);
  } catch (e) {
    console.error(e);
  }
})();
