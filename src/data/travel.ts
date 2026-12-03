export type VisitedProvince = {
  province: string
  cities: string[]
  note: string
}

export type VisitedCountry = {
  country: string
  year: string
  city?: string
  note: string
}

export const visitedProvinces: VisitedProvince[] = [
  {
    province: 'Aceh',
    cities: ['Langsa'],
    note: 'Visited.',
  },
  {
    province: 'Sumatera Utara',
    cities: ['Medan', 'Pakpak Bharat', 'Simalungun'],
    note: 'Visited.',
  },
  {
    province: 'Sumatera Selatan',
    cities: ['OKI', 'Palembang'],
    note: 'Visited.',
  },
  {
    province: 'Kepulauan Riau',
    cities: ['Tanjung Pinang', 'Kab. Bintan'],
    note: 'Visited.',
  },
  {
    province: 'Jambi',
    cities: ['Jambi'],
    note: 'Visited.',
  },
  {
    province: 'Jawa Barat',
    cities: ['Bandung', 'Bogor', 'Depok', 'Cirebon'],
    note: 'Visited.',
  },
  {
    province: 'Banten',
    cities: ['Tangerang', 'Kab. Tangeran'],
    note: 'Visited.',
  },
  {
    province: 'DKI Jakarta',
    cities: ['Jakarta Pusat', 'Jakarta Timur', 'Jakarta Selatan'],
    note: 'Current base where I stay.',
  },
  {
    province: 'Jawa Tengah',
    cities: ['Surakarta', 'Kab. Semarang', 'Semarang', 'Kebumen', 'Magelang', 'Kab. Magelang', 'Kab. Cilacap', 'Kab. Sragen', 'Salatiga'],
    note: 'A city that shaped my early system-building journey.',
  },
  {
    province: 'Daerah Istimewa Yogyakarta',
    cities: ['Yogyakarta'],
    note: 'Visited.',
  },
  {
    province: 'Jawa Timur',
    cities: ['Surabaya', 'Malang', 'Magetan', 'Madiun', 'Gresik', 'Sidoarjo'],
    note: 'A major city visited during personal and professional movement.',
  },
  {
    province: 'Bali',
    cities: ['Denpasar', 'Gianyar'],
    note: 'Visited.',
  },
  {
    province: 'Maluku Utara',
    cities: ['Ternate'],
    note: 'Visited.',
  },
  {
    province: 'Kalimantan Tengah',
    cities: ['Palangkaraya', 'Kotawaringin Timur', 'Katingan'],
    note: 'Visited.',
  },
  {
    province: 'Kalimantan Utara',
    cities: ['Tarakan'],
    note: 'Visited.',
  },
  {
    province: 'Kalimantan Timur',
    cities: ['Samarinda'],
    note: 'Visited.',
  },
  {
    province: 'Kalimantan Selatan',
    cities: ['Banjarmasin', 'Banjarbaru'],
    note: 'Visited.',
  },
  {
    province: 'Sulawesi Barat',
    cities: ['Mamuju'],
    note: 'Visited.',
  },
  {
    province: 'Sulawesi Tenggara',
    cities: ['Kendari'],
    note: 'Visited.',
  },
  {
    province: 'Gorontalo',
    cities: ['Gorontalo'],
    note: 'Visited.',
  },
  {
    province: 'Sulawesi Selatan',
    cities: ['Makassar', 'Maros'],
    note: 'Visited.',
  },
]

export const visitedCountries: VisitedCountry[] = [
  {
    country: 'Singapore',
    year: '2023',
    note: 'First overseas trip.',
  },
  {
    country: 'Norway',
    city: 'Oslo',
    year: '2025',
    note: 'A northern perspective on systems, cities, and movement.',
  },
]
