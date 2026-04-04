export const tr = {
  appName: 'Mesai Takip',

  // Navigation
  nav: {
    daily: 'Günlük',
    calendar: 'Takvim',
    report: 'Rapor',
    holidays: 'Tatiller',
  },

  // Daily Entry
  daily: {
    title: 'Günlük Kayıt',
    startTime: 'Başlangıç',
    endTime: 'Bitiş',
    km: 'Kilometre',
    save: 'Kaydet',
    saved: 'Kaydedildi!',
    delete: 'Sil',
    deleteConfirm: 'Bu kaydı silmek istediğinizden emin misiniz?',
    totalWork: 'Toplam Çalışma',
    overtime: 'Fazla Mesai',
    noEntry: 'Kayıt yok',
    holiday: 'Resmi Tatil',
    weekend: 'Hafta Sonu',
    workday: 'İş Günü',
    copyYesterday: 'Dünkü gibi',
    hours: 'saat',
    minutes: 'dakika',
  },

  // Calendar
  calendar: {
    title: 'Aylık Takvim',
    totalOvertime: 'Toplam Fazla Mesai',
    totalKm: 'Toplam Kilometre',
    days: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
    months: [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
    ],
  },

  // Report
  report: {
    title: 'Aylık Rapor',
    date: 'Tarih',
    day: 'Gün',
    type: 'Tür',
    start: 'Başlangıç',
    end: 'Bitiş',
    overtimeH: 'Fazla Mesai',
    km: 'KM',
    total: 'Toplam',
    exportPdf: 'PDF İndir',
    exportExcel: 'Excel İndir',
    noData: 'Bu ay için kayıt bulunamadı',
    workday: 'İş',
    holiday: 'Tatil',
    weekend: 'H.S.',
  },

  // Holidays
  holidays: {
    title: 'Tatil Ayarları',
    builtIn: 'Resmi Tatiller',
    custom: 'Özel Tatiller',
    addCustom: 'Tatil Ekle',
    name: 'Tatil Adı',
    date: 'Tarih',
    save: 'Ekle',
    delete: 'Sil',
    noCustom: 'Henüz özel tatil eklenmedi',
    year: 'Yıl',
  },
} as const;
