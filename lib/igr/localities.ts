/**
 * Major Pune and Pimpri-Chinchwad localities and where each one sits on the official e-ASR page:
 * `taluka` and `village` are the values of that page's drop-downs (district Pune).
 * `match`, where given, keeps only the sub-zones whose official description mentions the locality.
 */
export type IgrLocality = { name: string; taluka: string; village: string; match?: string };

const HAVELI = "5";
const MULSHI = "21";

export const IGR_LOCALITIES: IgrLocality[] = [
  { name: "Aundh", taluka: HAVELI, village: "1853" },
  { name: "Baner", taluka: HAVELI, village: "1872" },
  { name: "Balewadi", taluka: HAVELI, village: "1883" },
  { name: "Pashan", taluka: HAVELI, village: "1854" },
  { name: "Bavdhan", taluka: MULSHI, village: "1926" },
  { name: "Kothrud", taluka: HAVELI, village: "1855" },
  { name: "Karve Nagar", taluka: HAVELI, village: "1869" },
  { name: "Warje", taluka: HAVELI, village: "1873" },
  { name: "Erandwane", taluka: HAVELI, village: "1851" },
  { name: "Shivajinagar", taluka: HAVELI, village: "1852" },
  { name: "Model Colony", taluka: HAVELI, village: "1852", match: "मॉडेल\\s*कॉलनी" },
  { name: "Sadashiv Peth", taluka: HAVELI, village: "1836" },
  { name: "Camp", taluka: HAVELI, village: "1870" },
  { name: "Koregaon Park", taluka: HAVELI, village: "1866", match: "कोरेगाव\\s*पार्क" },
  { name: "Ghorpadi", taluka: HAVELI, village: "1866" },
  { name: "Kalyani Nagar", taluka: HAVELI, village: "1859", match: "कल्याणी\\s*नगर" },
  { name: "Yerawada", taluka: HAVELI, village: "1859" },
  { name: "Kharadi", taluka: HAVELI, village: "1882" },
  { name: "Wadgaon Sheri", taluka: HAVELI, village: "1863" },
  { name: "Viman Nagar", taluka: HAVELI, village: "1862", match: "विमान\\s*नगर" },
  { name: "Lohegaon", taluka: HAVELI, village: "1862" },
  { name: "Dhanori", taluka: HAVELI, village: "1860" },
  { name: "Wagholi", taluka: HAVELI, village: "2044" },
  { name: "Hadapsar", taluka: HAVELI, village: "1864" },
  { name: "Magarpatta", taluka: HAVELI, village: "1864", match: "मगरपट्टा" },
  { name: "Mundhwa", taluka: HAVELI, village: "1865" },
  { name: "Wanowrie", taluka: HAVELI, village: "1868" },
  { name: "Mohammadwadi", taluka: HAVELI, village: "1881" },
  { name: "Kondhwa", taluka: HAVELI, village: "1867" },
  { name: "Undri", taluka: HAVELI, village: "1877" },
  { name: "Bibwewadi", taluka: HAVELI, village: "1849" },
  { name: "Parvati", taluka: HAVELI, village: "1848" },
  { name: "Katraj", taluka: HAVELI, village: "1858" },
  { name: "Dhankawadi", taluka: HAVELI, village: "1857" },
  { name: "Sinhagad Road (Vadgaon Budruk)", taluka: HAVELI, village: "1908" },
  { name: "Dhayari", taluka: HAVELI, village: "1884" },
  { name: "Wakad", taluka: MULSHI, village: "1927" },
  { name: "Tathawade", taluka: MULSHI, village: "1930" },
  { name: "Punawale", taluka: MULSHI, village: "1928" },
  { name: "Pimple Saudagar", taluka: HAVELI, village: "1892" },
  { name: "Pimple Nilakh", taluka: HAVELI, village: "1891" },
  { name: "Pimple Gurav", taluka: HAVELI, village: "1890" },
  { name: "Sangvi", taluka: HAVELI, village: "1889" },
  { name: "Pimpri", taluka: HAVELI, village: "1885" },
  { name: "Chinchwad", taluka: HAVELI, village: "1886" },
  { name: "Akurdi", taluka: HAVELI, village: "1888" },
  { name: "Nigdi", taluka: HAVELI, village: "1912" },
  { name: "Ravet", taluka: HAVELI, village: "1894" },
  { name: "Bhosari", taluka: HAVELI, village: "1887" },
  { name: "Moshi", taluka: HAVELI, village: "1898" },
];
