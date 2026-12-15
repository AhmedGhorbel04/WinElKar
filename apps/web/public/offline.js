try {
  const data = JSON.parse(sessionStorage.getItem('wk-static-v1'))
  if (data) {
    const lang = data.locale
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.querySelector('#status').textContent = {
      en: 'Offline · Live positions unavailable',
      fr: 'Hors ligne · Positions indisponibles',
      ar: 'دون اتصال · المواقع المباشرة غير متاحة',
    }[lang]
    document.querySelector('#stamp').textContent =
      (data.demo ? 'DEMO · ' : '') + new Date(data.time).toLocaleString(lang)
    for (const item of data.items) {
      const li = document.createElement('li')
      li.textContent = (item.star ? '★ ' : '') + item.name
      document.querySelector('ul').append(li)
    }
  }
} catch {
  document.querySelector('#stamp').textContent = '—'
}
