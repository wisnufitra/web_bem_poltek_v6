// Menggabungkan kamus per modul. Tiap area punya berkasnya sendiri di locales/<bahasa>/ (supaya beberapa orang/agen bisa menambah kunci
// bersamaan tanpa bentrok). Menambah modul baru: buat locales/id/<modul>.js dan locales/en/<modul>.js, lalu daftarkan di sini.
import idCommon from './locales/id/common';
import enCommon from './locales/en/common';
import idNav from './locales/id/nav';
import enNav from './locales/en/nav';
import idFooter from './locales/id/footer';
import enFooter from './locales/en/footer';
import idPengumuman from './locales/id/pengumuman';
import enPengumuman from './locales/en/pengumuman';
import idHome from './locales/id/home';
import enHome from './locales/en/home';
import idNews from './locales/id/news';
import enNews from './locales/en/news';
import idDocuments from './locales/id/documents';
import enDocuments from './locales/en/documents';
import idServices from './locales/id/services';
import enServices from './locales/en/services';
import idStructure from './locales/id/structure';
import enStructure from './locales/en/structure';
import idAbout from './locales/id/about';
import enAbout from './locales/en/about';
import idTerms from './locales/id/terms';
import enTerms from './locales/en/terms';
import idPrivacy from './locales/id/privacy';
import enPrivacy from './locales/en/privacy';
import idCalendar from './locales/id/calendar';
import enCalendar from './locales/en/calendar';
import idDirectory from './locales/id/directory';
import enDirectory from './locales/en/directory';
import idMisc from './locales/id/misc';
import enMisc from './locales/en/misc';
import idDisclosure from './locales/id/disclosure';
import enDisclosure from './locales/en/disclosure';
import idBooking from './locales/id/booking';
import enBooking from './locales/en/booking';
import idBerkas from './locales/id/berkas';
import enBerkas from './locales/en/berkas';
import idPublikasi from './locales/id/publikasi';
import enPublikasi from './locales/en/publikasi';
import idAuth from './locales/id/auth';
import enAuth from './locales/en/auth';
import idVote from './locales/id/vote';
import enVote from './locales/en/vote';
import idVoter from './locales/id/voter';
import enVoter from './locales/en/voter';
import idPanel from './locales/id/panel';
import enPanel from './locales/en/panel';
import idKarya from './locales/id/karya';
import enKarya from './locales/en/karya';

export const dictionaries = {
  id: { ...idCommon, ...idNav, ...idFooter, ...idPengumuman, ...idHome, ...idNews, ...idDocuments, ...idServices, ...idStructure, ...idAbout, ...idTerms, ...idPrivacy, ...idCalendar, ...idDirectory, ...idMisc, ...idDisclosure, ...idBooking, ...idBerkas, ...idPublikasi, ...idAuth, ...idVote, ...idVoter, ...idPanel, ...idKarya },
  en: { ...enCommon, ...enNav, ...enFooter, ...enPengumuman, ...enHome, ...enNews, ...enDocuments, ...enServices, ...enStructure, ...enAbout, ...enTerms, ...enPrivacy, ...enCalendar, ...enDirectory, ...enMisc, ...enDisclosure, ...enBooking, ...enBerkas, ...enPublikasi, ...enAuth, ...enVote, ...enVoter, ...enPanel, ...enKarya },
};
