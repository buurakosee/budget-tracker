# 💰 Bütçe Takip Paneli

Gelir ve giderlerinizi takip eden, grafik gösteren ve CSV ile veri alıp veren basit web uygulaması. Sunucu gerektirmez, veriler yalnızca tarayıcınızda (localStorage) tutulur.

## Özellikler
- Gelir/gider ekleme ve silme
- Toplam gelir, gider ve bakiye kartları
- Aya göre filtreleme
- Kategoriye göre gider grafiği (halka) ve aylık gelir/gider grafiği (çubuk), [Chart.js](https://www.chartjs.org/) ile
- **CSV içe aktarma:** `,` veya `;` ayraçlı, `gg.aa.yyyy` ve `yyyy-aa-gg` tarih formatları, Türkçe ondalık (`1.234,56`) desteği
- CSV dışa aktarma (Excel uyumlu, UTF-8 BOM)
- Örnek veri butonu

## CSV formatı
```csv
tarih,açıklama,kategori,tutar,tür
2026-12-01,Maaş,Gelir,45000,gelir
2026-12-03,Kira,Konut,15000,gider
```
`tür` sütunu yoksa veya boşsa negatif tutarlar gider sayılır. Denemek için [ornek.csv](ornek.csv) dosyasını kullanabilirsiniz.

## Çalıştırma
```bash
python3 -m http.server 8000
```
`http://localhost:8000` adresini açın. (`index.html` doğrudan da açılabilir.) Grafikler için internet bağlantısı gerekir (Chart.js CDN).

## Gizlilik
Hiçbir veri sunucuya gönderilmez.

## Lisans
MIT
